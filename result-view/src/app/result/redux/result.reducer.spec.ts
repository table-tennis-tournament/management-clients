import { describe, expect, it } from 'vitest';
import * as ResultActions from './result.actions';
import { initialState, initialTablesState, reducer, tableReducer } from './result.reducer';
import { aTable, aType } from '../../testing/test-data';

const herren = aType({ id: 1, name: 'Herren' });
const damen = aType({ id: 2, name: 'Damen' });

describe('the types reducer', () => {
  it('selects the first discipline when nothing is selected yet', () => {
    expect(reducer(initialState, ResultActions.loadTypesSuccess({ types: [herren, damen] }))).toStrictEqual({
      types: [herren, damen],
      selectedTypeId: 1,
      showsTables: false,
    });
  });

  // regression: every reload of the types used to jump back to the first discipline
  it('keeps the selected discipline when the types are reloaded', () => {
    const selected = reducer(initialState, ResultActions.selectType({ typeId: 2 }));
    expect(reducer(selected, ResultActions.loadTypesSuccess({ types: [herren, damen] }))).toStrictEqual({
      types: [herren, damen],
      selectedTypeId: 2,
      showsTables: false,
    });
  });

  it('falls back to the first discipline when the selected one is gone', () => {
    const selected = reducer(initialState, ResultActions.selectType({ typeId: 3 }));
    expect(reducer(selected, ResultActions.loadTypesSuccess({ types: [herren, damen] })).selectedTypeId).toBe(1);
  });

  it('shows the tables instead of the discipline, and the discipline again once it is selected', () => {
    const tables = reducer(
      reducer(initialState, ResultActions.selectType({ typeId: 2 })),
      ResultActions.selectTables()
    );
    expect(tables).toStrictEqual({ types: [], selectedTypeId: 2, showsTables: true });
    expect(reducer(tables, ResultActions.selectType({ typeId: 1 })).showsTables).toBe(false);
  });

  it('selects nothing without disciplines', () => {
    expect(reducer(initialState, ResultActions.loadTypesSuccess({ types: [] })).selectedTypeId).toBeNull();
  });
});

describe('the tables reducer', () => {
  it('keeps the loaded tables', () => {
    const tables = [aTable({ id: 3 })];
    expect(tableReducer(initialTablesState, ResultActions.loadTablesSuccess({ tables }))).toStrictEqual({ tables });
  });
});
