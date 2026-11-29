/** Assigns matches to a table, which the backend addresses by its number ([tableNr]). */
export interface MatchToTable {
  matchIds: number[];
  tableId: number;
  tableNr: number;
}
