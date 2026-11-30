import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { setsWon, setWinner, SetScore, SetsWon, Side } from '../../shared/result-entry/result-entry';
import { Match } from '../data/match';
import { ResultTable } from '../data/table';
import { repeatCalls, RepeatCall, tableEntries, TableEntry } from './table-overview';

/** A played match as the overview shows it. */
interface Scoreboard {
  sets: (SetScore & { winner: Side | null })[];
  setsWon: SetsWon;
}

/** "Tische": every table with the match being played and its result, beside the Second and Third calls. */
@Component({
  standalone: false,
  selector: 'app-table-overview',
  templateUrl: './table-overview.component.html',
  styleUrls: ['./table-overview.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableOverviewComponent {
  entries: TableEntry[] = [];
  calls: RepeatCall[] = [];
  private scoreboards = new Map<number, Scoreboard>();

  @Input({ required: true })
  set tables(tables: ResultTable[]) {
    this.entries = tableEntries(tables);
    this.calls = repeatCalls(tables);
    this.scoreboards = new Map(
      this.entries.flatMap((entry) => (entry.match ? [[entry.match.id, scoreboard(entry.match)] as const] : []))
    );
  }

  scoreboard(match: Match): Scoreboard {
    return this.scoreboards.get(match.id) ?? scoreboard(match);
  }

  /** The stage of the match: its group, or its knockout round. */
  stage(match: Match): string {
    return match.playGroup?.name ?? match.matchType?.name ?? '';
  }

  trackByNumber(index: number, entry: TableEntry): number {
    return entry.number ?? -index;
  }
}

function scoreboard(match: Match): Scoreboard {
  return {
    sets: match.sets.map((set) => ({ ...set, winner: setWinner(set) })),
    setsWon: setsWon(match.sets),
  };
}
