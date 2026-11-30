import { Component, EventEmitter, Input, Output, ChangeDetectionStrategy } from '@angular/core';
import { TableStatus } from '../../shared/table-status/table-status';
import { MatchToTable } from './tt-table/tt-table-content/matchtotable.model';
import { ShortNameMap, TypeColorMap } from '../../settings/settings.model';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { TtTableComponent } from './tt-table/tt-table.component';

@Component({
  selector: 'toma-table-list',
  templateUrl: './table-list.component.html',
  styleUrls: ['./table-list.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatProgressSpinner, TtTableComponent],
})
export class TableListComponent {
  @Input()
  tables: TableStatus[] = [];

  @Input()
  tablesLoading: boolean = false;

  @Input()
  typeColors: TypeColorMap = {};

  @Input()
  shortNames: ShortNameMap = {};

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
}
