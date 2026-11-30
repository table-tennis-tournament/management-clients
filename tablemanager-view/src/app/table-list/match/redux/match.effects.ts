import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { of } from 'rxjs';
import { catchError, filter, map, switchMap, tap, withLatestFrom } from 'rxjs/operators';
import { MatchService } from '../match.service';
import * as MatchActions from './match.actions';
import { loadTables } from '../../redux/table-list.actions';
import { getTableManagerId } from '../../redux/table-list.reducer';

@Injectable()
export class MatchEffects {
  private actions$ = inject(Actions);
  private snackBar = inject(MatSnackBar);
  private matchService = inject(MatchService);
  private store = inject<Store<any>>(Store);

  updateMatchResult$ = createEffect(() =>
    this.actions$.pipe(
      ofType(MatchActions.updateMatchResult),
      switchMap(({ matchId, result }) =>
        this.matchService.updateMatchResult(matchId, result).pipe(
          map(() => MatchActions.updateMatchResultSuccess()),
          catchError(() => of(MatchActions.updateMatchResultError()))
        )
      )
    )
  );

  updateMatchResultError$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(MatchActions.updateMatchResultError),
        tap(() => {
          this.snackBar.open('Ergebnis konnte nicht eingetragen werden.');
        })
      ),
    { dispatch: false }
  );

  finishMatch = createEffect(() =>
    this.actions$.pipe(
      ofType(MatchActions.finishMatch),
      switchMap(({ matchId, result }) =>
        this.matchService.finishMatch(matchId, result).pipe(
          map(() => MatchActions.finishMatchSuccess()),
          catchError(() => of(MatchActions.finishMatchError()))
        )
      )
    )
  );

  finishMatchError$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(MatchActions.finishMatchError),
        tap(() => {
          this.snackBar.open('Ergebnis nicht vollständig.');
        })
      ),
    { dispatch: false }
  );

  startMatch = createEffect(() =>
    this.actions$.pipe(
      ofType(MatchActions.startMatchOnTable),
      switchMap(({ tableId, matchId }) =>
        this.matchService.startMatch(tableId, matchId).pipe(
          map(() => MatchActions.startMatchOnTableSuccess()),
          catchError(() => of(MatchActions.startMatchOnTableError()))
        )
      )
    )
  );

  startMatchError$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(MatchActions.startMatchOnTableError),
        tap(() => {
          this.snackBar.open('Spiel konnte nicht gestartet werden');
        })
      ),
    { dispatch: false }
  );

  callPlayerForMatch = createEffect(() =>
    this.actions$.pipe(
      ofType(MatchActions.callPlayerForMatch),
      switchMap(({ matchId, playerIds }) =>
        this.matchService.callPlayersForMatch(matchId, playerIds).pipe(
          map(() => MatchActions.callPlayerForMatchSuccess()),
          catchError(() => of(MatchActions.callPlayerForMatchError()))
        )
      )
    )
  );

  callPlayerForMatchError$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(MatchActions.callPlayerForMatchError),
        tap(() => {
          this.snackBar.open('Spieler konnte nicht ausgerufen werden');
        })
      ),
    { dispatch: false }
  );

  undoStart$ = createEffect(() =>
    this.actions$.pipe(
      ofType(MatchActions.undoStart),
      switchMap(({ matchId }) =>
        this.matchService.undoStart(matchId).pipe(
          map(() => MatchActions.undoStartSuccess()),
          catchError(() => of(MatchActions.undoStartError()))
        )
      )
    )
  );

  undoStartError$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(MatchActions.undoStartError),
        tap(() => {
          this.snackBar.open('Start konnte nicht zurückgenommen werden.');
        })
      ),
    { dispatch: false }
  );

  // the initiating table manager must not depend on the websocket event to see the match waiting again
  reloadTablesAfterUndoStart$ = createEffect(() =>
    this.actions$.pipe(
      ofType(MatchActions.undoStartSuccess),
      withLatestFrom(this.store.select(getTableManagerId)),
      filter(([, tableManagerId]) => tableManagerId != null),
      map(([, tableManagerId]) => loadTables({ tableManagerId: tableManagerId as number }))
    )
  );
}
