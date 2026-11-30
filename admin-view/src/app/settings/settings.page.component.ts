import { Component, OnInit, inject, ChangeDetectionStrategy } from '@angular/core';
import { Store } from '@ngrx/store';
import {
  LoadPrinters,
  LoadSettings,
  LoadShortNames,
  LoadTypeColors,
  SaveShortName,
  SaveAssignAutomatically,
  SavePrintOnAssign,
  SaveTypeColor,
  SetBulkTypeColors,
  SetPrinter,
} from './redux/settings.actions';
import { getPrintersState, getSettingsState, getShortNamesState, getTypeColorsMapState } from '../app-state.reducer';
import { Observable } from 'rxjs';
import { Settings, ShortNameMap, TypeColor, TypeColorMap } from './settings.model';
import { getDisciplineState } from '../discipline/redux';
import { Discipline } from '../discipline/discipline.model';
import { LoadDiscipline } from '../discipline/redux/discipline.actions';
import { MatCard, MatCardContent } from '@angular/material/card';
import { SettingsListComponent } from './settings-list/settings-list.component';
import { AsyncPipe } from '@angular/common';

@Component({
  selector: 'toma-settings',
  templateUrl: './settings.page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatCard, MatCardContent, SettingsListComponent, AsyncPipe],
})
export class SettingsPageComponent implements OnInit {
  private store = inject<Store<any>>(Store);

  settings: Observable<Settings[]> = this.store.select(getSettingsState);
  printers: Observable<string[]> = this.store.select(getPrintersState);
  typeColors$: Observable<TypeColorMap> = this.store.select(getTypeColorsMapState);
  shortNames$: Observable<ShortNameMap> = this.store.select(getShortNamesState);
  types$: Observable<Discipline[]> = this.store.select(getDisciplineState);

  ngOnInit() {
    this.store.dispatch(new LoadSettings());
    this.store.dispatch(new LoadPrinters());
    this.store.dispatch(new LoadTypeColors());
    this.store.dispatch(new LoadShortNames());
    this.store.dispatch(new LoadDiscipline(null));
  }

  assignAutomatically(assignAutomatically: boolean) {
    this.store.dispatch(new SaveAssignAutomatically(assignAutomatically));
  }

  printOnAssign(printOnAssign: boolean) {
    this.store.dispatch(new SavePrintOnAssign(printOnAssign));
  }

  savePrinter(printerName: string) {
    this.store.dispatch(new SetPrinter(printerName));
  }

  onSaveTypeColor(payload: { typeId: number; colorData: TypeColor }) {
    this.store.dispatch(new SaveTypeColor(payload));
  }

  onSetBulkTypeColors(typeColors: TypeColorMap) {
    this.store.dispatch(new SetBulkTypeColors(typeColors));
  }

  onSaveShortName(payload: { typeId: number; shortName: string }) {
    this.store.dispatch(new SaveShortName(payload));
  }
}
