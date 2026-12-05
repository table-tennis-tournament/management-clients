import { touchesAny, UpdateClientConfig } from '@ttt/shared/update-events/update-events';

/** The pieces of state result-view can reload. */
export type ResultReloadTarget = 'types' | 'matches' | 'tables';

/** What result-view currently displays: one discipline, or the tables ("Tische"). */
export interface DisplayedView {
  typeId: number | null;
  showsTables: boolean;
}

/**
 * result-view shows the results of one discipline, or the tables with the matches being played and the
 * Second and Third calls. A discipline reloads only on events that change a result and name it; assignments,
 * starts and calls change no result. The tables reload on every event that changes what is played at a table
 * or who is called, but only while they are shown. The discipline list changes with no event, so it is only
 * reloaded on a resynchronization.
 */
export function resultUpdates(
  displayed: () => DisplayedView
): UpdateClientConfig<ResultReloadTarget, 'matches' | 'tables'> {
  return {
    topics: ['matches', 'tables'],
    reloads: {
      MATCH_RESULT_UPDATED: ['matches', 'tables'],
      MATCH_COMPLETED: ['matches', 'tables'],
      MATCH_FREED: ['matches', 'tables'],
      MATCH_TAKEN_BACK: ['matches', 'tables'],
      MATCH_DELETED: ['matches', 'tables'],
      // a knockout winner moved on: the bracket shows the next match's Sides
      MATCH_SIDES_SET: ['matches', 'tables'],
      // reassigning a match clears its calls
      MATCH_ASSIGNED: ['tables'],
      MATCH_STARTED: ['tables'],
      MATCH_START_UNDONE: ['tables'],
      MATCH_CALLED: ['tables'],
      // a requested call is shown once the caller has announced it (MATCH_CALLED)
      MATCH_CALL_REQUESTED: [],
      TABLE_LOCKED: ['tables'],
      TABLE_UNLOCKED: ['tables'],
    },
    // reloading the types also reloads the matches of the displayed discipline
    resync: ['types', 'tables'],
    isRelevant: (target, scope) => {
      const view = displayed();
      if (target === 'tables') {
        return view.showsTables;
      }
      return !view.showsTables && (view.typeId == null || touchesAny(scope.typeIds, [view.typeId]));
    },
  };
}
