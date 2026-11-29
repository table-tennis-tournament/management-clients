import { Discipline } from '../discipline/discipline.model';
import { RegisteredPlayer } from '../player/data/player.model';
import { CallerMatch, MatchAggregate } from '../shared/data/match.aggregate';
import { Match } from '../shared/data/match.model';
import { Player, SidePlayer } from '../shared/data/player.model';
import { TableDto } from '../table/tabledto.model';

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

export const aTable = (table: Partial<TableDto> = {}): TableDto => ({
  id: 1,
  number: 1,
  isLocked: false,
  matches: [],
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
