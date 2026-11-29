import { RegisteredPlayer } from './player.model';
import { Discipline } from '../../discipline/discipline.model';

/** A registration of a player for a discipline (`/players/allTypePerPlayer`). */
export interface PlayerType {
  id: number;
  player: RegisteredPlayer;
  type: Discipline;
  paid: boolean;
}
