import { Match } from '../result/data/match';
import { Player } from '../result/data/player';
import { ResultTable } from '../result/data/table';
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
  tableNumber: null,
  team1: [],
  team2: [],
  side1Id: null,
  side2Id: null,
  matchType: null,
  type: null,
  playGroup: null,
  state: 'Open',
  callNumber: 0,
  playerCalls: [],
  firstCallTime: null,
  ...match,
});

export const aTable = (table: Partial<ResultTable> = {}): ResultTable => ({
  id: 1,
  number: 1,
  isLocked: false,
  matches: [],
  ...table,
});
