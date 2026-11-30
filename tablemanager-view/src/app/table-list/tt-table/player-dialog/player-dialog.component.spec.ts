import { canBeCalledAgain, canRequestCall } from './player-dialog.component';
import { playersOf } from '../../../shared/table-status/table-status';
import { Match } from '../../match/match.model';
import { aMatch, aPlayer } from '../../../testing/test-data';

const player = (id: number, calls: number) => aPlayer({ id, callNumber: calls });

/** A match at a table, its first Call announced; player 2 had [player2Calls] calls. */
const called = (player2Calls = 1, requestedCallNumber = 0): Match =>
  aMatch(
    { id: 1, state: 'OnTable', callNumber: Math.max(1, player2Calls), requestedCallNumber },
    [player(1, 1)],
    [player(2, player2Calls)]
  );

describe('requesting a call', () => {
  it('names the players of both Sides', () => {
    expect(playersOf(called()).map((p) => p.id)).toStrictEqual([1, 2]);
    expect(playersOf(aMatch())).toStrictEqual([]);
  });

  it('calls a player again until the Third call', () => {
    expect(canBeCalledAgain(player(1, 1))).toBe(true);
    expect(canBeCalledAgain(player(1, 2))).toBe(true);
    expect(canBeCalledAgain(player(1, 3))).toBe(false);
  });

  it('is possible once the first Call is announced', () => {
    expect(canRequestCall(called())).toBe(true);
    expect(canRequestCall({ ...called(), callNumber: 0 })).toBe(false);
  });

  it('waits while a requested call is not announced', () => {
    expect(canRequestCall(called(1, 2))).toBe(false);
  });

  it('is still possible for the other player after one had the Third call', () => {
    expect(canRequestCall(called(3))).toBe(true);
    expect(canRequestCall({ ...called(3), sides: [{ players: [player(1, 3)] }, called(3).sides[1]] })).toBe(false);
  });
});
