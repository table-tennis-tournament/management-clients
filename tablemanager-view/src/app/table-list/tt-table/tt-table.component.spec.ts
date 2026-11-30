import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { Match } from '../match/match.model';
import { Table } from './table.model';
import { TtTableComponent } from './tt-table.component';
import { ResultDialogComponent } from './result-dialog/result-dialog.component';
import { GameDialogComponent } from './game-dialog/game-dialog.component';
import { aMatch, aPlayer, aTable } from '../../testing/test-data';
import { matchWinner, SetScore, setsWon } from '../../shared/result-entry/result-entry';

describe('the table card of a table manager', () => {
  let card: TtTableComponent;
  let dialogClosed: Subject<unknown>;
  let dialog: { open: ReturnType<typeof vi.fn> };
  let emitted: Record<string, unknown[]>;

  const anna = aPlayer({ id: 1, firstName: 'Anna', lastName: 'Berg', callNumber: 1 });
  const bernd = aPlayer({ id: 2, firstName: 'Bernd', lastName: 'Kurz', callNumber: 1 });
  const game = (a: number, b: number): SetScore => ({ pointsPlayer1: a, pointsPlayer2: b });
  /** The match being played, with the Sets won and the winner the backend sends for [sets]. */
  const started = (sets = [game(11, 5), game(9, 11)]): Match =>
    aMatch(
      { id: 7, state: 'Started', callNumber: 1, sets, setsWon: setsWon(sets), winner: matchWinner(sets) },
      [anna],
      [bernd]
    );
  const waiting = (callNumber: number): Match => aMatch({ id: 8, state: 'OnTable', callNumber });
  const tableWith = (...matches: Match[]): Table =>
    aTable({
      id: 30,
      number: 3,
      playing: matches.find((match) => match.state === 'Started') ?? null,
      waiting: matches.filter((match) => match.state === 'OnTable'),
    });

  beforeEach(() => {
    dialogClosed = new Subject();
    dialog = { open: vi.fn(() => ({ afterClosed: () => dialogClosed })) };
    TestBed.configureTestingModule({ providers: [{ provide: MatDialog, useValue: dialog }] });
    card = TestBed.runInInjectionContext(() => new TtTableComponent());
    emitted = {};
    for (const output of [
      'updateMatchResult',
      'finishMatch',
      'startMatchOnTable',
      'callPlayersForMatch',
      'undoStart',
    ]) {
      emitted[output] = [];
      (card as any)[output].subscribe((value: unknown) => emitted[output].push(value));
    }
  });

  it('shows the scoreboard of the started match with five Sets', () => {
    card.table = tableWith(started(), waiting(1));

    expect(card.startedMatch?.id).toBe(7);
    expect(card.scoreboard).toEqual({
      sets: [
        { pointsPlayer1: 11, pointsPlayer2: 5, winner: 1 },
        { pointsPlayer1: 9, pointsPlayer2: 11, winner: 2 },
        { pointsPlayer1: 0, pointsPlayer2: 0, winner: null },
        { pointsPlayer1: 0, pointsPlayer2: 0, winner: null },
        { pointsPlayer1: 0, pointsPlayer2: 0, winner: null },
      ],
      setsWon: { player1: 1, player2: 1 },
      winner: null,
    });
  });

  it('shows no scoreboard without a started match', () => {
    card.table = tableWith(waiting(1));

    expect([card.startedMatch, card.scoreboard]).toEqual([null, null]);
  });

  it('marks a second and a third call of a waiting match', () => {
    card.table = tableWith(waiting(2));
    expect([card.secondCall, card.thirdCall]).toEqual([true, false]);

    card.table = tableWith(waiting(3));
    expect([card.secondCall, card.thirdCall]).toEqual([false, true]);
  });

  it('starts a waiting match at this table and ends the started one', () => {
    const match = started();
    card.table = tableWith(match);

    card.startMatch(8);
    card.endMatch();

    expect(emitted['startMatchOnTable']).toEqual([{ tableId: 30, matchId: 8 }]);
    expect(emitted['finishMatch']).toEqual([match]);
  });

  it('undoes the start of a match without an entered Set ("Zurück")', () => {
    card.table = tableWith(started([]));
    expect(card.canUndoStart).toBe(true);

    card.undoStartOfMatch();

    expect(emitted['undoStart']).toEqual([{ matchId: 7 }]);
  });

  it('does not undo the start once a Set is entered', () => {
    card.table = tableWith(started());
    expect(card.canUndoStart).toBe(false);

    card.undoStartOfMatch();

    expect(emitted['undoStart']).toEqual([]);
  });

  it('enters the result of the started match in the result dialog', () => {
    const match = started();
    card.table = tableWith(match);

    card.openResultDialog();
    dialogClosed.next(undefined);
    dialogClosed.next([game(11, 1)]);

    expect(dialog.open.mock.calls).toEqual([[ResultDialogComponent, { width: '400px', data: match }]]);
    expect(emitted['updateMatchResult']).toEqual([{ matchId: 7, sets: [game(11, 1)] }]);
  });

  it('adds the next Set won by a Side, with the loser points entered in the game dialog', () => {
    card.table = tableWith(started());

    card.openGameDialog([bernd], false);
    expect(dialog.open.mock.calls).toEqual([
      [GameDialogComponent, { width: '400px', data: { player: [bernd], gameNr: 2, isPlayerA: false } }],
    ]);

    dialogClosed.next({ isPlayerA: false, result: '10' });
    expect(emitted['updateMatchResult']).toEqual([{ matchId: 7, sets: [game(11, 5), game(9, 11), game(10, 12)] }]);
  });

  it('names an empty 0:0 Set when there is one', () => {
    card.table = tableWith(started([game(11, 5), game(0, 0)]));

    card.openGameDialog([anna], true);

    expect(dialog.open.mock.calls[0][1].data.gameNr).toBe(1);
  });

  it('starts counting Sets at the first one for a match without Sets', () => {
    card.table = tableWith(started([]));

    card.openGameDialog([anna], true);
    dialogClosed.next(undefined);

    expect(dialog.open.mock.calls[0][1].data.gameNr).toBe(0);
    expect(emitted['updateMatchResult']).toEqual([]);
  });
});
