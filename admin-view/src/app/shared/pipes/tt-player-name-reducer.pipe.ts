import { Pipe, PipeTransform } from '@angular/core';

import { Player, SidePlayer } from '../data/player.model';

@Pipe({ name: 'ttPlayerNameReducer' })
export class TtPlayerNameReducerPipe implements PipeTransform {
  /** Names the players of a side, a match side's with their club. */
  transform(players: (Player | SidePlayer)[] | null | undefined): string {
    if (!players || players.length === 0) {
      return '';
    }
    if (players.length === 1) {
      return this.getSinglePlayerString(players[0]);
    }
    if (players.length === 2) {
      return this.getSinglePlayerStringShort(players[0]) + '/' + this.getSinglePlayerStringShort(players[1]);
    }
    return '';
  }

  getSinglePlayerString(player: Player | SidePlayer) {
    const name = `${player.firstName} ${player.lastName}`.trim();
    const club = 'club' in player ? player.club?.name : undefined;
    return club ? `${name} (${club})` : name;
  }

  getSinglePlayerStringShort(player: Player) {
    return `${player.firstName.substring(0, 2)}. ${player.lastName}`;
  }
}
