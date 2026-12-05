// Part of the update-events module; keep identical in every client (see update-events.ts).
import { TestScheduler } from 'rxjs/testing';
// the backend's catalogue, recorded by its UpdateEventCatalogueTest
import backendCatalogue from '../../../../../management-backend/src/test/resources/expected/events/catalogue.json';
import { InMemoryUpdateTransport } from './in-memory-transport';
import {
  connectUpdates,
  DEFAULT_AUDIT_MS,
  parseUpdateEvent,
  targetsFor,
  touches,
  touchesAny,
  UPDATE_EVENT_TYPES,
  UpdateClientConfig,
  UpdateEvent,
} from './update-events';

type Target = 'tables' | 'matches';

const config: UpdateClientConfig<Target, 'matches' | 'tables'> = {
  topics: ['matches', 'tables'],
  reloads: {
    MATCH_ASSIGNED: ['matches', 'tables'],
    MATCH_STARTED: ['matches', 'tables'],
    MATCH_START_UNDONE: ['matches', 'tables'],
    MATCH_RESULT_UPDATED: ['matches'],
    MATCH_COMPLETED: ['matches', 'tables'],
    MATCH_FREED: ['matches', 'tables'],
    MATCH_TAKEN_BACK: ['matches', 'tables'],
    MATCH_CALLED: ['tables'],
    MATCH_CALL_REQUESTED: [],
    MATCH_DELETED: ['matches', 'tables'],
    MATCH_SIDES_SET: ['matches'],
    TABLE_LOCKED: ['tables'],
    TABLE_UNLOCKED: ['tables'],
  },
  resync: ['matches', 'tables'],
  isRelevant: (target, scope) => target !== 'tables' || touches(scope.tableIds),
};

const event = (type: string, tableIds?: number[]): UpdateEvent => ({
  type,
  scope: tableIds ? { matchIds: [1], typeIds: [], tableIds } : undefined,
});

/**
 * Runs [body] in virtual time on a connected client and returns the reloads it caused, as
 * `"<ms>:<target>"`, counted from the start of [body]; the resynchronization of the first connect is
 * over before [body] starts.
 */
function reloadsDuring(body: (transport: InMemoryUpdateTransport, time: () => number) => void): string[] {
  const scheduler = new TestScheduler((actual, expected) => expect(actual).toEqual(expected));
  const reloads: string[] = [];
  scheduler.run(({ flush }) => {
    const transport = new InMemoryUpdateTransport();
    let start = 0;
    let started = false;
    connectUpdates(transport, config, (target) => {
      if (started) reloads.push(`${scheduler.now() - start}:${target}`);
    });
    flush();
    start = scheduler.now();
    started = true;
    body(transport, () => scheduler.now() - start);
    flush();
  });
  return reloads;
}

describe('update events', () => {
  it('knows every event type the backend publishes, on its Topic', () => {
    expect(UPDATE_EVENT_TYPES).toEqual(backendCatalogue);
  });

  describe('targetsFor', () => {
    it('maps an event type to its reload targets', () => {
      expect(targetsFor(config, event('MATCH_STARTED', [3]))).toEqual(['matches', 'tables']);
    });

    it('drops targets the scope does not concern', () => {
      expect(targetsFor(config, event('MATCH_STARTED', []))).toEqual(['matches']);
    });

    it('reloads every target of an event without a scope, to be safe', () => {
      expect(targetsFor(config, event('MATCH_STARTED'))).toEqual(['matches', 'tables']);
    });

    it('gives no targets for an event type the client does not render', () => {
      expect(targetsFor(config, event('MATCH_CALL_REQUESTED', [3]))).toEqual([]);
    });

    it('gives no targets for an event type missing from the catalogue, and warns', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      expect(targetsFor(config, event('SOMETHING_NEW'))).toEqual([]);
      expect(warn).toHaveBeenCalledWith('unknown update event type', 'SOMETHING_NEW');
      warn.mockRestore();
    });
  });

  it('touches and touchesAny read missing lists as unrestricted and empty lists as untouched', () => {
    expect(touches(undefined)).toBe(true);
    expect(touches([])).toBe(false);
    expect(touches([4])).toBe(true);
    expect(touchesAny(undefined, [1])).toBe(true);
    expect(touchesAny([2, 3], [3, 9])).toBe(true);
    expect(touchesAny([2], [3])).toBe(false);
  });

  it('parseUpdateEvent accepts only envelopes with a type', () => {
    expect(parseUpdateEvent('{"type":"TABLE_LOCKED","scope":{"tableIds":[1]}}')).toEqual({
      type: 'TABLE_LOCKED',
      scope: { tableIds: [1] },
    });
    expect(parseUpdateEvent('not json')).toBeNull();
    expect(parseUpdateEvent('{"payload":1}')).toBeNull();
  });

  describe('connectUpdates', () => {
    it('subscribes to the configured topics', () => {
      const transport = new InMemoryUpdateTransport();
      connectUpdates(transport, config, () => undefined);
      expect(transport.topics).toEqual(['matches', 'tables']);
    });

    it('reloads each invalidated target once the burst window has passed', () => {
      expect(reloadsDuring((transport) => transport.publish('tables', event('TABLE_LOCKED', [2])))).toEqual([
        `${DEFAULT_AUDIT_MS}:tables`,
      ]);
    });

    it('coalesces a burst per target, without losing targets of other events', () => {
      const reloads = reloadsDuring((transport) => {
        for (let i = 0; i < 10; i++) {
          transport.publish('tables', event('TABLE_LOCKED', [i + 1]));
        }
        transport.publish('matches', event('MATCH_STARTED', []));
      });
      expect(reloads).toEqual([`${DEFAULT_AUDIT_MS}:tables`, `${DEFAULT_AUDIT_MS}:matches`]);
    });

    it('ignores events on topics the client did not subscribe to', () => {
      expect(reloadsDuring((transport) => transport.publish('players', event('PLAYER_PAID')))).toEqual([]);
    });

    it('resynchronizes on the first connect, as an event may come between loading and connecting', () => {
      const reloads: string[] = [];
      const scheduler = new TestScheduler((actual, expected) => expect(actual).toEqual(expected));
      scheduler.run(({ flush }) => {
        connectUpdates(new InMemoryUpdateTransport(), config, (target) => reloads.push(`${scheduler.now()}:${target}`));
        flush();
      });
      expect(reloads).toEqual([`${DEFAULT_AUDIT_MS}:matches`, `${DEFAULT_AUDIT_MS}:tables`]);
    });

    it('resynchronizes after a reconnect and misses what was published while disconnected', () => {
      const reloads = reloadsDuring((transport) => {
        transport.drop('network');
        transport.publish('tables', event('TABLE_LOCKED', [1]));
        transport.reconnect();
      });
      expect(reloads).toEqual([`${DEFAULT_AUDIT_MS}:matches`, `${DEFAULT_AUDIT_MS}:tables`]);
    });

    it('stops reloading after disconnect', () => {
      const reloads: string[] = [];
      const transport = new InMemoryUpdateTransport();
      connectUpdates(transport, config, (target) => reloads.push(target)).disconnect();
      transport.publish('tables', event('TABLE_LOCKED', [1]));
      expect(reloads).toEqual([]);
    });
  });
});
