import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { take } from 'rxjs/operators';
import { SetScore, toRequestBody } from '@ttt/shared/result-entry/result-entry';
import { loadTables } from '../redux/table-list.actions';
import { getTableManagerId } from '../redux/table-list.reducer';

/** The interim result of a started match. */
export interface MatchResult {
  matchId: number;
  sets: SetScore[];
}

/** A match to start at a table. */
export interface MatchStart {
  tableId: number;
  matchId: number;
}

/** The players of a match who have not appeared and are called again. */
export interface CallRequest {
  matchId: number;
  playerIds: number[];
}

/**
 * The commands of a table manager. Each posts one request; when the backend rejects it the table manager reads why,
 * otherwise the own tables are loaded again, so the one who gave the command does not wait for its update event.
 */
@Injectable({ providedIn: 'root' })
export class MatchCommands {
  private http = inject(HttpClient);
  private snackBar = inject(MatSnackBar);
  private store = inject(Store);

  updateResult({ matchId, sets }: MatchResult): void {
    this.run(
      this.http.post(`/api/v2/match/updateResult/${matchId}`, toRequestBody(sets)),
      'Ergebnis konnte nicht eingetragen werden.'
    );
  }

  finish({ matchId, sets }: MatchResult): void {
    this.run(this.http.post(`/api/v2/match/setResult/${matchId}`, toRequestBody(sets)), 'Ergebnis nicht vollständig.');
  }

  start({ tableId, matchId }: MatchStart): void {
    this.run(this.http.post(`/api/v2/match/start/${matchId}/${tableId}`, null), 'Spiel konnte nicht gestartet werden');
  }

  /** Requests the next call of the players who have not appeared; the caller announces it. */
  requestCall({ matchId, playerIds }: CallRequest): void {
    this.run(this.http.post(`/api/v2/playercall/${matchId}`, playerIds), 'Spieler konnte nicht ausgerufen werden');
  }

  /** "Zurück": the started match waits at its table again. */
  undoStart(matchId: number): void {
    this.run(this.http.post(`/api/v2/match/undoStart/${matchId}`, null), 'Start konnte nicht zurückgenommen werden.');
  }

  private run(request: Observable<unknown>, errorMessage: string): void {
    request.subscribe({
      next: () => this.reloadTables(),
      error: () => this.snackBar.open(errorMessage),
    });
  }

  private reloadTables(): void {
    this.store
      .select(getTableManagerId)
      .pipe(take(1))
      .subscribe((tableManagerId) => {
        if (tableManagerId != null) this.store.dispatch(loadTables({ tableManagerId }));
      });
  }
}
