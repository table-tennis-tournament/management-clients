import { touchesAny, UpdateClientConfig } from '@ttt/shared/update-events/update-events';
import { Table } from './tt-table/table.model';

/** The tablemanager reloads one thing: the tables of the displayed table manager. */
export type TablemanagerReloadTarget = 'tables';

/**
 * The tablemanager's update events: it renders the `tables` and `matches` Topics, and an event
 * only matters when its scope names one of the [displayedTables]. Before the tables are loaded
 * (or when they carry no usable id) every event is relevant, because reloading is safe.
 */
export function tablemanagerUpdates(
  displayedTables: () => Table[]
): UpdateClientConfig<TablemanagerReloadTarget, 'tables' | 'matches'> {
  return {
    topics: ['tables', 'matches'],
    // every change of a match concerns the table it is on
    reloads: {
      MATCH_ASSIGNED: ['tables'],
      MATCH_STARTED: ['tables'],
      MATCH_START_UNDONE: ['tables'],
      MATCH_RESULT_UPDATED: ['tables'],
      MATCH_COMPLETED: ['tables'],
      MATCH_FREED: ['tables'],
      MATCH_TAKEN_BACK: ['tables'],
      MATCH_CALLED: ['tables'],
      MATCH_CALL_REQUESTED: ['tables'],
      MATCH_DELETED: ['tables'],
      MATCH_SIDES_SET: ['tables'],
      // table locks are not rendered by the tablemanager
      TABLE_LOCKED: [],
      TABLE_UNLOCKED: [],
    },
    resync: ['tables'],
    isRelevant: (_target, scope) => {
      const displayedIds = displayedTables().map((table) => table.id);
      return displayedIds.length === 0 || touchesAny(scope.tableIds, displayedIds);
    },
  };
}
