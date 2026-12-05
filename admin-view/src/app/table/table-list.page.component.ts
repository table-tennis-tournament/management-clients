import { Component, Input, inject, ChangeDetectionStrategy } from '@angular/core';
import { Store } from '@ngrx/store';

import { Observable } from 'rxjs';

import { getShortNamesState, getTablesLoading, getTableState, getTypeColorsMapState } from '../app-state.reducer';

import { ShortNameMap, TypeColorMap } from '../settings/settings.model';

import {
  AssignMatchToTable,
  AssignToSecondTable,
  FreeTable,
  LoadTables,
  LockTable,
  PrintTable,
  RemoveMatchFromTable,
  ResultForMatch,
  TakeBackTable,
  UnLockTable,
} from './redux/table.actions';

import { matchesAt, TableMatch, TableStatus } from '@ttt/shared/table-status/table-status';

import { resultEntryOfTableMatch } from './table-list/result-modal/ttmatch-result.model';

import { TableMatchEvent } from './redux/table.match.event';

import { ResultModalComponent } from './table-list/result-modal/result-modal.component';

import { SelectMatchModalComponent } from './table-list/select-match-modal/select-match-modal.component';

import { TableService } from './table.service';

import { SelectTableModalComponent } from './table-list/select-table-modal/select-table-modal.component';

import { NotificationService } from '../shared/notification.service';

import { MatchToTable } from './table-list/tt-table/tt-table-content/matchtotable.model';

import { MatDialog } from '@angular/material/dialog';

import { TableListComponent } from './table-list/table-list.component';

import { MatFabButton } from '@angular/material/button';

import { MatIcon } from '@angular/material/icon';

import { AsyncPipe } from '@angular/common';

@Component({
  selector: 'toma-table-list-page',
  templateUrl: './table-list.page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TableListComponent, MatFabButton, MatIcon, AsyncPipe],
})
export class TableListPageComponent {
  private store = inject<Store<any>>(Store);
  private tableService = inject(TableService);
  private notifications = inject(NotificationService);
  dialog = inject(MatDialog);

  /** Offers entering a result kampflos; the Assign view does, the Table view does not. */
  @Input()
  kampflosEntry = false;

  tables: Observable<TableStatus[]> = this.store.select(getTableState);
  tablesLoading: Observable<boolean> = this.store.select(getTablesLoading);
  typeColors: Observable<TypeColorMap> = this.store.select(getTypeColorsMapState);
  shortNames: Observable<ShortNameMap> = this.store.select(getShortNamesState);

  onLockTable(tableNr: number) {
    this.store.dispatch(new LockTable(tableNr));
  }

  onUnLockTable(tableNr: number) {
    this.store.dispatch(new UnLockTable(tableNr));
  }

  onFreeTable(table: TableStatus) {
    this.chooseMatches(matchesAt(table), (matchIds) =>
      this.store.dispatch(new FreeTable(new TableMatchEvent(matchIds, table.id)))
    );
  }

  onTakeBackTable(table: TableStatus) {
    this.chooseMatches(matchesAt(table), (matchIds) =>
      this.store.dispatch(new TakeBackTable(new TableMatchEvent(matchIds, table.id)))
    );
  }

  /** "Entfernen": a match that waits at two tables leaves this one and stays at the other. */
  onRemoveFromTable(table: TableStatus) {
    this.chooseMatches(
      table.waiting.filter((match) => match.otherTableNumber != null),
      (matchIds) => this.store.dispatch(new RemoveMatchFromTable(new TableMatchEvent(matchIds, table.id)))
    );
  }

  onTableRefresh() {
    this.store.dispatch(new LoadTables(null));
  }

  onPrintTable(table: TableStatus) {
    const match = this.singleMatchAt(table);
    if (match) {
      this.store.dispatch(new PrintTable({ matchId: match.id }));
    }
  }

  /** "2.Tisch": the group's matches wait at a second, free table as well. */
  onAssignSecondTable(table: TableStatus) {
    if (!table.secondTableAllowed) {
      this.notifications.error('Nur eine Gruppe mit mindestens vier Spielern kann an zwei Tischen spielen.');
      return;
    }
    const selectedMatchIds = table.waiting.map((match) => match.id);
    this.tableService.getFreeTables().subscribe((tables) => this.onFreeTablesLoaded(selectedMatchIds, tables));
  }

  onFreeTablesLoaded(selectedMatchIds: number[], tables: TableStatus[]) {
    if (!this.freeTablesAvailable(tables)) {
      this.notifications.error('Es sind keine freien Tische verfügbar.');
      return;
    }
    const dialogRef = this.dialog.open(SelectTableModalComponent, {
      width: '250px',
      data: tables,
    });
    dialogRef.afterClosed().subscribe((tableNumber) => {
      if (tableNumber != null) {
        this.store.dispatch(new AssignToSecondTable({ tableNr: tableNumber, matchIds: selectedMatchIds }));
      }
    });
  }

  onResultForTable(table: TableStatus) {
    const match = this.singleMatchAt(table);
    if (match) {
      const dialogRef = this.dialog.open(ResultModalComponent, {
        width: '500px',
        data: { match: resultEntryOfTableMatch(match), kampflosAllowed: this.kampflosEntry },
      });

      dialogRef.afterClosed().subscribe((matchResult) => {
        if (matchResult) {
          this.store.dispatch(new ResultForMatch(matchResult));
        }
      });
      return;
    }
    this.notifications.error('Ergebnis für zwei Tische kann nicht eingegeben werden.');
  }

  private freeTablesAvailable(tables: TableStatus[]) {
    return tables && tables.length > 0;
  }

  /** The one match at [table], or `null` when none or several are there. */
  private singleMatchAt(table: TableStatus): TableMatch | null {
    const matches = matchesAt(table);
    return matches.length === 1 ? matches[0] : null;
  }

  onAssignMatchToTable(event: MatchToTable) {
    this.store.dispatch(new AssignMatchToTable(event));
  }

  /** Runs [onChosen] with the one match, or with the matches chosen in a dialog when there are several. */
  private chooseMatches(matches: TableMatch[], onChosen: (matchIds: number[]) => void) {
    if (matches.length === 1) {
      onChosen([matches[0].id]);
      return;
    }
    const dialogRef = this.dialog.open(SelectMatchModalComponent, {
      width: '400px',
      data: matches,
    });
    dialogRef.afterClosed().subscribe((chosen: TableMatch[] | undefined) => {
      if (chosen?.length) {
        onChosen(chosen.map((match) => match.id));
      }
    });
  }
}
