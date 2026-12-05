import { Discipline } from '../discipline/discipline.model';
import { RegisteredPlayer } from '../player/data/player.model';
import { CallerMatch, MatchAggregate } from '../shared/data/match.aggregate';
import { Match } from '../shared/data/match.model';
import { Player, SidePlayer } from '../shared/data/player.model';
import { TableMatch, TablePlayer, TableStatus } from '@ttt/shared/table-status/table-status';

/**
 * Complete models for specs and test data: every field the backend always sends, with neutral values. Pass what
 * the test is about; the rest stays as it is here.
 */
export const aPlayer = (player: Partial<Player> = {}): Player => ({
  id: 1,
  firstName: '',
  lastName: '',
  ttr: null,
  ...player,
});

export const aSidePlayer = (player: Partial<SidePlayer> = {}): SidePlayer => ({
  ...aPlayer(),
  club: null,
  paid: false,
  types: [],
  ...player,
});

export const aRegisteredPlayer = (player: Partial<RegisteredPlayer> = {}): RegisteredPlayer => ({
  ...aPlayer(),
  sex: null,
  club: null,
  paid: false,
  active: true,
  ...player,
});

export const aDiscipline = (discipline: Partial<Discipline> = {}): Discipline => ({
  id: 1,
  name: '',
  kind: 1,
  active: true,
  ...discipline,
});

export const aMatch = (match: Partial<Match> = {}): Match => ({
  id: 1,
  startTime: null,
  result: null,
  sets: [],
  waitingList: false,
  state: 'Open',
  callNumber: 0,
  requestedCallNumber: 0,
  firstCallTime: null,
  playerCalls: [],
  tableId: null,
  tableNumber: null,
  secondTableId: null,
  secondTableNumber: null,
  team1: [],
  team2: [],
  matchType: null,
  type: null,
  playGroup: null,
  isPlayable: false,
  isPlayed: false,
  isPlaying: false,
  isKampflos: false,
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

export const aCallerMatch = (match: Partial<CallerMatch> = {}): CallerMatch => ({
  id: 1,
  startTime: null,
  team1: [],
  team2: [],
  ...match,
});

export const aMatchAggregate = (aggregate: Partial<MatchAggregate> = {}): MatchAggregate => ({
  name: '',
  startTime: null,
  callNumber: 1,
  firstCallTime: null,
  discipline: null,
  players: [],
  matches: [],
  tableNumbers: [],
  ...aggregate,
});
