import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { EnteredResult } from './result.model';
import { toRequestBody } from '../../shared/result-entry/result-entry';
import { toSets } from './games';

@Injectable({ providedIn: 'root' })
export class MatchService {
  private http = inject(HttpClient);

  updateMatchResult(matchId: number, result: EnteredResult): Observable<any> {
    return this.http.post<any>(`/api/v2/match/updateResult/${matchId}`, toRequestBody(toSets(result.games)));
  }

  finishMatch(matchId: number, result: EnteredResult) {
    return this.http.post<any>(`/api/v2/match/setResult/${matchId}`, toRequestBody(toSets(result.games)));
  }

  startMatch(tableId: number, matchId: number): Observable<any> {
    return this.http.post<any>(`/api/v2/match/start/${matchId}/${tableId}`, null);
  }

  /** Announces the next Call of the match; a Call always names all players of the match. */
  /** Requests the next call of the players [playerIds] of the match, who have not appeared. */
  callPlayersForMatch(matchId: number, playerIds: number[]) {
    return this.http.post<any>(`/api/v2/playercall/${matchId}`, playerIds);
  }

  takeBackMatch(matchId: number) {
    return this.http.post<any>(`/api/v2/match/takeBack/${matchId}`, null);
  }
}
