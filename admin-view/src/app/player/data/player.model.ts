import { Club } from '../../shared/data/club.model';
import { Player } from '../../shared/data/player.model';

/** A registered player (`/players`). */
export interface RegisteredPlayer extends Player {
  sex: string | null;
  /** `null` for a player without a club. */
  club: Club | null;
  paid: boolean;
  active: boolean;
}
