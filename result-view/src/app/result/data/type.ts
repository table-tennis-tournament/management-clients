/** A discipline. */
export interface Type {
  id: number;
  /** Empty when mktt stores none. */
  name: string;
  /** mktt's kind: 2 is doubles. */
  kind: number;
  active: boolean;
}
