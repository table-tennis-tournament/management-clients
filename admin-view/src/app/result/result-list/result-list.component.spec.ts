import { TestBed } from '@angular/core/testing';
import { ResultListComponent } from './result-list.component';
import { aMatch } from '../../testing/test-data';

describe('the result list', () => {
  let list: ResultListComponent;
  let saved: unknown[];
  // the store hands out frozen matches; the quick entry must not write into them
  const finished = (id: number, typeId = 1) =>
    Object.freeze(aMatch({ id, state: 'Finished', type: { id: typeId, name: '', kind: 1, active: true } }));

  beforeEach(() => {
    list = TestBed.runInInjectionContext(() => new ResultListComponent());
    saved = [];
    list.resultCompleteForMatch.subscribe((result) => saved.push(result));
  });

  it('lists the freed matches waiting for their result, of all or one discipline', () => {
    const open = aMatch({ id: 3, state: 'Open' });
    list.matches = [finished(1), finished(2, 2), open];
    expect(list.selectedMatches.map((match) => match.id)).toEqual([1, 2]);

    list.onTypeChanged(2);
    expect(list.selectedMatches.map((match) => match.id)).toEqual([2]);
  });

  it('saves the Sets typed for a match once they are a final result, and marks the winner', () => {
    const match = finished(1);

    list.onKeyUp('5 -7', match);
    list.checkResultAndClose(match);
    expect(saved).toEqual([]);

    list.onKeyUp('5 -7 9 8', match);
    expect(list.enteredWinner(match)).toBe(1);
    list.checkResultAndClose(match);

    expect(saved).toEqual([
      {
        match,
        result: [
          { pointsPlayer1: 11, pointsPlayer2: 5 },
          { pointsPlayer1: 7, pointsPlayer2: 11 },
          { pointsPlayer1: 11, pointsPlayer2: 9 },
          { pointsPlayer1: 11, pointsPlayer2: 8 },
        ],
      },
    ]);
    expect(list.enteredWinner(match)).toBeNull();
  });

  it('keeps the input of each match apart when the list changes', () => {
    const first = finished(1);
    const second = finished(2);
    list.onKeyUp('5 5 5', second);
    list.matches = [first, second];

    expect([list.enteredWinner(first), list.enteredWinner(second)]).toEqual([null, 1]);
  });

  it('does not save input with an invalid Set', () => {
    const match = finished(1);
    list.onKeyUp('5 x 5', match);
    list.checkResultAndClose(match);

    expect(saved).toEqual([]);
  });
});
