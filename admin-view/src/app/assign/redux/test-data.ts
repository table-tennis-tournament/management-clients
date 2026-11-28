import { aMatch } from '../../testing/test-data';
import { Match } from '../../shared/data/match.model';

export const MatchTestData: Match[] = [
  aMatch({
    id: 1,
    isPlayed: true,
    result: '3 : 0',
    sets: [
      { pointsPlayer1: 11, pointsPlayer2: 5 },
      { pointsPlayer1: 11, pointsPlayer2: 5 },
      { pointsPlayer1: 11, pointsPlayer2: 5 },
    ],
    state: 'Open',
    team1: [
      {
        id: 272,
        firstName: 'Karlheinz',
        lastName: 'Barry',
        ttr: 1086,
        club: {
          id: 5,
          name: 'TTV Albersweiler',
        },
        paid: false,
        types: [],
      },
    ],
    team2: [
      {
        id: 55,
        firstName: 'Thomas',
        lastName: 'Bauer',
        ttr: 1269,
        club: {
          id: 7,
          name: 'TG Aue 1895',
        },
        paid: false,
        types: [2],
      },
    ],
    matchType: {
      id: 9,
      name: 'Gruppenspiel',
    },
    type: {
      id: 1,
      name: 'Herren D 0-1500',
      kind: 1,
      active: true,
    },
    playGroup: {
      id: 1,
      name: '01 ',
    },
    isPlayable: true,
    waitingList: false,
    tableId: null,
  }),
];
