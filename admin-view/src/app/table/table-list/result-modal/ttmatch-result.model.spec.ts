import { aMatch, aSidePlayer, aTableMatch, aTablePlayer } from '../../../testing/test-data';
import { resultEntryOf, resultEntryOfTableMatch } from './ttmatch-result.model';

describe('the match the result dialog shows', () => {
  const sets = [{ pointsPlayer1: 11, pointsPlayer2: 5 }];

  it('names the discipline and the stage of a match of a discipline', () => {
    const anna = aSidePlayer({ id: 1 });
    const bernd = aSidePlayer({ id: 2 });
    const match = aMatch({
      id: 4,
      type: { id: 1, name: 'Herren A', kind: 1, active: true },
      matchType: { id: 1, name: 'Finale' },
      team1: [anna],
      team2: [bernd],
      sets,
    });

    expect(resultEntryOf(match)).toStrictEqual({
      id: 4,
      title: 'Herren A Finale',
      side1: [anna],
      side2: [bernd],
      sets,
    });
  });

  it('names the discipline and the stage of a match at a table', () => {
    const anna = aTablePlayer({ id: 1 });
    const bernd = aTablePlayer({ id: 2 });
    const match = aTableMatch(
      { id: 4, discipline: { id: 1, name: 'Herren A' }, stage: 'Gruppenspiel', sets },
      [anna],
      [bernd]
    );

    expect(resultEntryOfTableMatch(match)).toStrictEqual({
      id: 4,
      title: 'Herren A Gruppenspiel',
      side1: [anna],
      side2: [bernd],
      sets,
    });
  });
});
