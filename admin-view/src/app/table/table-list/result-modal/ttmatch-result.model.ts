import { Match } from '../../../shared/data/match.model';
import { SidePlayer } from '../../../shared/data/player.model';
import { SetScore } from '../../../shared/result-entry/result-entry';
import { TableMatch, TablePlayer } from '../../../shared/table-status/table-status';

export interface TTMatchResult {
  match: Pick<Match, 'id'>;
  result: SetScore[];
  /** The match was not played: a Side did not appear and the other wins with [result] ("kampflos"). */
  kampflos?: boolean;
}

/** What the result dialog shows of a match: from the matches of a discipline or from a Table status. */
export interface ResultEntryMatch {
  id: number;
  /** The discipline and the stage, e.g. "Herren Gruppenspiel". */
  title: string;
  side1: (SidePlayer | TablePlayer)[];
  side2: (SidePlayer | TablePlayer)[];
  /** The Sets entered so far. */
  sets: SetScore[];
}

/** What the result dialog is opened with. */
export interface ResultModalData {
  match: ResultEntryMatch;
  /** Offers the kampflos checkbox; only the Assign view enters walkovers. */
  kampflosAllowed?: boolean;
}

/** A match of a discipline, for the result dialog. */
export function resultEntryOf(match: Match): ResultEntryMatch {
  return {
    id: match.id,
    title: [match.type?.name, match.matchType?.name].filter((name) => name != null).join(' '),
    side1: match.team1,
    side2: match.team2,
    sets: match.sets,
  };
}

/** A match at a table, for the result dialog. */
export function resultEntryOfTableMatch(match: TableMatch): ResultEntryMatch {
  return {
    id: match.id,
    title: [match.discipline?.name, match.stage].filter((name) => name != null).join(' '),
    side1: match.sides[0]?.players ?? [],
    side2: match.sides[1]?.players ?? [],
    sets: match.sets,
  };
}
