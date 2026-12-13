import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { select, Store } from '@ngrx/store';
import { Observable, Subscription } from 'rxjs';
import { Match } from './match/match.model';
import { CallRequest, MatchCommands, MatchResult, MatchStart } from './match/match-commands';
import * as TableActions from './redux/table-list.actions';
import { AppState, getTables } from './redux/table-list.reducer';
import { Table } from './tt-table/table.model';
import { TtTableComponent } from './tt-table/tt-table.component';
import { AsyncPipe } from '@angular/common';

@Component({
  selector: 'app-table-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './table-list.component.html',
  styleUrls: ['./table-list.component.scss'],
  imports: [TtTableComponent, AsyncPipe],
})
export class TableListComponent implements OnInit {
  private store = inject<Store<AppState>>(Store);
  private route = inject(ActivatedRoute);
  private commands = inject(MatchCommands);

  tables$: Observable<Table[]>;
  subscription?: Subscription;

  constructor() {
    const store = this.store;

    this.tables$ = store.pipe(select(getTables));
  }

  ngOnInit() {
    this.subscription = this.route.data.subscribe((v) =>
      this.store.dispatch(TableActions.loadTables({ tableManagerId: v['tableManagerId'] }))
    );
  }

  onUpdateMatchResult(result: MatchResult) {
    this.commands.updateResult(result);
  }

  onFinishMatch(match: Match | null) {
    if (!match) {
      return;
    }
    this.commands.finish({ matchId: match.id, sets: match.sets });
  }

  onMatchOnTableStarted(start: MatchStart) {
    this.commands.start(start);
  }

  onCallPlayersForMatch(request: CallRequest) {
    this.commands.requestCall(request);
  }

  onUndoStart({ matchId }: { matchId: number }) {
    this.commands.undoStart(matchId);
  }
}
