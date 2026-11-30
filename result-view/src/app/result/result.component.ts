import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { DisciplineGroup } from './data/discipline.group';
import { DisciplineStage } from './data/discipline.stage';
import { Match } from './data/match';
import { TableStatus } from '../shared/table-status/table-status';
import { Type } from './data/type';
import * as ResultActions from './redux/result.actions';
import {
  AppState,
  getGroups,
  getMatches,
  getSelectedTypeId,
  getShowsTables,
  getStages,
  getTables,
  getTypes,
} from './redux/result.reducer';

@Component({
  standalone: false,
  selector: 'app-result',
  templateUrl: './result.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./result.component.scss'],
})
export class ResultComponent implements OnInit {
  private lineStageClass: string[] = ['first-stage-result', 'second-stage-result', 'third-stage-result'];
  private changeTime = 15000;
  private currentIndex = 0;
  public isFixed = false;

  types$: Observable<Type[]>;
  matches$: Observable<Match[]>;
  stages$: Observable<DisciplineStage[]>;
  groups$: Observable<DisciplineGroup[]>;
  selectedTypeId$: Observable<number | null>;
  showsTables$: Observable<boolean>;
  tables$: Observable<TableStatus[]>;

  constructor(private store: Store<AppState>) {
    this.types$ = store.pipe(select(getTypes));
    this.selectedTypeId$ = store.pipe(select(getSelectedTypeId));
    this.matches$ = store.pipe(select(getMatches));
    this.stages$ = store.pipe(select(getStages));
    this.groups$ = store.pipe(select(getGroups));
    this.showsTables$ = store.pipe(select(getShowsTables));
    this.tables$ = store.pipe(select(getTables));
  }

  ngOnInit() {
    // the matches of the first discipline follow from loadTypesSuccess
    this.store.dispatch(ResultActions.loadTypes());
  }

  onTabSelected(selectedTab: Type) {
    this.store.dispatch(ResultActions.selectType({ typeId: selectedTab.id }));
  }

  onTablesSelected() {
    this.store.dispatch(ResultActions.selectTables());
  }

  onSubscribed() {
    console.log('ino it');
  }

  onIsFixedChanged() {
    this.startTimer();
  }

  private startTimer() {}

  trackByTypeId(_index: number, type: Type): number | undefined {
    return type.id;
  }

  /** Keeps the rendered group cards across reloads. */
  trackByGroupName(_index: number, group: DisciplineGroup): string {
    return group.name;
  }

  getColor(currentType: Type, selectedTypeId: number | null, showsTables: boolean | null) {
    return !showsTables && currentType.id === selectedTypeId ? 'warn' : 'accent';
  }
}
