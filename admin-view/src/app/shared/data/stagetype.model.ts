/** The knockout stage of a match (Finale, Halbfinale, ...). */
export interface StageType {
  id: number;
  /** Empty when mktt stores none. */
  name: string;
}
