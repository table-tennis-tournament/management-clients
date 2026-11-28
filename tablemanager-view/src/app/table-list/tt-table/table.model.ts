import { Match } from '../match/match.model';

export interface Table {
  table_id: number;
  /** The table's number, as players see it; `null` only if mktt's table name is not a number. */
  table_number: number | null;
  table_manager_id: number;
  matches: Match[];
}
