import { describe, expect, it } from 'vitest';
import { aTable, aTableMatch, aTablePlayer } from '../../testing/test-data';
import { repeatCalls, shownTables } from './table-overview';

describe('the table overview', () => {
  const anna = aTablePlayer({ id: 1, firstName: 'Anna', lastName: 'Berg', callNumber: 2 });
  const bernd = aTablePlayer({ id: 2, firstName: 'Bernd', lastName: 'Kurz', callNumber: 1 });
  const carla = aTablePlayer({ id: 3, firstName: 'Carla', lastName: 'Lang', callNumber: 3 });
  const dora = aTablePlayer({ id: 4, firstName: 'Dora', lastName: 'Mai', callNumber: 2 });

  it('leaves out the locked tables', () => {
    const free = aTable({ id: 1, number: 1 });
    expect(shownTables([free, aTable({ id: 2, number: 2, isLocked: true })])).toStrictEqual([free]);
  });

  describe('the Second and Third calls', () => {
    it('lists the players of waiting matches with an announced Second or Third call, Third calls first', () => {
      const atTable4 = aTable({ number: 4, waiting: [aTableMatch({ id: 7, callNumber: 2 }, [anna], [bernd])] });
      const atTable2 = aTable({ number: 2, waiting: [aTableMatch({ id: 8, callNumber: 3 }, [carla], [dora])] });

      expect(repeatCalls([atTable2, atTable4])).toStrictEqual([
        { player: carla, tableNumbers: [2], callNumber: 3 },
        { player: dora, tableNumbers: [2], callNumber: 2 },
        { player: anna, tableNumbers: [4], callNumber: 2 },
      ]);
    });

    it('leaves out first calls and the match being played, whose players have arrived', () => {
      const firstCall = aTableMatch({ id: 7, callNumber: 1 }, [bernd], [aTablePlayer({ id: 5, callNumber: 1 })]);
      const playing = aTableMatch({ id: 9, state: 'Started', callNumber: 3 }, [carla], [bernd]);

      expect(repeatCalls([aTable({ playing, waiting: [firstCall] })])).toStrictEqual([]);
    });

    it('lists a match waiting at two tables once, with both tables', () => {
      const match = aTableMatch({ id: 7, callNumber: 2, otherTableNumber: 2 }, [anna], [bernd]);
      const atTwo = { ...match, otherTableNumber: 1 };

      expect(
        repeatCalls([aTable({ number: 1, waiting: [match] }), aTable({ number: 2, waiting: [atTwo] })])
      ).toStrictEqual([{ player: anna, tableNumbers: [1, 2], callNumber: 2 }]);
    });
  });
});
