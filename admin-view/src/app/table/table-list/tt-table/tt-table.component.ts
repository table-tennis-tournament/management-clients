import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { matchesAt, TableStatus } from '../../../shared/table-status/table-status';
import { MatchToTable } from './tt-table-content/matchtotable.model';
import { ShortNameMap, TypeColorMap } from '../../../settings/settings.model';
import { MatCard, MatCardContent, MatCardActions } from '@angular/material/card';
import { TypeColorDirective } from '../../../shared/directives/type-color.directive';
import { TtTableContentComponent } from './tt-table-content/tt-table-content.component';
import { MatButton } from '@angular/material/button';
import {
  MatExpansionPanel,
  MatExpansionPanelHeader,
  MatExpansionPanelTitle,
  MatExpansionPanelDescription,
} from '@angular/material/expansion';

@Component({
  selector: 'toma-tt-table',
  templateUrl: './tt-table.component.html',
  styleUrls: ['./tt-table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatCard,
    TypeColorDirective,
    MatCardContent,
    TtTableContentComponent,
    MatCardActions,
    MatButton,
    MatExpansionPanel,
    MatExpansionPanelHeader,
    MatExpansionPanelTitle,
    MatExpansionPanelDescription,
  ],
})
export class TtTableComponent {
  @Input({ required: true })
  table!: TableStatus;

  @Input()
  typeColors: TypeColorMap = {};

  @Input()
  shortNames: ShortNameMap = {};

  @Output()
  resultForMatch = new EventEmitter<any>();

  @Output()
  tableAssigned = new EventEmitter<any>();

  @Output()
  selectMatch = new EventEmitter<any>();

  @Output()
  selectTable = new EventEmitter<any>();

  @Output()
  lockTable = new EventEmitter<number>();

  @Output()
  unLockTable = new EventEmitter<number>();

  @Output()
  freeTable = new EventEmitter<TableStatus>();

  @Output()
  takeBackTable = new EventEmitter<TableStatus>();

  @Output()
  printTable = new EventEmitter<TableStatus>();

  @Output()
  assignSecondTable = new EventEmitter<TableStatus>();

  @Output()
  resultForTable = new EventEmitter<TableStatus>();

  @Output()
  assignMatchToTable = new EventEmitter<MatchToTable>();

  @Output()
  removeFromTable = new EventEmitter<TableStatus>();

  @Output()
  refreshTables = new EventEmitter<any>();

  /** Locks the table; the backend addresses it by its number, so a table without one cannot be locked. */
  lock() {
    if (this.table.number !== null) {
      this.lockTable.emit(this.table.number);
    }
  }

  /** Unlocks the table, see [lock]. */
  unlock() {
    if (this.table.number !== null) {
      this.unLockTable.emit(this.table.number);
    }
  }

  public isGameAvailable() {
    return matchesAt(this.table).length > 0;
  }

  /** Exactly one match is at the table, so its result can be entered and it can be printed. */
  public hasSingleMatch() {
    return matchesAt(this.table).length === 1;
  }

  /** "Entfernen" only takes a match off this table when it also waits at another one. */
  public hasMatchOnTwoTables() {
    return this.table.waiting.some((match) => match.otherTableNumber != null);
  }

  /** The discipline the card is coloured in: of the match being played, else of the first waiting one. */
  public disciplineId(): number | undefined {
    return (this.table.playing ?? this.table.waiting[0])?.discipline?.id;
  }
}
