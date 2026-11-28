import { Match } from '../table-list/match/match.model';
import { Player } from '../table-list/match/player.model';
import { Result } from '../table-list/match/result.model';
import { Table } from '../table-list/tt-table/table.model';

/**
 * Complete models for specs: every field the backend always sends, with neutral values. Pass what the test is
 * about; the rest stays as it is here.
 */
export const aPlayer = (player: Partial<Player> = {}): Player => ({
  player_id: 1,
  first_name: '',
  last_name: '',
  club: '',
  call_count: 0,
  call_requested: false,
  ...player,
});

export const aResult = (result: Partial<Result> = {}): Result => ({
  games: [],
  games_won_player_a: 0,
  games_won_player_b: 0,
  ...result,
});

export const aMatch = (match: Partial<Match> = {}): Match => ({
  match_id: 1,
  result: aResult(),
  players_a: [],
  players_b: [],
  stage: null,
  classification: '',
  state: 'OnTable',
  callNumber: 0,
  requestedCallNumber: 0,
  firstCallTime: null,
  ...match,
});

export const aTable = (table: Partial<Table> = {}): Table => ({
  table_id: 1,
  table_number: 1,
  table_manager_id: 1,
  matches: [],
  ...table,
});
