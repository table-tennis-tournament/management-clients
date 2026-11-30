import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { Match } from '../../../../shared/data/match.model';
import {
  callNumber,
  isAtTable,
  isCompleted,
  isFinished,
  isWalkover,
  isQueued,
  isWaiting,
} from '../../../../shared/match-state/match-state';
import { TeamItemComponent } from '../../../../shared/team-item/team-item.component';
import { ResultPipe } from '../../../../shared/pipes/result.pipe';

@Component({
  selector: 'toma-discipline-stage-item',
  templateUrl: './discipline-stage-item.component.html',
  styleUrls: ['./discipline-stage-item.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TeamItemComponent, ResultPipe],
})
export class DisciplineStageItemComponent {
  @Input({ required: true })
  match!: Match;

  isMatchComplete() {
    return isCompleted(this.match);
  }

  isMatchInWaitingList() {
    return isQueued(this.match);
  }

  /** At its table and waiting for the first Call ("A" badge). */
  isMatchCallable() {
    return isAtTable(this.match) && callNumber(this.match) === 0;
  }

  /** Freed at its table, its result is still to be entered ("F" badge). */
  isMatchFinished() {
    return isFinished(this.match);
  }

  /** Not played: a walkover ("K" badge). */
  isMatchWalkover() {
    return isWalkover(this.match);
  }

  isMatchBlocked() {
    return isWaiting(this.match) && !this.match.isPlayable;
  }
}
