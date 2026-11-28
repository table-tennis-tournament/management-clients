/** The knockout stage of a match (Finale, Halbfinale, ...). */
export interface MatchType {
  id: number;
  /** Empty when mktt stores none. */
  name: string;
}
