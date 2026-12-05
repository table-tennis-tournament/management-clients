import { MatchStateName } from '@ttt/shared/match-state/match-state';
import { SetScore } from '@ttt/shared/result-entry/result-entry';
import { Group } from './group';
import { MatchType } from './matchType';
import { Player } from './player';
import { Type } from './type';

export interface Match {
  id: number;
  /** When the match was assigned to its table, then when it was started there; `null` before. */
  startTime: string | null;
  isPlayed: boolean;
  /** The set summary, e.g. `3 : 1`; `null` while the match has no result. */
  result: string | null;
  /** The per-set points of the match. Read them through `@ttt/shared/result-entry`. */
  sets: SetScore[];
  isPlayable: boolean;
  waitingList: boolean;
  /** The table the match is at; `null` while it is at none. */
  tableId: number | null;
  /** The players of each side; the backend always sends both lists, empty for a side not yet known. */
  team1: Player[];
  team2: Player[];
  /** The side ids of [team1] and [team2]: a player id, or `100000 + doubles id`; `null` for a side not yet known. */
  side1Id: number | null;
  side2Id: number | null;
  /** The knockout stage; `null` for a group match. */
  matchType: MatchType | null;
  /** The discipline; `null` only for a match without one in mktt. */
  type: Type | null;
  /** The group; `null` for a knockout match. */
  playGroup: Group | null;
  /** The lifecycle state; ask `@ttt/shared/match-state` instead of comparing it. */
  state: MatchStateName;
  /** How many Calls have been announced (0-3). */
  callNumber: number;
  /** When the first Call was announced; `null` before it. */
  firstCallTime: string | null;
}
