import { Match } from '../table-list/match/match.model';
import { Player } from '../table-list/match/player.model';
import { Table } from '../table-list/tt-table/table.model';

/**
 * Complete models for specs: every field the backend always sends, with neutral values. Pass what the test is
 * about; the rest stays as it is here.
 */
export const aPlayer = (player: Partial<Player> = {}): Player => ({
  id: 1,
  firstName: '',
  lastName: '',
  club: '',
  callNumber: 0,
  callRequested: false,
  ...player,
});

/** A match with [side1] and [side2] as its Sides. */
export const aMatch = (match: Partial<Match> = {}, side1: Player[] = [], side2: Player[] = []): Match => ({
  id: 1,
  state: 'OnTable',
  discipline: null,
  group: null,
  stage: null,
  sides: [{ players: side1 }, { players: side2 }],
  sets: [],
  setsWon: { player1: 0, player2: 0 },
  winner: null,
  callNumber: 0,
  requestedCallNumber: 0,
  firstCallTime: null,
  startTime: null,
  otherTableNumber: null,
  ...match,
});

export const aTable = (table: Partial<Table> = {}): Table => ({
  id: 1,
  number: 1,
  isLocked: false,
  secondTableAllowed: false,
  playing: null,
  waiting: [],
  ...table,
});
