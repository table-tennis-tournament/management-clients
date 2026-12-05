/*
 * Update events: how a client follows the backend's live updates (ADR 0003).
 *
 * This folder is copied verbatim into admin-view, tablemanager-view and result-view
 * (`src/app/shared/update-events/`). Keep the copies identical; change them together.
 *
 * The module owns connecting, re-subscribing after a reconnect, Scope filtering, coalescing
 * bursts per reload target and Resynchronization. A client only declares an
 * [UpdateClientConfig]: the Topics it renders, which reload targets each event type of those
 * Topics invalidates, and which targets to reload after a reconnect. The transport is a seam with
 * two adapters: [StompUpdateTransport] in production, [InMemoryUpdateTransport] in tests.
 */
import { Subject } from 'rxjs';
import { auditTime, groupBy, mergeMap } from 'rxjs/operators';

/** The functional areas update events are published on. */
export type UpdateTopic = 'matches' | 'tables' | 'queue' | 'players' | 'settings';

/**
 * The catalogue of update event types, per Topic: the backend's `UpdateEventType`. The spec compares it with the
 * backend's recorded `expected/events/catalogue.json`, so a type the backend adds fails the tests until it is added
 * here; then the compiler asks every client to decide what the new type reloads.
 */
export const UPDATE_EVENT_TYPES = {
  matches: [
    'MATCH_ASSIGNED',
    'MATCH_STARTED',
    'MATCH_START_UNDONE',
    'MATCH_RESULT_UPDATED',
    'MATCH_COMPLETED',
    'MATCH_FREED',
    'MATCH_TAKEN_BACK',
    'MATCH_CALLED',
    'MATCH_CALL_REQUESTED',
    'MATCH_DELETED',
    'MATCH_SIDES_SET',
  ],
  tables: ['TABLE_LOCKED', 'TABLE_UNLOCKED'],
  queue: ['MATCH_LIST_CHANGED'],
  players: ['PLAYER_REGISTERED', 'PLAYER_UNREGISTERED', 'PLAYER_ACTIVE_CHANGED', 'PLAYER_PAID'],
  settings: ['DISCIPLINE_COLORS_CHANGED', 'DISCIPLINE_SHORT_NAME_CHANGED'],
} as const satisfies Record<UpdateTopic, readonly string[]>;

/** The update event types published on [Topic] (all Topics by default). */
export type UpdateEventType<Topic extends UpdateTopic = UpdateTopic> = (typeof UPDATE_EVENT_TYPES)[Topic][number];

/**
 * The part of the tournament an event refers to. An empty list means the event does not touch
 * that dimension; a missing list (or a missing scope) means it is not restricted.
 */
export interface UpdateScope {
  matchIds?: number[];
  typeIds?: number[];
  tableIds?: number[];
}

/** The envelope of every update event: `{type, scope, payload}`. */
export interface UpdateEvent {
  type: string;
  scope?: UpdateScope;
  payload?: unknown;
}

/** What a transport reports to the module. */
export interface UpdateTransportListener {
  /** An update event arrived on one of the subscribed Topics. */
  event(topic: UpdateTopic, event: UpdateEvent): void;
  /** The transport (re)connected and subscribed to the Topics again. */
  connected(): void;
  /** The connection was lost; the transport reconnects on its own. */
  disconnected(reason?: unknown): void;
}

/** The seam between the module and the network. */
export interface UpdateTransport {
  /** Connects, subscribes to [topics] on every (re)connect, and returns a function that disconnects. */
  connect(topics: UpdateTopic[], listener: UpdateTransportListener): () => void;
}

export interface UpdateClientConfig<Target extends string, Topic extends UpdateTopic = UpdateTopic> {
  /** The Topics this client renders. */
  topics: readonly Topic[];
  /**
   * The reload targets each event type of the [topics] invalidates; `[]` for a type this client knowingly does not
   * render. Every type must be named, so a type added to [UPDATE_EVENT_TYPES] does not compile until each client
   * has decided about it.
   */
  reloads: Record<UpdateEventType<Topic>, readonly Target[]>;
  /** The targets reloaded after a reconnect, because events may have been missed. */
  resync: Target[];
  /**
   * Whether an event with this [scope] concerns [target] in this client's view. Called only
   * for events that carry a scope; without one, every target is reloaded to be safe.
   */
  isRelevant?(target: Target, scope: UpdateScope): boolean;
  /** Burst window: at most one reload per target within this period. */
  auditMs?: number;
}

export const DEFAULT_AUDIT_MS = 200;

export interface UpdateConnection {
  disconnect(): void;
}

/**
 * Follows the update events described by [config] over [transport] and calls [reload] for every
 * invalidated target: at most once per target and burst window, always after the latest event.
 * Every connect, the first one included, reloads the [UpdateClientConfig.resync] targets: the client
 * may have loaded its state before the first connect, and an event published in between is never
 * delivered.
 */
export function connectUpdates<Target extends string, Topic extends UpdateTopic>(
  transport: UpdateTransport,
  config: UpdateClientConfig<Target, Topic>,
  reload: (target: Target) => void
): UpdateConnection {
  const requests = new Subject<Target>();
  const coalesced = requests
    .pipe(
      groupBy((target) => target),
      mergeMap((perTarget) => perTarget.pipe(auditTime(config.auditMs ?? DEFAULT_AUDIT_MS)))
    )
    .subscribe(reload);

  const disconnect = transport.connect([...config.topics], {
    event: (_topic, event) => targetsFor(config, event).forEach((target) => requests.next(target)),
    connected: () => config.resync.forEach((target) => requests.next(target)),
    disconnected: (reason) => console.log('update events disconnected', reason),
  });

  return {
    disconnect: () => {
      disconnect();
      coalesced.unsubscribe();
    },
  };
}

/**
 * The targets [event] invalidates for a client with [config], after Scope filtering. A type missing from the
 * catalogue (a backend newer than the client) is warned about and reloads nothing.
 */
export function targetsFor<Target extends string, Topic extends UpdateTopic>(
  config: UpdateClientConfig<Target, Topic>,
  event: UpdateEvent
): Target[] {
  const targets: readonly Target[] | undefined = (config.reloads as Partial<Record<string, readonly Target[]>>)[
    event.type
  ];
  if (!targets) {
    console.warn('unknown update event type', event.type);
    return [];
  }
  const scope = event.scope;
  if (!scope || !config.isRelevant) {
    return [...targets];
  }
  return targets.filter((target) => config.isRelevant!(target, scope));
}

/** Whether a scope list touches its dimension at all (missing = unrestricted, empty = untouched). */
export function touches(ids: number[] | undefined): boolean {
  return ids === undefined || ids.length > 0;
}

/** Whether a scope list names one of [candidates] (a missing list names everything). */
export function touchesAny(ids: number[] | undefined, candidates: number[]): boolean {
  return ids === undefined || ids.some((id) => candidates.includes(Number(id)));
}

/** Parses a message body into an [UpdateEvent], or `null` if it is not one. */
export function parseUpdateEvent(body: string): UpdateEvent | null {
  try {
    const parsed = JSON.parse(body);
    return parsed && typeof parsed.type === 'string' ? (parsed as UpdateEvent) : null;
  } catch {
    return null;
  }
}
