import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { TableDto } from '../../tabledto.model';
import { MatchToTable } from './tt-table-content/matchtotable.model';
import { ShortNameMap, TypeColorMap } from '../../../settings/settings.model';
import { canUseSecondTable, matchesOnTwoTables } from '../../table-actions';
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
  changeDetection: ChangeDetectionStrategy.Eager,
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
  table!: TableDto;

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
  freeTable = new EventEmitter<TableDto>();

  @Output()
  takeBackTable = new EventEmitter<TableDto>();

  @Output()
  printTable = new EventEmitter<TableDto>();

  @Output()
  assignSecondTable = new EventEmitter<TableDto>();

  @Output()
  resultForTable = new EventEmitter<TableDto>();

  @Output()
  assignMatchToTable = new EventEmitter<MatchToTable>();

  @Output()
  removeFromTable = new EventEmitter<TableDto>();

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
    return this.table !== null && this.table.matches !== null && this.table.matches.length > 0;
  }

  /** "Entfernen" only takes a match off this table when it also waits at another one. */
  public hasMatchOnTwoTables() {
    return matchesOnTwoTables(this.table).length > 0;
  }

  public canUseSecondTable() {
    return canUseSecondTable(this.table);
  }
}
