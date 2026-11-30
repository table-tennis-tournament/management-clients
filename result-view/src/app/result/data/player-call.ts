/** How often player [playerId] of a match has been called (1-3); [requested] while the next call waits. */
export interface PlayerCall {
  playerId: number;
  callNumber: number;
  requested: boolean;
}
