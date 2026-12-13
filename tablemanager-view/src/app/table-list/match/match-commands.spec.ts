import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Action } from '@ngrx/store';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { skip } from 'rxjs/operators';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadTables } from '../redux/table-list.actions';
import { MatchCommands } from './match-commands';

const threeNil = [
  { pointsPlayer1: 11, pointsPlayer2: 5 },
  { pointsPlayer1: 11, pointsPlayer2: 7 },
  { pointsPlayer1: 11, pointsPlayer2: 3 },
];

/** Each command of a table manager: what it posts, and what the table manager reads when it is rejected. */
const commands: {
  name: string;
  give: (commands: MatchCommands) => void;
  url: string;
  body: unknown;
  message: string;
}[] = [
  {
    name: 'entering an interim result',
    give: (c) => c.updateResult({ matchId: 7, sets: threeNil }),
    url: '/api/v2/match/updateResult/7',
    body: [
      [11, 5],
      [11, 7],
      [11, 3],
    ],
    message: 'Ergebnis konnte nicht eingetragen werden.',
  },
  {
    name: 'finishing a match',
    give: (c) => c.finish({ matchId: 7, sets: threeNil }),
    url: '/api/v2/match/setResult/7',
    body: [
      [11, 5],
      [11, 7],
      [11, 3],
    ],
    message: 'Ergebnis nicht vollständig.',
  },
  {
    name: 'starting a match',
    give: (c) => c.start({ tableId: 30, matchId: 7 }),
    url: '/api/v2/match/start/7/30',
    body: null,
    message: 'Spiel konnte nicht gestartet werden',
  },
  {
    name: 'requesting a call',
    give: (c) => c.requestCall({ matchId: 7, playerIds: [3, 4] }),
    url: '/api/v2/playercall/7',
    body: [3, 4],
    message: 'Spieler konnte nicht ausgerufen werden',
  },
  {
    name: 'undoing the start of a match',
    give: (c) => c.undoStart(7),
    url: '/api/v2/match/undoStart/7',
    body: null,
    message: 'Start konnte nicht zurückgenommen werden.',
  },
];

describe('the commands of a table manager', () => {
  let http: HttpTestingController;

  function setup(tableManagerId: number | null) {
    const snackBar = { open: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideMockStore({ initialState: { tables: { tableManagerId, tables: [] } } }),
        { provide: MatSnackBar, useValue: snackBar },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const dispatched: Action[] = [];
    // skips the store's own init action
    TestBed.inject(MockStore)
      .scannedActions$.pipe(skip(1))
      .subscribe((action) => dispatched.push(action));
    return { commands: TestBed.inject(MatchCommands), snackBar, dispatched };
  }

  afterEach(() => http.verify());

  for (const command of commands) {
    describe(command.name, () => {
      it('posts the command and loads the own tables again', () => {
        const { commands, snackBar, dispatched } = setup(3);

        command.give(commands);
        const sent = http.expectOne(command.url);
        expect(sent.request.method).toBe('POST');
        expect(sent.request.body).toStrictEqual(command.body);
        sent.flush({ success: true });

        expect(dispatched).toStrictEqual([loadTables({ tableManagerId: 3 })]);
        expect(snackBar.open).not.toHaveBeenCalled();
      });

      it('tells the table manager when the backend rejects it', () => {
        const { commands, snackBar, dispatched } = setup(3);

        command.give(commands);
        http.expectOne(command.url).flush({ success: false }, { status: 400, statusText: 'Bad Request' });

        expect(snackBar.open.mock.calls).toStrictEqual([[command.message]]);
        expect(dispatched).toStrictEqual([]);
      });
    });
  }

  it('loads no tables while no table manager is shown', () => {
    const { commands, dispatched } = setup(null);

    commands.undoStart(7);
    http.expectOne('/api/v2/match/undoStart/7').flush({ success: true });

    expect(dispatched).toStrictEqual([]);
  });
});
