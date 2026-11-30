import {
  LoadTables,
  LoadTablesError,
  LoadTablesSuccess,
  LockTable,
  LockTableError,
  LockTableSuccess,
  FreeTableSuccess,
} from './table.actions';
import { reduceTableState, TableState } from './table.reducer';
import { TableTestData } from './test-data';

const initialState: TableState = Object.freeze({
  tables: [],
  tablesLoading: false,
});

const someTableTestData = TableTestData.twoTables;
const secondTableLocked = TableTestData.twoTablesSecondLocked;

describe('the table reducer', () => {
  it('should handle the LoadTable action correctly', () => {
    const expectedState = {
      ...initialState,
      tablesLoading: true,
    };

    const newState = reduceTableState(initialState, new LoadTables(null));
    expect(newState).toEqual(expectedState);
  });

  it('should handle the LoadTablesSuccess action correctly', () => {
    const expectedState = {
      ...initialState,
      tables: someTableTestData,
      tablesLoading: false,
    };

    const newState = reduceTableState(initialState, new LoadTablesSuccess(someTableTestData));
    expect(newState).toEqual(expectedState);
  });

  it('should handle the LoadTablesError action correctly', () => {
    const expectedState = {
      ...initialState,
      tablesLoading: false,
    };

    const newState = reduceTableState(initialState, new LoadTablesError(null));
    expect(newState).toEqual(expectedState);
  });

  it('should handle the LockTable action correctly', () => {
    const expectedState = {
      ...initialState,
    };

    const newState = reduceTableState(initialState, new LockTable(1));
    expect(newState).toEqual(expectedState);
  });

  it('should handle the LockTablesSuccess action correctly', () => {
    const twoTableState = {
      tables: someTableTestData,
      tablesLoading: false,
    };
    const expectedState = {
      ...initialState,
      tables: secondTableLocked,
    };

    const newState = reduceTableState(twoTableState, new LockTableSuccess(5));
    expect(newState).toEqual(expectedState);
  });

  it('takes freed matches off their tables at once, the one being played as well as waiting ones', () => {
    const state = { tables: TableTestData.withMatches, tablesLoading: false };

    const newState = reduceTableState(state, new FreeTableSuccess({ matchIds: [1, 3] }));

    expect(newState.tables.map((table) => [table.playing?.id ?? null, table.waiting.map((match) => match.id)])).toEqual(
      [
        [null, [2]],
        [null, []],
      ]
    );
  });

  it('should handle the LockTablesError action correctly', () => {
    const expectedState = {
      ...initialState,
    };

    const newState = reduceTableState(initialState, new LockTableError(null));
    expect(newState).toEqual(expectedState);
  });
});
