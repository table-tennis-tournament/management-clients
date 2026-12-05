import { MatchStateName } from '@ttt/shared/match-state/match-state';
import { Group } from './group.model';
import { SidePlayer } from './player.model';
import { Discipline } from '../../discipline/discipline.model';
import { StageType } from './stagetype.model';
import { SetScore } from '@ttt/shared/result-entry/result-entry';

export interface Match {
  id: number;
  /** When the match was assigned to its table, then when it was started there; `null` before. */
  startTime: string | null;
  /** The set summary, e.g. `3 : 1`, `null` without a result; also bound to the quick-entry input of the result list. */
  result: string | null;
  /** The per-set points of the match. Read them through `@ttt/shared/result-entry`. */
  sets: SetScore[];
  waitingList: boolean;
  /** The lifecycle state; ask `@ttt/shared/match-state` instead of comparing it. */
  state: MatchStateName;
  /** How many Calls have been announced (0-3): the highest call of the match's players. */
  callNumber: number;
  /** The call (2 or 3) the table manager requested and the caller has not announced yet; 0 while none is. */
  requestedCallNumber: number;
  /** When the first Call was announced; `null` before it. */
  firstCallTime: string | null;
  /** The calls of each player; `requested` while their next call waits for the caller. */
  playerCalls: { playerId: number; callNumber: number; requested: boolean }[];
  /** The table the match is at; `null` while it is at none. */
  tableId: number | null;
  /** The number of the table the match is at, as players see it; not the same as [tableId]. */
  tableNumber: number | null;
  /** The other table a group match waits at, if it has two; it is started at one and leaves the other. */
  secondTableId: number | null;
  /** The number of [secondTableId], as players see it. */
  secondTableNumber: number | null;
  /** The players of each side; empty for a side not yet known. */
  team1: SidePlayer[];
  team2: SidePlayer[];
  /** The knockout stage; `null` for a group match. */
  matchType: StageType | null;
  /** The discipline; `null` only for a match without one in mktt. */
  type: Discipline | null;
  /** The group; `null` for a knockout match. */
  playGroup: Group | null;
  isPlayable: boolean;
  isPlayed: boolean;
  isPlaying: boolean;
  isKampflos: boolean;
}
