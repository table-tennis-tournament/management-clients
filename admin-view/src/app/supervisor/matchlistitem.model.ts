export interface MatchListItem {
  id?: string;
  matchIds?: number[];
  position?: number;
  /** The group whose matches the entry holds; `null` for single matches. */
  group?: number | null;
}
