import { Action, createFeatureSelector, createReducer, createSelector, on } from '@ngrx/store';
import { DisciplineGroup } from '../data/discipline.group';
import { DisciplineStage } from '../data/discipline.stage';
import { Match } from '../data/match';
import { TableStatus } from '../../shared/table-status/table-status';
import { Type } from '../data/type';
import * as TableActions from './result.actions';

export interface TypesState {
  types: Type[];
  /** The displayed discipline; kept across reloads of the types. */
  selectedTypeId: number | null;
  /** Whether the tables ("Tische") are shown instead of [selectedTypeId]. */
  showsTables: boolean;
}

export const initialState: TypesState = {
  types: [],
  selectedTypeId: null,
  showsTables: false,
};

export interface MatchState {
  matches: Match[];
  groups: DisciplineGroup[];
  stages: DisciplineStage[];
}

export const initialMatchState: MatchState = {
  matches: [],
  groups: [],
  stages: [],
};

export interface TablesState {
  tables: TableStatus[];
}

export const initialTablesState: TablesState = {
  tables: [],
};

export interface AppState {
  disciplines: TypesState;
  matches: MatchState;
  tables: TablesState;
}

const typeReducer = createReducer(
  initialState,
  on(TableActions.loadTypesSuccess, (state, { types }) => ({
    ...state,
    types,
    // keep the selection while it still exists, otherwise show the first discipline
    selectedTypeId: types.some((type) => type.id === state.selectedTypeId)
      ? state.selectedTypeId
      : (types[0]?.id ?? null),
  })),
  on(TableActions.selectType, (state, { typeId }) => ({ ...state, selectedTypeId: typeId, showsTables: false })),
  on(TableActions.selectTables, (state) => ({ ...state, showsTables: true }))
);

const tablesReducer = createReducer(
  initialTablesState,
  on(TableActions.loadTablesSuccess, (state, { tables }) => ({ ...state, tables }))
);

const matchesReducer = createReducer(
  initialMatchState,
  on(TableActions.loadMatchesSuccess, (state, { matches, groups, stages }) => ({
    ...state,
    matches,
    groups,
    stages,
  }))
);

export function reducer(state: TypesState | undefined, action: Action) {
  return typeReducer(state, action);
}

export function matchReducer(state: MatchState | undefined, action: Action) {
  return matchesReducer(state, action);
}

export function tableReducer(state: TablesState | undefined, action: Action) {
  return tablesReducer(state, action);
}

export const selectFeature = createFeatureSelector<AppState, TypesState>('disciplines');
export const selectMatchFeature = createFeatureSelector<AppState, MatchState>('matches');
export const selectTablesFeature = createFeatureSelector<AppState, TablesState>('tables');

export const getTypes = createSelector(selectFeature, (state: TypesState) => state.types);
export const getSelectedTypeId = createSelector(selectFeature, (state: TypesState) => state.selectedTypeId);
export const getShowsTables = createSelector(selectFeature, (state: TypesState) => state.showsTables);
export const getTables = createSelector(selectTablesFeature, (state: TablesState) => state.tables);

export const getMatches = createSelector(selectMatchFeature, (state: MatchState) => state.matches);

export const getStages = createSelector(selectMatchFeature, (state: MatchState) => state.stages);

export const getGroups = createSelector(selectMatchFeature, (state: MatchState) => state.groups);
