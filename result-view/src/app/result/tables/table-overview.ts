import { isAtTable, isBeingPlayed } from '../../shared/match-state/match-state';
import { Match } from '../data/match';
import { Player } from '../data/player';
import { ResultTable } from '../data/table';

/** A table on the overview: the match being played at it, or `null` while it is free. */
export interface TableEntry {
  number: number | null;
  match: Match | null;
}

/** A player whose Second or Third call has been announced and who has not appeared at [tableNumber] yet. */
export interface RepeatCall {
  player: Player;
  tableNumber: number | null;
  /** 2 (Second call) or 3 (Third call). */
  callNumber: number;
}

/** The tables to show, by number: locked tables are left out. */
export function tableEntries(tables: ResultTable[]): TableEntry[] {
  return tables
    .filter((table) => !table.isLocked)
    .sort((a, b) => (a.number ?? Number.MAX_SAFE_INTEGER) - (b.number ?? Number.MAX_SAFE_INTEGER))
    .map((table) => ({ number: table.number, match: table.matches.find(isBeingPlayed) ?? null }));
}

/**
 * The announced Second and Third calls whose players have not appeared: the players of matches waiting at a
 * table with a call above the first. Once the match is started, its players have arrived. The Third calls
 * come first, then by table.
 */
export function repeatCalls(tables: ResultTable[]): RepeatCall[] {
  // a match waiting at two tables is listed under both
  const waiting = new Map<number, Match>();
  tables
    .flatMap((table) => table.matches)
    .filter(isAtTable)
    .forEach((match) => waiting.set(match.id, match));
  return [...waiting.values()]
    .flatMap((match) =>
      [...match.team1, ...match.team2].flatMap((player) => {
        const callNumber = match.playerCalls.find((call) => call.playerId === player.id)?.callNumber ?? 0;
        return callNumber >= 2 ? [{ player, tableNumber: match.tableNumber, callNumber }] : [];
      })
    )
    .sort(
      (a, b) =>
        b.callNumber - a.callNumber ||
        (a.tableNumber ?? Number.MAX_SAFE_INTEGER) - (b.tableNumber ?? Number.MAX_SAFE_INTEGER)
    );
}
