import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { setWinner } from '../../shared/result-entry/result-entry';
import { TableMatch, TablePlayer, TableStatus } from '../../shared/table-status/table-status';
import { repeatCalls, RepeatCall, shownTables } from './table-overview';

/** "Tische": every table with the match being played and its result, beside the Second and Third calls. */
@Component({
  standalone: false,
  selector: 'app-table-overview',
  templateUrl: './table-overview.component.html',
  styleUrls: ['./table-overview.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableOverviewComponent {
  shown: TableStatus[] = [];
  calls: RepeatCall[] = [];

  @Input({ required: true })
  set tables(tables: TableStatus[]) {
    this.shown = shownTables(tables);
    this.calls = repeatCalls(tables);
  }

  /** The discipline and the stage of the match: its group, or its knockout round. */
  title(match: TableMatch): string {
    const stage = match.group ? `Gruppe ${match.group.name}` : (match.stage ?? '');
    return [match.discipline?.name, stage].filter((part) => !!part).join(' · ');
  }

  /** A player with the club for Singles, a Double by the last names. */
  sideName(players: TablePlayer[]): string {
    if (players.length === 0) {
      return '[Frei]';
    }
    if (players.length > 1) {
      return players.map((player) => player.lastName).join(' / ');
    }
    const [player] = players;
    const name = `${player.firstName} ${player.lastName}`;
    return player.club ? `${name} (${player.club})` : name;
  }

  /** Whether Side [side] won Set [index] of [match]. */
  wonSet(match: TableMatch, index: number, side: 1 | 2): boolean {
    return setWinner(match.sets[index]) === side;
  }

  trackById(_index: number, table: TableStatus): number {
    return table.id;
  }
}
