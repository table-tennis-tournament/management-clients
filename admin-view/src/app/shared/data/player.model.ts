import { Club } from './club.model';

/** What every player the backend sends carries: the players of a match side, of a Call and registered ones. */
export interface Player {
  id: number;
  /** Empty when mktt stores none. */
  firstName: string;
  /** Empty when mktt stores none. */
  lastName: string;
  /** `null` for a player without a TTR. */
  ttr: number | null;
}

/** A player of a match side (`team1`, `team2`). */
export interface SidePlayer extends Player {
  /** `null` for a player without a club. */
  club: Club | null;
  paid: boolean;
  /** The disciplines the player is still in, by id. */
  types: number[];
}
