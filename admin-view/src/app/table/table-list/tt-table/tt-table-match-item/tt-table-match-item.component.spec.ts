import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MinuteClock } from '../../../../shared/clock/minute-clock.service';
import { TableMatch } from '../../../../shared/table-status/table-status';
import { TtTableMatchItemComponent } from './tt-table-match-item.component';
import { aTable, aTableMatch } from '../../../../testing/test-data';

describe('the match on a table card', () => {
  let item: TtTableMatchItemComponent;
  const started: TableMatch = aTableMatch({
    id: 1,
    state: 'Started',
    startTime: '2026-11-22T10:05:00+01:00',
    sets: [
      { pointsPlayer1: 11, pointsPlayer2: 5 },
      { pointsPlayer1: 9, pointsPlayer2: 11 },
    ],
  });
  const waiting = (id: number) => aTableMatch({ id, group: { id: 1, name: 'A' } });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: MinuteClock, useValue: { now: signal(Date.parse('2026-11-22T09:17:40Z')) } }],
    });
    item = TestBed.runInInjectionContext(() => new TtTableMatchItemComponent());
  });

  it('shows the match being played and how many wait besides it', () => {
    item.table = aTable({ playing: started, waiting: [waiting(2), waiting(3)] });
    expect([item.shown(), item.waitingBesides()]).toEqual([started, 2]);
  });

  it('shows the only waiting match', () => {
    item.table = aTable({ waiting: [waiting(2)] });
    expect([item.shown()?.id, item.waitingBesides()]).toEqual([2, 0]);
  });

  it('shows a waiting group, not one of its matches', () => {
    item.table = aTable({ waiting: [waiting(2), waiting(3)] });
    expect([item.shown(), item.stage(waiting(2))]).toEqual([null, 'Gruppe A']);
  });

  it('names the knockout stage of a match without a group', () => {
    expect(item.stage(aTableMatch({ stage: 'Finale' }))).toBe('Finale');
  });

  it('shows the points of each Set of the current result', () => {
    expect(item.setPoints(started)).toBe('11:5 9:11');
    expect(item.setPoints({ sets: [] })).toBe('');
  });

  it('shows the whole minutes since the start, in the offset the backend sends', () => {
    expect(item.playingMinutes(started)).toBe(12);
  });

  it('shows no playing time without a start time', () => {
    expect(item.playingMinutes({ ...started, startTime: null })).toBeNull();
  });

  it('shows the playing time only while the match is played', () => {
    expect([item.isPlaying(started), item.isPlaying({ ...started, state: 'OnTable' })]).toEqual([true, false]);
  });
});
