import { MatchAggregate } from '../../shared/data/match.aggregate';
import { Player } from '../../shared/data/player.model';

export const testPlayers: Player[] = [
  { id: 278, firstName: 'Dirk', lastName: 'Butz', ttr: 1715 },
  { id: 279, firstName: 'Christoph', lastName: 'Gau', ttr: 1767 },
];

const sebald: Player = { id: 206, firstName: 'Martin', lastName: 'Sebald', ttr: 1484 };
const jaenicke: Player = { id: 76, firstName: 'Frank', lastName: 'Jänicke', ttr: 1696 };
const kirsamer: Player = { id: 177, firstName: 'Anton', lastName: 'Kirsamer', ttr: 1489 };

export const testAggregate: MatchAggregate[] = [
  {
    name: 'Gruppenspiel 01',
    startTime: '2019-01-19T16:13:21+01:00',
    callNumber: 1,
    firstCallTime: null,
    tableNumbers: [6],
    discipline: { id: 7, name: 'Herren C', kind: 1, active: true },
    players: [sebald, jaenicke, kirsamer],
    matches: [
      { id: 129, startTime: '2019-01-19T16:13:21+01:00', team1: [sebald], team2: [jaenicke] },
      { id: 130, startTime: '2019-01-19T16:13:21+01:00', team1: [kirsamer], team2: [jaenicke] },
    ],
  },
];
