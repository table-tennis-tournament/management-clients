import { TestBed } from '@angular/core/testing';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InMemoryUpdateTransport } from '../shared/update-events/in-memory-transport';
import { DEFAULT_AUDIT_MS } from '../shared/update-events/update-events';
import * as ResultActions from '../result/redux/result.actions';
import { ResultUpdatesService, UPDATE_TRANSPORT } from './result-updates.service';
import { resultUpdates } from './result-updates';
// The envelopes the backend publishes, recorded by its UpdateTopicsIT; they all concern discipline 1.
import matchAssigned from '../../../../management-backend/src/test/resources/expected/events/matches/match-assigned.json';
import matchCallRequested from '../../../../management-backend/src/test/resources/expected/events/matches/match-call-requested.json';
import matchCalled from '../../../../management-backend/src/test/resources/expected/events/matches/match-called.json';
import matchCompleted from '../../../../management-backend/src/test/resources/expected/events/matches/match-completed.json';
import matchDeleted from '../../../../management-backend/src/test/resources/expected/events/matches/match-deleted.json';
import matchFreed from '../../../../management-backend/src/test/resources/expected/events/matches/match-freed.json';
import matchResultUpdated from '../../../../management-backend/src/test/resources/expected/events/matches/match-result-updated.json';
import matchSidesSet from '../../../../management-backend/src/test/resources/expected/events/matches/match-sides-set.json';
import matchStarted from '../../../../management-backend/src/test/resources/expected/events/matches/match-started.json';
import matchStartUndone from '../../../../management-backend/src/test/resources/expected/events/matches/match-start-undone.json';
import matchTakenBack from '../../../../management-backend/src/test/resources/expected/events/matches/match-taken-back.json';
import tableLocked from '../../../../management-backend/src/test/resources/expected/events/tables/table-locked.json';
import tableUnlocked from '../../../../management-backend/src/test/resources/expected/events/tables/table-unlocked.json';

const RESULT_CHANGES = { matchCompleted, matchDeleted, matchFreed, matchResultUpdated, matchSidesSet, matchTakenBack };
const NO_RESULT_CHANGES = { matchAssigned, matchCalled, matchCallRequested, matchStarted, matchStartUndone };
const TABLE_EVENTS = { tableLocked, tableUnlocked };
/** Every event that changes what the tables show: what is played, its result and the announced calls. */
const TABLE_CHANGES = { ...RESULT_CHANGES, matchAssigned, matchCalled, matchStarted, matchStartUndone };

describe('the result updates service', () => {
  let transport: InMemoryUpdateTransport;
  let dispatched: unknown[];
  let service: ResultUpdatesService | undefined;
  /** What the first connect reloaded, before the test goes on. */
  let onFirstConnect: unknown[];

  const start = (selectedTypeId: number | null, showsTables = false) => {
    TestBed.configureTestingModule({
      providers: [
        provideMockStore({ initialState: { disciplines: { types: [], selectedTypeId, showsTables } } }),
        { provide: UPDATE_TRANSPORT, useValue: transport },
      ],
    });
    const store = TestBed.inject(MockStore);
    vi.spyOn(store, 'dispatch').mockImplementation(((action: unknown) => {
      dispatched.push(action);
    }) as MockStore['dispatch']);
    service = TestBed.inject(ResultUpdatesService);
    service.start();
    vi.advanceTimersByTime(DEFAULT_AUDIT_MS);
    onFirstConnect = dispatched.splice(0);
  };

  beforeEach(() => {
    vi.useFakeTimers();
    dispatched = [];
    transport = new InMemoryUpdateTransport();
    service = undefined;
  });

  afterEach(() => {
    service?.stop();
    vi.useRealTimers();
  });

  it('listens to the matches and the tables topics', () => {
    start(1);
    expect(transport.topics).toStrictEqual(['matches', 'tables']);
  });

  Object.entries(RESULT_CHANGES).forEach(([name, event]) => {
    it(`reloads the displayed discipline for the backend's ${name} event`, () => {
      start(1);
      transport.publish('matches', event as any);
      vi.advanceTimersByTime(DEFAULT_AUDIT_MS);
      expect(dispatched).toStrictEqual([ResultActions.loadMatches({ typeId: 1 })]);
    });

    it(`ignores the backend's ${name} event of another discipline`, () => {
      start(2);
      transport.publish('matches', event as any);
      vi.advanceTimersByTime(DEFAULT_AUDIT_MS);
      expect(dispatched).toStrictEqual([]);
    });
  });

  Object.entries(NO_RESULT_CHANGES).forEach(([name, event]) => {
    it(`does not reload for the backend's ${name} event, which changes no result`, () => {
      start(1);
      transport.publish('matches', event as any);
      vi.advanceTimersByTime(DEFAULT_AUDIT_MS);
      expect(dispatched).toStrictEqual([]);
    });
  });

  Object.entries(TABLE_EVENTS).forEach(([name, event]) => {
    it(`does not reload a discipline for the backend's ${name} event`, () => {
      start(1);
      transport.publish('tables', event as any);
      vi.advanceTimersByTime(DEFAULT_AUDIT_MS);
      expect(dispatched).toStrictEqual([]);
    });
  });

  Object.entries({ ...TABLE_CHANGES, ...TABLE_EVENTS }).forEach(([name, event]) => {
    it(`reloads the shown tables, and only them, for the backend's ${name} event`, () => {
      start(1, true);
      transport.publish(name.startsWith('table') ? 'tables' : 'matches', event as any);
      vi.advanceTimersByTime(DEFAULT_AUDIT_MS);
      expect(dispatched).toStrictEqual([ResultActions.loadTables()]);
    });
  });

  it('does not reload the tables for a requested call, which is shown once it is announced', () => {
    start(1, true);
    transport.publish('matches', matchCallRequested as any);
    vi.advanceTimersByTime(DEFAULT_AUDIT_MS);
    expect(dispatched).toStrictEqual([]);
  });

  it('reloads the shown tables as well after a reconnect', () => {
    start(1, true);
    transport.drop();
    transport.reconnect();
    vi.advanceTimersByTime(DEFAULT_AUDIT_MS);
    expect(dispatched).toStrictEqual([ResultActions.loadTypes(), ResultActions.loadTables()]);
  });

  it('knows every match and table event the backend publishes', () => {
    const config = resultUpdates(() => ({ typeId: 1, showsTables: false }));
    const handled = [...Object.keys(config.reloads), ...(config.ignored ?? [])].sort();
    const backend = Object.values({ ...RESULT_CHANGES, ...NO_RESULT_CHANGES, ...TABLE_EVENTS })
      .map((event) => event.type)
      .sort();
    expect(handled).toStrictEqual(backend);
  });

  it('reloads the types on the first connect, as an event may come between loading and connecting', () => {
    start(1);
    expect(onFirstConnect).toStrictEqual([ResultActions.loadTypes()]);
  });

  it('reloads the shown tables as well on the first connect', () => {
    start(1, true);
    expect(onFirstConnect).toStrictEqual([ResultActions.loadTypes(), ResultActions.loadTables()]);
  });

  it('reloads the types, and with them the matches, after a reconnect', () => {
    start(1);
    transport.drop();
    transport.reconnect();
    vi.advanceTimersByTime(DEFAULT_AUDIT_MS);
    expect(dispatched).toStrictEqual([ResultActions.loadTypes()]);
  });
});
