import { MatchStateName } from '../../shared/match-state/match-state';
import { Player } from './player.model';
import { Result } from './result.model';

export interface Match {
  match_id: number;
  result: Result;
  /** The players of each side; the backend always sends both lists. */
  players_a: Player[];
  players_b: Player[];
  /** The knockout stage (Finale, Halbfinale, ...); `null` for a group match. */
  stage: string | null;
  /** The discipline's name. */
  classification: string;
  /** The lifecycle state; ask `shared/match-state` instead of comparing it. */
  state: MatchStateName;
  /** How many Calls have been announced (0-3): the highest call of the match's players. */
  callNumber: number;
  /** The call (2 or 3) requested from the caller and not announced yet; 0 while none is requested. */
  requestedCallNumber: number;
  /** When the first Call was announced; `null` before it. */
  firstCallTime: string | null;
}
