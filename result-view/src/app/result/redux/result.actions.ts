import { createAction, props } from '@ngrx/store';
import { DisciplineGroup } from '../data/discipline.group';
import { DisciplineStage } from '../data/discipline.stage';
import { Match } from '../data/match';
import { TableStatus } from '../../shared/table-status/table-status';
import { Type } from '../data/type';

export const loadTypes = createAction('[Types] Load');

export const loadTypesSuccess = createAction('[Types] Load Success', props<{ types: Type[] }>());

export const loadTypesError = createAction('[Types] Load Error');

/** Shows the discipline [typeId]; its matches are loaded. */
export const selectType = createAction('[Types] Select', props<{ typeId: number }>());

export const loadMatches = createAction('[Matches] Load', props<{ typeId: number }>());

export const loadMatchesSuccess = createAction(
  '[Matches] Load Success',
  props<{ matches: Match[]; groups: DisciplineGroup[]; stages: DisciplineStage[] }>()
);

export const loadMatchesError = createAction('[Matches] Load Error');

/** Shows the tables ("Tische") instead of a discipline; they are loaded. */
export const selectTables = createAction('[Tables] Select');

export const loadTables = createAction('[Tables] Load');

export const loadTablesSuccess = createAction('[Tables] Load Success', props<{ tables: TableStatus[] }>());

export const loadTablesError = createAction('[Tables] Load Error');
