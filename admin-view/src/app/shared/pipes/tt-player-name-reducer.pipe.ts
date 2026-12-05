import { Pipe, PipeTransform } from '@angular/core';

import { Player, SidePlayer } from '../data/player.model';
import { TablePlayer } from '@ttt/shared/table-status/table-status';

/** A player as a match side or a Table status names them. */
type NamedPlayer = Player | SidePlayer | TablePlayer;

@Pipe({ name: 'ttPlayerNameReducer' })
export class TtPlayerNameReducerPipe implements PipeTransform {
  /** Names the players of a side, a match side's with their club. */
  transform(players: NamedPlayer[] | null | undefined): string {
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

  getSinglePlayerString(player: NamedPlayer) {
    const name = `${player.firstName} ${player.lastName}`.trim();
    const club = 'club' in player ? (typeof player.club === 'string' ? player.club : player.club?.name) : undefined;
    return club ? `${name} (${club})` : name;
  }

  getSinglePlayerStringShort(player: NamedPlayer) {
    return `${player.firstName.substring(0, 2)}. ${player.lastName}`;
  }
}
