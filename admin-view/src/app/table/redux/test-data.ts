import { aTable, aTableMatch } from '../../testing/test-data';

export const TableTestData = {
  twoTables: [aTable({ id: 1, number: 1 }), aTable({ id: 2, number: 5 })],
  twoTablesSecondLocked: [aTable({ id: 1, number: 1 }), aTable({ id: 2, number: 5, isLocked: true })],
  /** Table 1 plays match 1 while match 2 waits; table 2 has match 3 waiting. */
  withMatches: [
    aTable({ id: 1, number: 1, playing: aTableMatch({ id: 1, state: 'Started' }), waiting: [aTableMatch({ id: 2 })] }),
    aTable({ id: 2, number: 2, waiting: [aTableMatch({ id: 3 })] }),
  ],
};
