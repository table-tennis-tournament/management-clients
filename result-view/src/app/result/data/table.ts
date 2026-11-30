import { Match } from './match';

/** A table with the matches at it, as `/table/all` sends it. */
export interface ResultTable {
  id: number;
  /** The table's number, as players see it; `null` only if mktt's table name is not a number. */
  number: number | null;
  isLocked: boolean;
  matches: Match[];
}
