import { Game } from './game.model';

/** What a result command sends: the Sets entered so far. */
export type EnteredResult = Pick<Result, 'games'>;

export interface Result {
  games: Game[];
  games_won_player_a: number;
  games_won_player_b: number;
}
