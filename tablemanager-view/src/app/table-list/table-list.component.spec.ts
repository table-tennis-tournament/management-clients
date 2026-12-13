import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Store } from '@ngrx/store';
import { of } from 'rxjs';
import { TableListComponent } from './table-list.component';
import { MatchCommands } from './match/match-commands';
import * as TableActions from './redux/table-list.actions';
import { aMatch } from '../testing/test-data';

describe('the table list of a table manager', () => {
  let dispatched: unknown[];
  let given: unknown[][];
  let list: TableListComponent;

  beforeEach(() => {
    dispatched = [];
    given = [];
    const record =
      (name: string) =>
      (...args: unknown[]) =>
        given.push([name, ...args]);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: MatchCommands,
          useValue: {
            updateResult: record('updateResult'),
            finish: record('finish'),
            start: record('start'),
            requestCall: record('requestCall'),
            undoStart: record('undoStart'),
          },
        },
        { provide: Store, useValue: { dispatch: (a: unknown) => dispatched.push(a), pipe: () => of([]) } },
        { provide: ActivatedRoute, useValue: { data: of({ tableManagerId: 4 }) } },
      ],
    });
    list = TestBed.runInInjectionContext(() => new TableListComponent());
  });

  it('loads the tables of the table manager of its route', () => {
    list.ngOnInit();

    expect(dispatched).toStrictEqual([TableActions.loadTables({ tableManagerId: 4 })]);
  });

  it('turns the events of a table card into commands', () => {
    const sets = [{ pointsPlayer1: 11, pointsPlayer2: 3 }];

    list.onUpdateMatchResult({ matchId: 7, sets });
    list.onFinishMatch(aMatch({ id: 7, sets }));
    list.onMatchOnTableStarted({ tableId: 30, matchId: 8 });
    list.onCallPlayersForMatch({ matchId: 8, playerIds: [2] });
    list.onUndoStart({ matchId: 7 });
    list.onFinishMatch(null);

    expect(given).toStrictEqual([
      ['updateResult', { matchId: 7, sets }],
      ['finish', { matchId: 7, sets }],
      ['start', { tableId: 30, matchId: 8 }],
      ['requestCall', { matchId: 8, playerIds: [2] }],
      ['undoStart', 7],
    ]);
  });
});
