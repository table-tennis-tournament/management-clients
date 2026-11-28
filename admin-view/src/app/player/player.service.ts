import { Injectable, inject } from '@angular/core';
import { RegisteredPlayer } from './data/player.model';
import { HttpClient } from '@angular/common/http';
import { PlayerType } from './data/player.type.model';
import { StatusDto } from '../shared/statusdto.model';

@Injectable({
  providedIn: 'root',
})
export class PlayerService {
  private http = inject(HttpClient);

  getAllPlayers() {
    return this.http.get<RegisteredPlayer[]>('/api/v2/players/all');
  }

  getAllPlayerTypes() {
    return this.http.get<PlayerType[]>('/api/v2/players/allTypePerPlayer');
  }

  setPlayerPaid(playerType: PlayerType) {
    return this.http.post<StatusDto>(`/api/v2/players/${playerType.id}/paid?paid=${playerType.paid}`, null);
  }
}
