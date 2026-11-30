import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import {
  getMatchesLoading,
  getMatchesState,
  getMatchListState,
  getSelectedDiscipline,
  getShortNamesState,
  getTypeColorsMapState,
} from '../app-state.reducer';
import { ShortNameMap, TypeColorMap } from '../settings/settings.model';
import { Match } from '../shared/data/match.model';
import { combineLatest, map, Observable } from 'rxjs';
import { MatchList } from './matchlist.model';
import { MatchListItem } from './matchlistitem.model';
import { Discipline } from '../discipline/discipline.model';
import { LoadDiscipline } from '../discipline/redux/discipline.actions';
import { LoadMatches, ReloadMatches } from '../assign/redux/match.actions';
import {
  AssignToMatchList,
  DeleteMatchListItem,
  LoadMatchList,
  MoveMatchListItem,
  SelectDiscipline,
} from './redux/matchlist.actions';
import { ResultModalComponent } from '../table/table-list/result-modal/result-modal.component';
import { resultEntryOf } from '../table/table-list/result-modal/ttmatch-result.model';
import { ResultForMatch } from '../table/redux/table.actions';
import { getDisciplineState } from '../discipline/redux';
import { MatDialog } from '@angular/material/dialog';
import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { DisciplineViewComponent } from './discipline-view/discipline-view.component';
import { MatchlistViewComponent } from './matchlist-view/matchlist-view.component';
import { MatFabButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { AsyncPipe } from '@angular/common';

@Component({
  selector: 'toma-supervisor.page',
  templateUrl: './supervisor.page.component.html',
  styleUrls: ['./supervisor.page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkDropListGroup, DisciplineViewComponent, MatchlistViewComponent, MatFabButton, MatIcon, AsyncPipe],
})
export class SupervisorPageComponent {
  private store = inject<Store<any>>(Store);
  dialog = inject(MatDialog);

  matches: Observable<Match[]> = this.store.select(getMatchesState);
  matchesLoading: Observable<boolean> = this.store.select(getMatchesLoading);
  matchList: Observable<MatchList[]> = this.store.select(getMatchListState);
  disciplines: Observable<Discipline[]> = this.store.select(getDisciplineState);
  typeColors: Observable<TypeColorMap> = this.store.select(getTypeColorsMapState);
  shortNames: Observable<ShortNameMap> = this.store.select(getShortNamesState);
  selectedDiscipline: Observable<number> = this.store.select(getSelectedDiscipline);
  /** The page takes the colors of the selected discipline. */
  currentColor = toSignal(
    combineLatest([this.typeColors, this.selectedDiscipline]).pipe(
      map(([colors, discipline]) => disciplineStyle(colors, discipline))
    ),
    { initialValue: '' }
  );

  onSupervisorRefresh() {
    this.store.dispatch(new LoadDiscipline(null));
    this.store.dispatch(new LoadMatches(null));
    this.store.dispatch(new LoadMatchList(null));
  }

  onSyncMatches() {
    this.store.dispatch(new ReloadMatches());
  }

  onMatchListItemDelete(event: MatchList) {
    if (event.matchListItem) {
      this.store.dispatch(new DeleteMatchListItem(event.matchListItem.id));
    }
  }

  onAssignMatchListItem(event: MatchListItem) {
    this.store.dispatch(new AssignToMatchList(event));
  }

  onMatchListItemMove(event: MatchListItem) {
    this.store.dispatch(new MoveMatchListItem(event));
  }

  onResultForMatch(match: Match) {
    const dialogRef = this.dialog.open(ResultModalComponent, {
      width: '250px',
      data: { match: resultEntryOf(match) },
    });

    dialogRef.afterClosed().subscribe((matchResult) => {
      if (matchResult) {
        this.store.dispatch(new ResultForMatch(matchResult));
      }
    });
    return;
  }

  onSelectedDisciplineChanged(selectedDisciplineId: number) {
    this.store.dispatch(new SelectDiscipline(selectedDisciplineId));
  }
}

/** The style of the colors of [discipline]; empty for a discipline without colors. */
export function disciplineStyle(colors: TypeColorMap | null, discipline: number): string {
  const color = colors?.[discipline];
  return color ? `background-color: ${color.bgColor}; color: ${color.textColor};` : '';
}
