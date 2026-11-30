import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SetScore, toRequestBody } from '../../shared/result-entry/result-entry';

@Injectable({ providedIn: 'root' })
export class MatchService {
  private http = inject(HttpClient);

  updateMatchResult(matchId: number, sets: SetScore[]): Observable<any> {
    return this.http.post<any>(`/api/v2/match/updateResult/${matchId}`, toRequestBody(sets));
  }

  finishMatch(matchId: number, sets: SetScore[]) {
    return this.http.post<any>(`/api/v2/match/setResult/${matchId}`, toRequestBody(sets));
  }

  startMatch(tableId: number, matchId: number): Observable<any> {
    return this.http.post<any>(`/api/v2/match/start/${matchId}/${tableId}`, null);
  }

  /** Requests the next call of the players [playerIds] of the match, who have not appeared. */
  callPlayersForMatch(matchId: number, playerIds: number[]) {
    return this.http.post<any>(`/api/v2/playercall/${matchId}`, playerIds);
  }

  undoStart(matchId: number) {
    return this.http.post<any>(`/api/v2/match/undoStart/${matchId}`, null);
  }
}
