import { Club } from './club';

/** A player of a match side. */
export interface Player {
  id: number;
  /** Empty when mktt stores none. */
  firstName: string;
  /** Empty when mktt stores none. */
  lastName: string;
  /** `null` for a player without a TTR. */
  ttr: number | null;
  /** `null` for a player without a club. */
  club: Club | null;
}
