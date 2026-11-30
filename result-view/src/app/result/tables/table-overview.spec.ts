import { describe, expect, it } from 'vitest';
import { aMatch, aPlayer, aTable } from '../../testing/test-data';
import { repeatCalls, tableEntries } from './table-overview';

describe('the table overview', () => {
  const anna = aPlayer({ id: 1, firstName: 'Anna', lastName: 'Berg' });
  const bernd = aPlayer({ id: 2, firstName: 'Bernd', lastName: 'Kurz' });
  const carla = aPlayer({ id: 3, firstName: 'Carla', lastName: 'Lang' });
  const dora = aPlayer({ id: 4, firstName: 'Dora', lastName: 'Mai' });
  const call = (playerId: number, callNumber: number) => ({ playerId, callNumber, requested: false });

  describe('the tables', () => {
    it('shows each unlocked table by number with the match being played, else as free', () => {
      const started = aMatch({ id: 7, state: 'Started', tableNumber: 2 });
      const waiting = aMatch({ id: 8, state: 'OnTable', tableNumber: 1 });

      expect(
        tableEntries([
          aTable({ id: 20, number: 2, matches: [waiting, started] }),
          aTable({ id: 30, number: 3, isLocked: true }),
          aTable({ id: 10, number: 1, matches: [waiting] }),
        ])
      ).toStrictEqual([
        { number: 1, match: null },
        { number: 2, match: started },
      ]);
    });
  });

  describe('the Second and Third calls', () => {
    it('lists the players of a waiting match with an announced Second or Third call, Third calls first', () => {
      const match = aMatch({
        id: 7,
        state: 'OnTable',
        tableNumber: 4,
        team1: [anna],
        team2: [bernd],
        playerCalls: [call(1, 2), call(2, 1)],
      });
      const other = aMatch({
        id: 8,
        state: 'OnTable',
        tableNumber: 2,
        team1: [carla],
        team2: [dora],
        playerCalls: [call(3, 3), call(4, 2)],
      });

      expect(
        repeatCalls([aTable({ number: 4, matches: [match] }), aTable({ number: 2, matches: [other] })])
      ).toStrictEqual([
        { player: carla, tableNumber: 2, callNumber: 3 },
        { player: dora, tableNumber: 2, callNumber: 2 },
        { player: anna, tableNumber: 4, callNumber: 2 },
      ]);
    });

    it('leaves out first calls, requested calls not announced yet and started matches, whose players have arrived', () => {
      const firstCall = aMatch({
        id: 7,
        state: 'OnTable',
        team1: [anna],
        team2: [bernd],
        playerCalls: [call(1, 1), call(2, 1)],
      });
      const requested = aMatch({
        id: 8,
        state: 'OnTable',
        team1: [carla],
        team2: [dora],
        playerCalls: [{ playerId: 3, callNumber: 1, requested: true }, call(4, 1)],
      });
      const started = aMatch({
        id: 9,
        state: 'Started',
        team1: [anna],
        team2: [carla],
        playerCalls: [call(1, 3), call(3, 1)],
      });

      expect(repeatCalls([aTable({ matches: [firstCall, requested, started] })])).toStrictEqual([]);
    });

    it('lists a match waiting at two tables once', () => {
      const match = aMatch({
        id: 7,
        state: 'OnTable',
        tableNumber: 1,
        team1: [anna],
        team2: [bernd],
        playerCalls: [call(1, 2), call(2, 1)],
      });

      expect(
        repeatCalls([aTable({ number: 1, matches: [match] }), aTable({ number: 2, matches: [match] })])
      ).toStrictEqual([{ player: anna, tableNumber: 1, callNumber: 2 }]);
    });
  });
});
