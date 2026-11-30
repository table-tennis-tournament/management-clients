import { TablePlayer, TableStatus } from '../../shared/table-status/table-status';

/** A player whose Second or Third call has been announced and who has not appeared at the table yet. */
export interface RepeatCall {
  player: TablePlayer;
  /** The table the match waits at, and its other table for a match waiting at two. */
  tableNumbers: number[];
  /** 2 (Second call) or 3 (Third call). */
  callNumber: number;
}

/** The tables to show: locked tables are left out. */
export function shownTables(tables: TableStatus[]): TableStatus[] {
  return tables.filter((table) => !table.isLocked);
}

/**
 * The announced Second and Third calls whose players have not appeared: the players of the waiting matches with a
 * call above the first. Once a match is started, its players have arrived. The Third calls come first, then by
 * table. A match waiting at two tables is listed once, with both.
 */
export function repeatCalls(tables: TableStatus[]): RepeatCall[] {
  const listed = new Set<number>();
  return tables
    .flatMap((table) =>
      table.waiting.flatMap((match) => {
        if (listed.has(match.id)) {
          return [];
        }
        listed.add(match.id);
        return match.sides
          .flatMap((side) => side.players)
          .filter((player) => player.callNumber >= 2)
          .map((player) => ({
            player,
            tableNumbers: [table.number, match.otherTableNumber].filter((nr): nr is number => nr != null),
            callNumber: player.callNumber,
          }));
      })
    )
    .sort(
      (a, b) =>
        b.callNumber - a.callNumber ||
        (a.tableNumbers[0] ?? Number.MAX_SAFE_INTEGER) - (b.tableNumbers[0] ?? Number.MAX_SAFE_INTEGER)
    );
}
