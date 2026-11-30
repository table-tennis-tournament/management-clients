import { Component, Input, inject, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MinuteClock } from '../../../../shared/clock/minute-clock.service';
import { callNumber, isBeingPlayed, minutesSinceFirstCall } from '../../../../shared/match-state/match-state';
import { TableMatch, TableStatus } from '../../../../shared/table-status/table-status';
import { TtPlayerNameReducerPipe } from '../../../../shared/pipes/tt-player-name-reducer.pipe';

/**
 * What is at a table, on its card. The match being played (or the only waiting one) with its stage, result and
 * Sides, the number of matches waiting besides it; once called, its Call and the minutes since the first Call, so
 * the administrator sees whom to end kampflos; once started, its current result (the Sets won and the points of
 * each Set) and since when it has been running. Several waiting matches and none being played: their group.
 */
@Component({
  selector: 'toma-tt-table-match-item',
  templateUrl: './tt-table-match-item.component.html',
  styles: ['.call-info, .set-points { font-size: small; } .last-call { color: red; font-weight: bold; }'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TtPlayerNameReducerPipe, DatePipe],
})
export class TtTableMatchItemComponent {
  private clock = inject(MinuteClock);

  @Input({ required: true })
  table!: TableStatus;

  /** The match the card shows: the one being played, else the only waiting one; `null` for a waiting group. */
  shown(): TableMatch | null {
    return this.table.playing ?? (this.table.waiting.length === 1 ? this.table.waiting[0] : null);
  }

  /** The matches waiting besides the one being played. */
  waitingBesides(): number {
    return this.table.playing ? this.table.waiting.length : 0;
  }

  /** The group of the waiting matches, by name, or its knockout stage. */
  stage(match: TableMatch): string {
    return match.group ? `Gruppe ${match.group.name}` : (match.stage ?? '');
  }

  calls(match: TableMatch): number {
    return callNumber(match);
  }

  waitingMinutes(match: TableMatch): number {
    return minutesSinceFirstCall(match, this.clock.now()) ?? 0;
  }

  isPlaying(match: TableMatch): boolean {
    return isBeingPlayed(match);
  }

  /** The points of each Set entered so far, e.g. `11:5 9:11`. */
  setPoints(match: Pick<TableMatch, 'sets'>): string {
    return match.sets.map((set) => `${set.pointsPlayer1}:${set.pointsPlayer2}`).join(' ');
  }

  /** The whole minutes since the match was started, or `null` without a start time. */
  playingMinutes(match: Pick<TableMatch, 'startTime'>): number | null {
    if (!match.startTime) {
      return null;
    }
    return Math.max(0, Math.floor((this.clock.now() - new Date(match.startTime).getTime()) / 60000));
  }
}
