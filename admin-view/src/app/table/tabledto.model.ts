import { Match } from '../shared/data/match.model';

export interface TableDto {
  id: number;
  /** The table's number, as players see it; `null` only if mktt's table name is not a number. */
  number: number | null;
  isLocked: boolean;
  matches: Match[];
}
