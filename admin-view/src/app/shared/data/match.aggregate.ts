import { Discipline } from '../../discipline/discipline.model';
import { Player } from './player.model';

/** A match of a [MatchAggregate]. */
export interface CallerMatch {
  id: number;
  /** When the match was assigned to its table; `null` before. */
  startTime: string | null;
  team1: Player[];
  team2: Player[];
}

/** The matches at one table the caller announces a Call for. */
export interface MatchAggregate {
  /** The knockout stage and the group, e.g. "Finale" or "Gruppe 3"; empty if the match has neither. */
  name: string;
  /** When the first match was assigned to its table; `null` before. */
  startTime: string | null;
  /** The Call to announce: 1 for the first Call, 2 or 3 for a requested Second or Third call. */
  callNumber: number;
  /** When the first Call was announced; `null` before it. */
  firstCallTime: string | null;
  /** `null` only for a match without a discipline in mktt. */
  discipline: Discipline | null;
  /** The players the Call names: all for the first Call, only the missing ones for a Second or Third call. */
  players: Player[];
  matches: CallerMatch[];
  tableNumbers: number[];
}
