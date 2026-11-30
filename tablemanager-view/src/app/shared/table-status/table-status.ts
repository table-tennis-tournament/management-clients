/*
 * Table status: a Table with what is happening at it (GLOSSARY.md), as `GET /api/v2/tables` sends it.
 *
 * This folder is copied verbatim into admin-view, result-view and tablemanager-view
 * (`src/app/shared/table-status/`). Keep the copies identical; change them together.
 *
 * The backend derives everything here (the match being played, the waiting matches, Sets won, the winner, each
 * player's calls, the other table of a match at two tables); clients render it and do not derive it again.
 */
import { MatchStateName } from '../match-state/match-state';
import { SetScore, SetsWon, Side } from '../result-entry/result-entry';

export interface TableStatus {
  id: number;
  /** The table's number, as players see it; `null` only if mktt's table name is not a number. */
  number: number | null;
  isLocked: boolean;
  /** "2.Tisch": the waiting matches are one group of at least four players and may wait at a second table. */
  secondTableAllowed: boolean;
  /** The match being played at the table; `null` while none is. */
  playing: TableMatch | null;
  /** The matches waiting at the table (also as their second table), by discipline and match number. */
  waiting: TableMatch[];
}

/** A match as a Table shows it: being played (`Started`) or waiting (`OnTable`). */
export interface TableMatch {
  id: number;
  state: MatchStateName;
  /** `null` only for a match without a discipline in mktt. */
  discipline: { id: number; name: string } | null;
  /** The group; `null` for a knockout match. */
  group: { id: number; name: string } | null;
  /** The stage's name (Gruppenspiel, Finale, ...); `null` if mktt stores none. */
  stage: string | null;
  /** Side 1 and Side 2, always both; a Side not known yet has no players. */
  sides: TableSide[];
  sets: SetScore[];
  setsWon: SetsWon;
  /** The Side that has won three Sets; `null` while the match is undecided. */
  winner: Side | null;
  /** The match's Call (0-3): the highest call of its players. */
  callNumber: number;
  /** The call (2 or 3) requested from the caller and not announced yet; 0 while none is requested. */
  requestedCallNumber: number;
  /** When the first Call was announced; `null` before it. */
  firstCallTime: string | null;
  /** When the match was assigned to the table, then when it was started there. */
  startTime: string | null;
  /** The number of the other table a match waiting at two tables is at; `null` for a match at one table. */
  otherTableNumber: number | null;
}

export interface TableSide {
  players: TablePlayer[];
}

export interface TablePlayer {
  id: number;
  firstName: string;
  lastName: string;
  /** The club's name; empty for a player without a club. */
  club: string;
  /** How often the player has been called: 0 before the first Call, then 1 to 3. */
  callNumber: number;
  /** The player's next call is requested and waits for the caller. */
  callRequested: boolean;
}

/** The players of both Sides of [match]. */
export function playersOf(match: TableMatch): TablePlayer[] {
  return match.sides.flatMap((side) => side.players);
}

/** Every match at [table]: the one being played first, then the waiting ones. */
export function matchesAt(table: TableStatus): TableMatch[] {
  return table.playing ? [table.playing, ...table.waiting] : table.waiting;
}
