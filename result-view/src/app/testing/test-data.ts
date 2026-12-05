import { Match } from '../result/data/match';
import { Player } from '../result/data/player';
import { TableMatch, TablePlayer, TableStatus } from '@ttt/shared/table-status/table-status';
import { Type } from '../result/data/type';

/**
 * Complete models for specs: every field the backend always sends, with neutral values. Pass what the test is
 * about; the rest stays as it is here.
 */
export const aPlayer = (player: Partial<Player> = {}): Player => ({
  id: 1,
  firstName: '',
  lastName: '',
  ttr: null,
  club: null,
  ...player,
});

export const aType = (type: Partial<Type> = {}): Type => ({
  id: 1,
  name: '',
  kind: 1,
  active: true,
  ...type,
});

export const aMatch = (match: Partial<Match> = {}): Match => ({
  id: 1,
  startTime: null,
  isPlayed: false,
  result: null,
  sets: [],
  isPlayable: false,
  waitingList: false,
  tableId: null,
  team1: [],
  team2: [],
  side1Id: null,
  side2Id: null,
  matchType: null,
  type: null,
  playGroup: null,
  state: 'Open',
  callNumber: 0,
  firstCallTime: null,
  ...match,
});

export const aTablePlayer = (player: Partial<TablePlayer> = {}): TablePlayer => ({
  id: 1,
  firstName: '',
  lastName: '',
  club: '',
  callNumber: 0,
  callRequested: false,
  ...player,
});

/** A match at a table with [side1] and [side2] as its Sides. */
export const aTableMatch = (
  match: Partial<TableMatch> = {},
  side1: TablePlayer[] = [],
  side2: TablePlayer[] = []
): TableMatch => ({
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

export const aTable = (table: Partial<TableStatus> = {}): TableStatus => ({
  id: 1,
  number: 1,
  isLocked: false,
  secondTableAllowed: false,
  playing: null,
  waiting: [],
  ...table,
});
