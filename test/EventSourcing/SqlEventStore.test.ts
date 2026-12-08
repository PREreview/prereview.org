import { PgClient } from '@effect/sql-pg'
import { PostgreSqlContainer } from '@testcontainers/postgresql'
import {
  Array,
  Deferred,
  Duration,
  Effect,
  Exit,
  Fiber,
  Layer,
  Option,
  pipe,
  Queue,
  Redacted,
  Result,
  Schema,
  Stream,
  Struct,
} from 'effect'
import { SqlClient } from 'effect/sql'
import { TestClock } from 'effect/testing'
import { sample } from 'fast-check'
import type { AnyEvent } from '../../src/EventSourcing/EventFilter.ts'
import * as EventFilter from '../../src/EventSourcing/EventFilter.ts'
import * as EventStore from '../../src/EventSourcing/EventStore.ts'
import * as _ from '../../src/EventSourcing/SqlEventStore.ts'
import * as SqlSensitiveDataStore from '../../src/EventSourcing/SqlSensitiveDataStore.ts'
import { Uuid } from '../../src/types/index.ts'
import * as fc from '../fc.ts'
import * as TestLibsqlClient from '../TestLibsqlClient.ts'
import * as TestPgClient from '../TestPgClient.ts'
import { describe, expect, it } from '../vitest.ts'
import * as TestEvents from './TestEvents.ts'

// Random predicates can't be checked by types
const unsafeEventFilter = (filter: unknown) => filter as EventFilter.EventFilter<TestEvents.Event>

describe.each<[string, Layer.Layer<SqlClient.SqlClient, unknown>]>([
  ['LibSQL', TestLibsqlClient.layer],
  ['Postgres (PGlite)', TestPgClient.layer],
])('with %s', (name, TestSqlClient) => {
  it.effect.prop(
    'starts empty',
    [
      fc
        .oneof(
          fc.record(
            {
              types: fc.nonEmptyArray(fc.constantFrom(...TestEvents.EventTypes)),
              predicates: fc.record({ thingId: fc.string() }),
            },
            { requiredKeys: ['types'] },
          ),
          fc.nonEmptyArray(
            fc.record(
              {
                types: fc.nonEmptyArray(fc.constantFrom(...TestEvents.EventTypes)),
                predicates: fc.record({ thingId: fc.string() }),
              },
              { requiredKeys: ['types'] },
            ),
          ),
        )
        .map(unsafeEventFilter),
    ],
    ([filter]) =>
      Effect.gen(function* () {
        const eventStore = yield* _.make(TestEvents.Event)

        const actual = yield* eventStore.query(filter)
        const all = yield* allEvents(eventStore)

        expect(actual).toStrictEqual(Option.none())
        expect(all).toStrictEqual([])
      }).pipe(Effect.provide(Layer.mock(Uuid.GenerateUuid, {})), Effect.provide(TestSqlClient)),
    { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
  )

  describe('when the last known position is none', () => {
    it.effect.prop(
      'appends the event',
      [
        fc.oneof(TestEvents.thingStarted(), TestEvents.thingFinished()),
        fc
          .oneof(
            fc.record(
              {
                types: fc.nonEmptyArray(fc.constantFrom('ThingStarted', 'ThingFinished')),
                predicates: fc.record({ thingId: fc.string() }),
              },
              { requiredKeys: ['types'] },
            ),
            fc.nonEmptyArray(
              fc.record(
                {
                  types: fc.nonEmptyArray(fc.constantFrom('ThingStarted', 'ThingFinished')),
                  predicates: fc.record({ thingId: fc.string() }),
                },
                { requiredKeys: ['types'] },
              ),
            ),
          )
          .map(unsafeEventFilter),
        fc.array(fc.oneof(TestEvents.thingRated(), TestEvents.thingReviewed(), TestEvents.thingMoved())),
      ],
      ([event, filter, otherEvents]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          yield* Effect.forEach(otherEvents, eventStore.append)

          yield* eventStore.appendIf(event, { filter, lastKnownPosition: Option.none() })

          const actual = yield* eventStore.query(
            TestEvents.EventFilter({ types: [event._tag], predicates: { thingId: event.thingId } }),
          )
          const all = yield* allEvents(eventStore)

          expect(actual).toStrictEqual(Option.some({ events: [event], lastKnownPosition: expect.anything() }))
          expect(all).toStrictEqual([...otherEvents, event])
        }).pipe(Effect.provide(Uuid.layer), Effect.provide(TestSqlClient)),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )
  })

  describe('when the last known position has not changed', () => {
    it.effect.prop(
      'appends the event',
      [fc.nonEmptyArray(TestEvents.event()), TestEvents.event()],
      ([existingEvents, event]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          yield* Effect.forEach(existingEvents, eventStore.append)

          const { lastKnownPosition } = yield* Effect.flatMap(
            eventStore.query(TestEvents.EventFilter({ types: TestEvents.EventTypes })),
            Effect.fromOption,
          )

          yield* eventStore.appendIf(event, {
            filter: TestEvents.EventFilter({ types: TestEvents.EventTypes }),
            lastKnownPosition: Option.some(lastKnownPosition),
          })

          const all = yield* allEvents(eventStore)

          expect(all).toStrictEqual([...existingEvents, event])
        }).pipe(Effect.provide(Uuid.layer), Effect.provide(TestSqlClient)),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )
  })

  describe('when the last known position has changed', () => {
    it.effect.prop(
      'does nothing',
      [fc.array(TestEvents.event()), TestEvents.event(), fc.uuid()],
      ([existingEvents, event]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          yield* Effect.forEach(existingEvents, eventStore.append)

          const error = yield* Effect.flip(
            eventStore.appendIf(event, {
              filter: TestEvents.EventFilter({ types: TestEvents.EventTypes }),
              lastKnownPosition: Option.some(EventStore.Position.make(existingEvents.length - 1)),
            }),
          )

          expect(error).toBeInstanceOf(EventStore.NewEventsFound)

          const all = yield* allEvents(eventStore)

          expect(all).toStrictEqual(existingEvents)
        }).pipe(Effect.provide(Uuid.layer), Effect.provide(TestSqlClient)),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )
  })

  describe("when the event can't be committed", () => {
    it.effect.prop(
      'append fails without storing it',
      [fc.array(TestEvents.event()), TestEvents.event()],
      ([existingEvents, event]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          yield* Effect.forEach(existingEvents, eventStore.append)
          yield* rejectNewEvents

          const error = yield* Effect.flip(eventStore.append(event))

          expect(error).toBeInstanceOf(EventStore.FailedToCommitEvent)

          const all = yield* allEvents(eventStore)

          expect(all).toStrictEqual(existingEvents)
        }).pipe(Effect.provide(Uuid.layer), Effect.provide(TestSqlClient)),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )

    it.effect.prop(
      'appendIf fails without storing it',
      [fc.array(TestEvents.event()), TestEvents.event()],
      ([existingEvents, event]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          yield* Effect.forEach(existingEvents, eventStore.append)

          const filter = TestEvents.EventFilter({ types: TestEvents.EventTypes })
          const lastKnownPosition = Option.map(yield* eventStore.query(filter), Struct.get('lastKnownPosition'))

          yield* rejectNewEvents

          const error = yield* Effect.flip(eventStore.appendIf(event, { filter, lastKnownPosition }))

          expect(error).toBeInstanceOf(EventStore.FailedToCommitEvent)

          const all = yield* allEvents(eventStore)

          expect(all).toStrictEqual(existingEvents)
        }).pipe(Effect.provide(Uuid.layer), Effect.provide(TestSqlClient)),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )
  })

  const thingId = 'thing'
  const otherThingId = 'other-thing'

  it.effect.each<
    [
      string,
      EventFilter.EventFilter<TestEvents.Event>,
      Array.NonEmptyReadonlyArray<TestEvents.Event>,
      ReadonlyArray<TestEvents.Event>,
    ]
  >([
    [
      'one type',
      TestEvents.EventFilter({ types: ['ThingStarted'] }),
      [
        new TestEvents.ThingStarted({ thingId }),
        new TestEvents.ThingStarted({ thingId }),
        new TestEvents.ThingStarted({ thingId }),
      ],
      [
        new TestEvents.ThingStarted({ thingId }),
        new TestEvents.ThingStarted({ thingId }),
        new TestEvents.ThingStarted({ thingId }),
      ],
    ],
    [
      'multiple types',
      TestEvents.EventFilter({ types: ['ThingStarted', 'ThingFinished'] }),
      [
        new TestEvents.ThingStarted({ thingId }),
        new TestEvents.ThingFinished({ thingId }),
        new TestEvents.ThingStarted({ thingId }),
      ],
      [
        new TestEvents.ThingStarted({ thingId }),
        new TestEvents.ThingFinished({ thingId }),
        new TestEvents.ThingStarted({ thingId }),
      ],
    ],
    [
      'other types',
      TestEvents.EventFilter({ types: ['ThingStarted'] }),
      [
        new TestEvents.ThingStarted({ thingId }),
        new TestEvents.ThingFinished({ thingId }),
        new TestEvents.ThingStarted({ thingId }),
      ],
      [new TestEvents.ThingStarted({ thingId }), new TestEvents.ThingStarted({ thingId })],
    ],
    [
      'one predicate',
      TestEvents.EventFilter({ types: ['ThingStarted', 'ThingFinished'], predicates: { thingId } }),
      [
        new TestEvents.ThingStarted({ thingId }),
        new TestEvents.ThingFinished({ thingId }),
        new TestEvents.ThingStarted({ thingId: otherThingId }),
      ],
      [new TestEvents.ThingStarted({ thingId }), new TestEvents.ThingFinished({ thingId })],
    ],
    [
      'two types and two predicates',
      TestEvents.EventFilter({ types: ['ThingRated', 'ThingReviewed'], predicates: { thingId, rating: 'good' } }),
      [
        new TestEvents.ThingRated({ thingId, rating: 'good' }),
        new TestEvents.ThingRated({ thingId, rating: 'bad' }),
        new TestEvents.ThingRated({ thingId: otherThingId, rating: 'good' }),
        new TestEvents.ThingStarted({ thingId }),
        new TestEvents.ThingReviewed({ thingId, rating: 'good' }),
        new TestEvents.ThingReviewed({ thingId, rating: 'bad' }),
        new TestEvents.ThingReviewed({ thingId: otherThingId, rating: 'good' }),
      ],
      [
        new TestEvents.ThingRated({ thingId, rating: 'good' }),
        new TestEvents.ThingReviewed({ thingId, rating: 'good' }),
      ],
    ],
    [
      'multiple filters',
      TestEvents.EventFilter([
        { types: ['ThingRated', 'ThingReviewed'], predicates: { thingId, rating: 'good' } },
        { types: ['ThingReviewed'], predicates: { thingId, rating: 'bad' } },
      ]),
      [
        new TestEvents.ThingRated({ thingId, rating: 'good' }),
        new TestEvents.ThingRated({ thingId, rating: 'bad' }),
        new TestEvents.ThingRated({ thingId: otherThingId, rating: 'good' }),
        new TestEvents.ThingStarted({ thingId }),
        new TestEvents.ThingReviewed({ thingId, rating: 'good' }),
        new TestEvents.ThingReviewed({ thingId, rating: 'bad' }),
        new TestEvents.ThingReviewed({ thingId: otherThingId, rating: 'good' }),
      ],
      [
        new TestEvents.ThingRated({ thingId, rating: 'good' }),
        new TestEvents.ThingReviewed({ thingId, rating: 'good' }),
        new TestEvents.ThingReviewed({ thingId, rating: 'bad' }),
      ],
    ],
    [
      'predicates stored as strings',
      TestEvents.EventFilter([
        { types: ['ThingMoved'], predicates: { location: { x: 1, y: 2 } } },
        { types: ['ThingMoved'], predicates: { location: { x: 3, y: 4 } } },
      ]),
      [
        new TestEvents.ThingMoved({ thingId, location: { x: 1, y: 2 } }),
        new TestEvents.ThingMoved({ thingId, location: { x: 3, y: 4 } }),
        new TestEvents.ThingMoved({ thingId, location: { x: 1, y: 4 } }),
      ],
      [
        new TestEvents.ThingMoved({ thingId, location: { x: 1, y: 2 } }),
        new TestEvents.ThingMoved({ thingId, location: { x: 3, y: 4 } }),
      ],
    ],
    [
      'number predicates',
      TestEvents.EventFilter({ types: ['ThingWeighed'], predicates: { weight: 10 } }),
      [
        new TestEvents.ThingWeighed({ thingId, weight: 10 }),
        new TestEvents.ThingWeighed({ thingId, weight: 20 }),
        new TestEvents.ThingWeighed({ thingId: otherThingId, weight: 10 }),
      ],
      [
        new TestEvents.ThingWeighed({ thingId, weight: 10 }),
        new TestEvents.ThingWeighed({ thingId: otherThingId, weight: 10 }),
      ],
    ],
  ])(
    'find events (%s)',
    ([, filter, events, expected]) =>
      Effect.gen(function* () {
        const eventStore = yield* _.make(TestEvents.Event)

        yield* Effect.forEach(events, eventStore.append)

        const actual = yield* eventStore.query(filter)

        expect(actual).toStrictEqual(Option.some({ events: expected, lastKnownPosition: expect.anything() }))
      }).pipe(Effect.provide(Uuid.layer), Effect.provide(TestSqlClient)),
    { timeout: Duration.toMillis('60 seconds') },
  )

  describe('all', () => {
    it.effect('streams nothing when there are no events', () =>
      Effect.gen(function* () {
        const eventStore = yield* _.make(TestEvents.Event)

        const actual = yield* Stream.runCollect(eventStore.all)

        expect(actual).toStrictEqual([])
      }).pipe(Effect.provide(Layer.mock(Uuid.GenerateUuid, {})), Effect.provide(TestSqlClient)),
    )

    it.effect.prop(
      'streams every event',
      [fc.nonEmptyArray(TestEvents.event())],
      ([events]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          yield* Effect.forEach(events, eventStore.append)

          const actual = yield* Stream.runCollect(eventStore.all)

          expect(actual).toStrictEqual([Array.map(events, event => ({ event, cursor: expect.anything() }))])
        }).pipe(Effect.provide(Uuid.layer), Effect.provide(TestSqlClient)),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )

    it.effect.prop(
      'streams many events in pages',
      [fc.array(TestEvents.event(), { minLength: 7, maxLength: 9 })],
      ([events]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          yield* Effect.forEach(events, eventStore.append)

          const pages = yield* Stream.runCollect(eventStore.all)

          expect(Array.map(pages, page => page.length)).toStrictEqual([3, 3, events.length - 6])
          expect(eventsIn(pages)).toStrictEqual(events)

          const eventsAfterEachEvent = yield* Effect.forEach(Array.flatten(pages), ({ cursor }) =>
            Effect.map(Stream.runCollect(eventStore.since(cursor)), eventsIn),
          )

          expect(eventsAfterEachEvent).toStrictEqual(Array.map(events, (_, index) => Array.drop(events, index + 1)))
        }).pipe(
          Effect.provide(Layer.succeed(_.PageSize, 3)),
          Effect.provide(Uuid.layer),
          Effect.provide(TestSqlClient),
        ),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )
  })

  describe('since', () => {
    it.effect.prop(
      'streams events since a position',
      [fc.nonEmptyArray(TestEvents.event()), fc.nonEmptyArray(TestEvents.event())],
      ([existingEvents, newEvents]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          yield* Effect.forEach(existingEvents, eventStore.append)

          const cursor = yield* eventStore.latestCursor

          yield* Effect.forEach(newEvents, eventStore.append)

          const actual = yield* Stream.runCollect(eventStore.since(cursor))

          expect(actual).toStrictEqual([Array.map(newEvents, event => ({ event, cursor: expect.anything() }))])
        }).pipe(Effect.provide(Uuid.layer), Effect.provide(TestSqlClient)),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )

    it.effect.prop(
      'streams events matching a filter since a position',
      [
        fc.nonEmptyArray(TestEvents.event()),
        fc.nonEmptyArray(fc.oneof(TestEvents.thingStarted(), TestEvents.thingFinished())),
      ],
      ([existingEvents, newEvents]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          yield* Effect.forEach(existingEvents, eventStore.append)

          const cursor = yield* eventStore.latestCursor

          yield* Effect.forEach(newEvents, eventStore.append)

          const actual = yield* Stream.runCollect(
            eventStore.since(cursor, TestEvents.EventFilter({ types: ['ThingStarted'] })),
          )

          expect(actual).toStrictEqual(
            Array.match(
              Array.filter(newEvents, event => event._tag === 'ThingStarted'),
              {
                onEmpty: () => [],
                onNonEmpty: events => [Array.map(events, event => ({ event, cursor: expect.anything() }))],
              },
            ),
          )
        }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )

    it.effect("fails with a cursor it can't read", () =>
      Effect.gen(function* () {
        const eventStore = yield* _.make(TestEvents.Event)

        const actual = yield* Effect.flip(Stream.runCollect(eventStore.since(EventStore.Cursor.make('not a cursor'))))

        expect(actual).toBeInstanceOf(EventStore.FailedToGetEvents)
      }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
    )
  })

  describe('subscribe', () => {
    it.effect.prop(
      'streams existing events and then new ones',
      [fc.nonEmptyArray(TestEvents.event()), fc.nonEmptyArray(TestEvents.event())],
      ([existingEvents, newEvents]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)
          const cursor = yield* eventStore.latestCursor

          yield* Effect.forEach(existingEvents, eventStore.append)

          const received = yield* receive(eventStore.subscribe({ after: cursor }))
          const receivedExistingEvents = yield* Queue.takeN(received, existingEvents.length)

          yield* Effect.forEach(newEvents, eventStore.append)

          const receivedNewEvents = yield* Queue.takeN(received, newEvents.length)

          expect([receivedExistingEvents, receivedNewEvents]).toStrictEqual([existingEvents, newEvents])
        }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )

    it.effect.prop(
      'streams new events appended with a condition',
      [fc.nonEmptyArray(TestEvents.event()), TestEvents.event()],
      ([existingEvents, newEvent]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)
          const cursor = yield* eventStore.latestCursor

          yield* Effect.forEach(existingEvents, eventStore.append)

          const received = yield* receive(eventStore.subscribe({ after: cursor }))
          yield* Queue.takeN(received, existingEvents.length)

          yield* eventStore.appendIf(newEvent, {
            filter: TestEvents.EventFilter({ types: [newEvent._tag], predicates: { thingId: newEvent.thingId } }),
            lastKnownPosition: Option.none(),
          })

          const actual = yield* Queue.take(received)

          expect(actual).toStrictEqual(newEvent)
        }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )

    describe('while the session can be shared', { skip: name === 'Postgres (PGlite)' }, () => {
      it.effect.prop(
        "doesn't miss events written while it's handling earlier ones",
        [fc.nonEmptyArray(TestEvents.event()), fc.nonEmptyArray(TestEvents.event())],
        ([existingEvents, newEvents]) =>
          Effect.gen(function* () {
            const eventStore = yield* _.make(TestEvents.Event)
            const cursor = yield* eventStore.latestCursor
            const received = yield* Queue.unbounded<TestEvents.Event>()
            const handling = yield* Deferred.make<undefined>()
            const finishHandling = yield* Deferred.make<undefined>()

            yield* Effect.forEach(existingEvents, eventStore.append)

            yield* Effect.forkChild(
              Stream.runForEach(eventStore.subscribe({ after: cursor }), page =>
                Effect.gen(function* () {
                  yield* Queue.offerAll(received, Array.map(page, Struct.get('event')))
                  yield* Deferred.succeed(handling, undefined)
                  yield* Deferred.await(finishHandling)
                }),
              ),
            )

            yield* Deferred.await(handling)
            yield* Effect.forEach(newEvents, eventStore.append)
            yield* Deferred.succeed(finishHandling, undefined)

            const actual = yield* Queue.takeN(received, existingEvents.length + newEvents.length)

            expect(actual).toStrictEqual([...existingEvents, ...newEvents])
          }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
        { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
      )
    })

    it.effect.prop(
      'streams from the beginning without a cursor',
      [fc.nonEmptyArray(TestEvents.event())],
      ([events]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          yield* Effect.forEach(events, eventStore.append)

          const received = yield* receive(eventStore.subscribe())
          const actual = yield* Queue.takeN(received, events.length)

          expect(actual).toStrictEqual(events)
        }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )

    it.effect.prop(
      'streams events written by another instance',
      [fc.nonEmptyArray(TestEvents.event()), fc.nonEmptyArray(TestEvents.event())],
      ([existingEvents, newEvents]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)
          const otherEventStore = yield* _.make(TestEvents.Event)
          const cursor = yield* eventStore.latestCursor

          yield* Effect.forEach(existingEvents, eventStore.append)

          const received = yield* receive(eventStore.subscribe({ after: cursor }))
          yield* Queue.takeN(received, existingEvents.length)

          yield* Effect.forEach(newEvents, otherEventStore.append)
          yield* TestClock.adjust('1 second')

          const actual = yield* Queue.takeN(received, newEvents.length)

          expect(actual).toStrictEqual(newEvents)
        }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )

    it.effect.prop(
      'streams events matching a filter',
      [fc.nonEmptyArray(fc.oneof(TestEvents.thingStarted(), TestEvents.thingFinished())), TestEvents.thingStarted()],
      ([events, lastEvent]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)
          const cursor = yield* eventStore.latestCursor
          const expected = [...Array.filter(events, event => event._tag === 'ThingStarted'), lastEvent]

          yield* Effect.forEach([...events, lastEvent], eventStore.append)

          const received = yield* receive(
            eventStore.subscribe({ after: cursor, filter: TestEvents.EventFilter({ types: ['ThingStarted'] }) }),
          )
          const actual = yield* Queue.takeN(received, expected.length)

          expect(actual).toStrictEqual(expected)
        }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )
  })

  describe('latestCursor', () => {
    it.effect.prop(
      'is the beginning when there are no events',
      [fc.nonEmptyArray(TestEvents.event())],
      ([events]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          const cursor = yield* eventStore.latestCursor

          yield* Effect.forEach(events, eventStore.append)

          const actual = yield* Stream.runCollect(eventStore.since(cursor))

          expect(actual).toStrictEqual([Array.map(events, event => ({ event, cursor: expect.anything() }))])
        }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )

    it.effect.prop(
      'is the cursor of the last event',
      [fc.nonEmptyArray(TestEvents.event())],
      ([events]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          yield* Effect.forEach(events, eventStore.append)

          const { cursor } = Array.lastNonEmpty(
            yield* Effect.flatMap(Stream.runLast(eventStore.all), Effect.fromOption),
          )

          const actual = yield* eventStore.latestCursor

          expect(actual).toStrictEqual(cursor)
        }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )
  })

  describe('checkpoints', () => {
    it.effect.prop(
      'loads nothing when no checkpoint has been saved',
      [fc.string()],
      ([name]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          const actual = yield* eventStore.loadCheckpoint(name)

          expect(actual).toStrictEqual(Option.none())
        }).pipe(Effect.provide([Layer.mock(Uuid.GenerateUuid, {}), TestSqlClient])),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )

    it.effect.prop(
      'loads a saved checkpoint',
      [fc.string(), fc.nonEmptyArray(TestEvents.event())],
      ([name, events]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          yield* Effect.forEach(events, eventStore.append)

          const cursor = yield* eventStore.latestCursor

          yield* eventStore.saveCheckpoint(name, cursor)

          const actual = yield* eventStore.loadCheckpoint(name)

          expect(actual).toStrictEqual(Option.some(cursor))
        }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )

    it.effect.prop(
      'replaces a saved checkpoint',
      [fc.string(), fc.nonEmptyArray(TestEvents.event()), fc.nonEmptyArray(TestEvents.event())],
      ([name, existingEvents, newEvents]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          yield* Effect.forEach(existingEvents, eventStore.append)

          yield* eventStore.saveCheckpoint(name, yield* eventStore.latestCursor)

          yield* Effect.forEach(newEvents, eventStore.append)

          const cursor = yield* eventStore.latestCursor

          yield* eventStore.saveCheckpoint(name, cursor)

          const actual = yield* eventStore.loadCheckpoint(name)

          expect(actual).toStrictEqual(Option.some(cursor))
        }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )

    it.effect.prop(
      "doesn't move a checkpoint backwards",
      [fc.string(), fc.nonEmptyArray(TestEvents.event()), fc.nonEmptyArray(TestEvents.event())],
      ([name, existingEvents, newEvents]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          yield* Effect.forEach(existingEvents, eventStore.append)

          const earlierCursor = yield* eventStore.latestCursor

          yield* Effect.forEach(newEvents, eventStore.append)

          const laterCursor = yield* eventStore.latestCursor

          yield* eventStore.saveCheckpoint(name, laterCursor)
          yield* eventStore.saveCheckpoint(name, earlierCursor)

          const actual = yield* eventStore.loadCheckpoint(name)

          expect(actual).toStrictEqual(Option.some(laterCursor))
        }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )

    it.effect.prop(
      'keeps checkpoints separate by name',
      [fc.uniqueArray(fc.string(), { minLength: 2, maxLength: 2 }), fc.nonEmptyArray(TestEvents.event())],
      ([[name, otherName], events]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          yield* Effect.forEach(events, eventStore.append)

          yield* eventStore.saveCheckpoint(name!, yield* eventStore.latestCursor)

          const actual = yield* eventStore.loadCheckpoint(otherName!)

          expect(actual).toStrictEqual(Option.none())
        }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )

    it.effect.prop(
      "fails to save a checkpoint with a cursor it can't read",
      [fc.string()],
      ([name]) =>
        Effect.gen(function* () {
          const eventStore = yield* _.make(TestEvents.Event)

          const actual = yield* Effect.flip(eventStore.saveCheckpoint(name, EventStore.Cursor.make('not a cursor')))

          expect(actual).toBeInstanceOf(EventStore.FailedToSaveCheckpoint)
        }).pipe(Effect.provide([Layer.mock(Uuid.GenerateUuid, {}), TestSqlClient])),
      { fastCheck: { numRuns: 10 }, timeout: Duration.toMillis('60 seconds') },
    )
  })

  describe('with sensitive data', () => {
    const event = new TestEvents.ThingNamed({ thingId: 'thing', name: Option.some('Josiah Carberry') })

    it.effect('reads it back without needing the sensitive data store', () =>
      Effect.gen(function* () {
        const eventStore = yield* Effect.provide(
          _.make(Schema.Union([TestEvents.ThingNamed])),
          SqlSensitiveDataStore.layer,
        )
        const cursor = yield* eventStore.latestCursor

        yield* eventStore.append(event)

        const queried = yield* eventStore.query(EventFilter.forTypes<TestEvents.ThingNamed>(['ThingNamed']))
        const all = yield* Stream.runCollect(eventStore.all)
        const subscribed = yield* Queue.take(yield* receive(eventStore.subscribe({ after: cursor })))

        expect(queried).toStrictEqual(Option.some({ events: [event], lastKnownPosition: expect.anything() }))
        expect(eventsIn(all)).toStrictEqual([event])
        expect(subscribed).toStrictEqual(event)
      }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
    )

    it.effect("doesn't store it in the event", () =>
      Effect.gen(function* () {
        const sql = yield* SqlClient.SqlClient
        const eventStore = yield* Effect.provide(
          _.make(Schema.Union([TestEvents.ThingNamed])),
          SqlSensitiveDataStore.layer,
        )

        yield* eventStore.append(event)

        const rows = yield* sql`
          SELECT
            payload
          FROM
            events
        `

        expect(rows).toHaveLength(1)
        expect(JSON.stringify(rows)).not.toContain('Josiah Carberry')
      }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
    )
  })

  describe('with a renamed event', () => {
    it.effect('reads events stored under its former tag', () =>
      Effect.gen(function* () {
        const [event, otherEvent] = sample(TestEvents.thingStarted(), 2)
        const formerEventStore = yield* _.make(TestEvents.Event)
        const eventStore = yield* _.make(RenamedEvent)
        const cursor = yield* eventStore.latestCursor

        yield* formerEventStore.append(event!)
        yield* formerEventStore.append(otherEvent!)

        const queried = yield* eventStore.query(
          RenamedEventFilter({ types: ['ThingBegan'], predicates: { thingId: event!.thingId } }),
        )
        const all = yield* Stream.runCollect(eventStore.all)
        const subscribed = yield* Queue.takeN(yield* receive(eventStore.subscribe({ after: cursor })), 2)

        const expected = new ThingBegan({ thingId: event!.thingId })
        const otherExpected = new ThingBegan({ thingId: otherEvent!.thingId })
        expect(queried).toStrictEqual(Option.some({ events: [expected], lastKnownPosition: expect.anything() }))
        expect(eventsIn(all)).toStrictEqual([expected, otherExpected])
        expect(subscribed).toStrictEqual([expected, otherExpected])
      }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
    )

    it.effect('stores events under its current tag', () =>
      Effect.gen(function* () {
        const [thingId] = sample(fc.uuid(), 1)
        const sql = yield* SqlClient.SqlClient
        const eventStore = yield* _.make(RenamedEvent)

        yield* eventStore.append(new ThingBegan({ thingId: thingId! }))

        const rows = yield* sql`
          SELECT
            type
          FROM
            events
        `

        expect(rows).toStrictEqual([{ type: 'ThingBegan' }])
      }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
    )

    it.effect('checks append conditions against events stored under its former tag', () =>
      Effect.gen(function* () {
        const [event] = sample(TestEvents.thingStarted(), 1)
        const formerEventStore = yield* _.make(TestEvents.Event)
        const eventStore = yield* _.make(RenamedEvent)

        yield* formerEventStore.append(event!)

        const actual = yield* Effect.flip(
          eventStore.appendIf(new ThingBegan({ thingId: event!.thingId }), {
            filter: RenamedEventFilter({ types: ['ThingBegan'], predicates: { thingId: event!.thingId } }),
            lastKnownPosition: Option.none(),
          }),
        )

        expect(actual).toBeInstanceOf(EventStore.NewEventsFound)
      }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
    )

    describe('while it is still stored under its former tag', () => {
      it.effect('stores events under its former tag', () =>
        Effect.gen(function* () {
          const [thingId] = sample(fc.uuid(), 1)
          const sql = yield* SqlClient.SqlClient
          const formerEventStore = yield* _.make(TestEvents.Event)
          const eventStore = yield* _.make(RenamedEventStoredAsFormerTag)

          yield* eventStore.append(new ThingBeganStoredAsThingStarted({ thingId: thingId! }))

          const rows = yield* sql`
            SELECT
              type
            FROM
              events
          `
          const readByFormerEventStore = yield* allEvents(formerEventStore)

          expect(rows).toStrictEqual([{ type: 'ThingStarted' }])
          expect(readByFormerEventStore).toStrictEqual([new TestEvents.ThingStarted({ thingId: thingId! })])
        }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
      )

      it.effect('reads events stored under either tag', () =>
        Effect.gen(function* () {
          const [formerThingId, currentThingId] = sample(fc.uuid(), 2)
          const formerEventStore = yield* _.make(TestEvents.Event)
          const renamedEventStore = yield* _.make(RenamedEvent)
          const eventStore = yield* _.make(RenamedEventStoredAsFormerTag)

          yield* formerEventStore.append(new TestEvents.ThingStarted({ thingId: formerThingId! }))
          yield* renamedEventStore.append(new ThingBegan({ thingId: currentThingId! }))

          const actual = yield* Stream.runCollect(eventStore.all)

          expect(eventsIn(actual)).toStrictEqual([
            new ThingBeganStoredAsThingStarted({ thingId: formerThingId! }),
            new ThingBeganStoredAsThingStarted({ thingId: currentThingId! }),
          ])
        }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
      )
    })

    it.effect('refuses a tag claimed by more than one event', () =>
      Effect.gen(function* () {
        const actual = yield* Effect.exit(_.make(Schema.Union([ThingBegan, TestEvents.ThingStarted])))

        expect(Exit.findDefect(actual)).toStrictEqual(
          Result.succeed(new _.TagClaimedByMoreThanOneEvent({ tag: 'ThingStarted' })),
        )
      }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
    )
  })

  describe('with a renamed value', () => {
    it.effect('reads events stored with its former value', () =>
      Effect.gen(function* () {
        const [thingId, otherThingId] = sample(fc.uuid(), 2)
        const formerEventStore = yield* _.make(TestEvents.Event)
        const eventStore = yield* _.make(RenamedValueEvent)

        yield* formerEventStore.append(new TestEvents.ThingRated({ thingId: thingId!, rating: 'good' }))
        yield* formerEventStore.append(new TestEvents.ThingRated({ thingId: otherThingId!, rating: 'bad' }))
        yield* eventStore.append(new ThingRatedWithRenamedValue({ thingId: otherThingId!, rating: 'great' }))

        const actual = yield* eventStore.query(
          RenamedValueEventFilter({ types: ['ThingRated'], predicates: { rating: 'great' } }),
        )

        expect(actual).toStrictEqual(
          Option.some({
            events: [
              new ThingRatedWithRenamedValue({ thingId: thingId!, rating: 'great' }),
              new ThingRatedWithRenamedValue({ thingId: otherThingId!, rating: 'great' }),
            ],
            lastKnownPosition: expect.anything(),
          }),
        )
      }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
    )

    it.effect('reads all events with their current value', () =>
      Effect.gen(function* () {
        const [thingId] = sample(fc.uuid(), 1)
        const formerEventStore = yield* _.make(TestEvents.Event)
        const eventStore = yield* _.make(RenamedValueEvent)

        yield* formerEventStore.append(new TestEvents.ThingRated({ thingId: thingId!, rating: 'good' }))

        const actual = yield* Stream.runCollect(eventStore.all)

        expect(eventsIn(actual)).toStrictEqual([new ThingRatedWithRenamedValue({ thingId: thingId!, rating: 'great' })])
      }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
    )

    it.effect('combines with other predicates', () =>
      Effect.gen(function* () {
        const [thingId, otherThingId] = sample(fc.uuid(), 2)
        const formerEventStore = yield* _.make(TestEvents.Event)
        const eventStore = yield* _.make(RenamedValueEvent)

        yield* formerEventStore.append(new TestEvents.ThingRated({ thingId: thingId!, rating: 'good' }))
        yield* formerEventStore.append(new TestEvents.ThingRated({ thingId: otherThingId!, rating: 'good' }))

        const actual = yield* eventStore.query(
          RenamedValueEventFilter({ types: ['ThingRated'], predicates: { thingId: thingId!, rating: 'great' } }),
        )

        expect(actual).toStrictEqual(
          Option.some({
            events: [new ThingRatedWithRenamedValue({ thingId: thingId!, rating: 'great' })],
            lastKnownPosition: expect.anything(),
          }),
        )
      }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
    )

    it.effect('stores its current value', () =>
      Effect.gen(function* () {
        const [thingId] = sample(fc.uuid(), 1)
        const sql = yield* SqlClient.SqlClient
        const eventStore = yield* _.make(RenamedValueEvent)

        yield* eventStore.append(new ThingRatedWithRenamedValue({ thingId: thingId!, rating: 'great' }))

        const rows = yield* sql`
          SELECT
            payload
          FROM
            events
        `

        expect(JSON.stringify(rows)).toContain('great')
        expect(JSON.stringify(rows)).not.toContain('good')
      }).pipe(Effect.provide([Uuid.layer, TestSqlClient])),
    )
  })
})

describe('on Postgres', () => {
  it.effect('reads events in transaction order', () =>
    Effect.gen(function* () {
      const [laterEvent, earlierEvent] = sample(TestEvents.thingStarted(), 2)
      const sql = yield* SqlClient.SqlClient
      const eventStore = yield* _.make(TestEvents.Event)

      yield* Effect.forEach(
        [
          [laterEvent!, '10'],
          [earlierEvent!, '9'],
        ] as const,
        Effect.fnUntraced(function* ([event, transactionId]) {
          const { _tag, ...payload } = (yield* Schema.encodeEffect(TestEvents.Event)(event)) as { _tag: string }

          yield* sql`
            INSERT INTO
              events (id, type, payload, transaction_id)
            VALUES
              (
                ${event.thingId},
                ${_tag},
                ${JSON.stringify(payload)},
                ${transactionId}::XID8
              )
          `
        }),
      )

      const actual = yield* allEvents(eventStore)

      expect(actual).toStrictEqual([earlierEvent, laterEvent])
    }).pipe(Effect.provide([Uuid.layer, TestPgClient.layer])),
  )

  it.effect('has a latest cursor in transaction order', () =>
    Effect.gen(function* () {
      const [laterEvent, earlierEvent] = sample(TestEvents.thingStarted(), 2)
      const sql = yield* SqlClient.SqlClient
      const eventStore = yield* _.make(TestEvents.Event)

      yield* Effect.forEach(
        [
          [laterEvent!, '10'],
          [earlierEvent!, '9'],
        ] as const,
        Effect.fnUntraced(function* ([event, transactionId]) {
          const { _tag, ...payload } = (yield* Schema.encodeEffect(TestEvents.Event)(event)) as { _tag: string }

          yield* sql`
            INSERT INTO
              events (id, type, payload, transaction_id)
            VALUES
              (
                ${event.thingId},
                ${_tag},
                ${JSON.stringify(payload)},
                ${transactionId}::XID8
              )
          `
        }),
      )

      const { cursor } = Array.lastNonEmpty(yield* Effect.flatMap(Stream.runLast(eventStore.all), Effect.fromOption))

      const actual = yield* eventStore.latestCursor

      expect(actual).toStrictEqual(cursor)
    }).pipe(Effect.provide([Uuid.layer, TestPgClient.layer])),
  )

  it.effect('reads events from before the table was upgraded first', () =>
    Effect.gen(function* () {
      const [legacyEvent, newEvent] = sample(TestEvents.thingStarted(), 2)
      const sql = yield* SqlClient.SqlClient

      yield* sql`
        CREATE TABLE events (
          id TEXT NOT NULL PRIMARY KEY,
          type TEXT NOT NULL,
          timestamp TIMESTAMPTZ DEFAULT (now() AT TIME ZONE 'utc'),
          payload JSONB NOT NULL,
          position SERIAL,
          UNIQUE (position)
        )
      `

      const { _tag, ...payload } = (yield* Schema.encodeEffect(TestEvents.Event)(legacyEvent!)) as { _tag: string }

      yield* sql`
        INSERT INTO
          events (id, type, payload)
        VALUES
          (
            ${legacyEvent!.thingId},
            ${_tag},
            ${JSON.stringify(payload)}
          )
      `

      const eventStore = yield* _.make(TestEvents.Event)

      yield* eventStore.append(newEvent!)

      const actual = yield* allEvents(eventStore)

      expect(actual).toStrictEqual([legacyEvent, newEvent])
    }).pipe(Effect.provide([Uuid.layer, TestPgClient.layer])),
  )
})

describe('on a real Postgres', { skip: process.env['SKIP_CONTAINER_TESTS'] === '1' }, () => {
  it.effect(
    "doesn't skip an event whose transaction commits after a later event",
    () =>
      Effect.gen(function* () {
        const [committedEvent, slowEvent] = sample(TestEvents.thingStarted(), 2)
        const [fastEvent] = sample(TestEvents.thingFinished(), 1)
        const sql = yield* SqlClient.SqlClient
        const eventStore = yield* _.make(TestEvents.Event)
        const slowEventAppended = yield* Deferred.make<undefined>()
        const commitSlowEvent = yield* Deferred.make<undefined>()

        yield* eventStore.append(committedEvent!)

        const slowTransaction = yield* pipe(
          eventStore.append(slowEvent!),
          Effect.andThen(Deferred.succeed(slowEventAppended, undefined)),
          Effect.andThen(Deferred.await(commitSlowEvent)),
          sql.withTransaction,
          Effect.forkScoped,
        )

        yield* Deferred.await(slowEventAppended)
        yield* eventStore.append(fastEvent!)

        const firstRead = yield* Stream.runCollect(eventStore.all)

        yield* Deferred.succeed(commitSlowEvent, undefined)
        yield* Fiber.join(slowTransaction)

        const { cursor } = yield* Effect.fromOption(Array.last(Array.flatten(firstRead)))
        const secondRead = yield* Stream.runCollect(eventStore.since(cursor))

        expect(eventsIn(firstRead)).toStrictEqual([committedEvent])
        expect(eventsIn(secondRead)).toStrictEqual([slowEvent, fastEvent])
      }).pipe(Effect.provide([Uuid.layer, RealPgClient])),
    { timeout: Duration.toMillis('1 minute') },
  )

  it.effect(
    "doesn't have a latest cursor past an event whose transaction is still open",
    () =>
      Effect.gen(function* () {
        const [committedEvent, slowEvent] = sample(TestEvents.thingStarted(), 2)
        const [fastEvent] = sample(TestEvents.thingFinished(), 1)
        const sql = yield* SqlClient.SqlClient
        const eventStore = yield* _.make(TestEvents.Event)
        const slowEventAppended = yield* Deferred.make<undefined>()
        const commitSlowEvent = yield* Deferred.make<undefined>()

        yield* eventStore.append(committedEvent!)

        const slowTransaction = yield* pipe(
          eventStore.append(slowEvent!),
          Effect.andThen(Deferred.succeed(slowEventAppended, undefined)),
          Effect.andThen(Deferred.await(commitSlowEvent)),
          sql.withTransaction,
          Effect.forkScoped,
        )

        yield* Deferred.await(slowEventAppended)
        yield* eventStore.append(fastEvent!)

        const latestCursor = yield* eventStore.latestCursor

        yield* Deferred.succeed(commitSlowEvent, undefined)
        yield* Fiber.join(slowTransaction)

        const actual = yield* Stream.runCollect(eventStore.since(latestCursor))

        expect(eventsIn(actual)).toStrictEqual([slowEvent, fastEvent])
      }).pipe(Effect.provide([Uuid.layer, RealPgClient])),
    { timeout: Duration.toMillis('1 minute') },
  )

  it.effect.each([
    [
      'appendIf',
      (eventStore: EventStore.EventStore<TestEvents.Event>, event: TestEvents.Event) =>
        eventStore.appendIf(event, {
          filter: TestEvents.EventFilter({ types: ['ThingStarted'] }),
          lastKnownPosition: Option.none(),
        }),
    ],
    [
      'append',
      (eventStore: EventStore.EventStore<TestEvents.Event>, event: TestEvents.Event) => eventStore.append(event),
    ],
  ] as const)(
    "doesn't append past a matching event from another transaction's %s",
    ([, appendFirst]) =>
      Effect.gen(function* () {
        const [firstEvent, secondEvent] = sample(TestEvents.thingStarted(), 2)
        const sql = yield* SqlClient.SqlClient
        const eventStore = yield* _.make(TestEvents.Event)
        const firstEventAppended = yield* Deferred.make<undefined>()
        const commitFirstEvent = yield* Deferred.make<undefined>()

        const firstTransaction = yield* pipe(
          appendFirst(eventStore, firstEvent!),
          Effect.andThen(Deferred.succeed(firstEventAppended, undefined)),
          Effect.andThen(Deferred.await(commitFirstEvent)),
          sql.withTransaction,
          Effect.forkScoped,
        )

        yield* Deferred.await(firstEventAppended)

        const secondAppend = yield* Effect.forkScoped(
          eventStore.appendIf(secondEvent!, {
            filter: TestEvents.EventFilter({ types: ['ThingStarted'] }),
            lastKnownPosition: Option.none(),
          }),
        )

        yield* Effect.raceFirst(
          Effect.repeat(
            sql`
              SELECT
                1
              FROM
                pg_stat_activity
              WHERE
                wait_event_type = 'Lock'
            `,
            { until: Array.isReadonlyArrayNonEmpty },
          ),
          Fiber.await(secondAppend),
        )
        yield* Deferred.succeed(commitFirstEvent, undefined)
        yield* Fiber.join(firstTransaction)

        const actual = yield* Effect.flip(Fiber.join(secondAppend))

        expect(actual).toBeInstanceOf(EventStore.NewEventsFound)
      }).pipe(Effect.provide([Uuid.layer, RealPgClient])),
    { timeout: Duration.toMillis('1 minute') },
  )

  it.effect(
    "doesn't append past an event stored under a former tag from another transaction",
    () =>
      Effect.gen(function* () {
        const [firstEvent] = sample(TestEvents.thingStarted(), 1)
        const [thingId] = sample(fc.uuid(), 1)
        const sql = yield* SqlClient.SqlClient
        const formerEventStore = yield* _.make(TestEvents.Event)
        const eventStore = yield* _.make(RenamedEvent)
        const firstEventAppended = yield* Deferred.make<undefined>()
        const commitFirstEvent = yield* Deferred.make<undefined>()

        const firstTransaction = yield* pipe(
          formerEventStore.append(firstEvent!),
          Effect.andThen(Deferred.succeed(firstEventAppended, undefined)),
          Effect.andThen(Deferred.await(commitFirstEvent)),
          sql.withTransaction,
          Effect.forkScoped,
        )

        yield* Deferred.await(firstEventAppended)

        const secondAppend = yield* Effect.forkScoped(
          eventStore.appendIf(new ThingBegan({ thingId: thingId! }), {
            filter: RenamedEventFilter({ types: ['ThingBegan'] }),
            lastKnownPosition: Option.none(),
          }),
        )

        yield* Effect.raceFirst(
          Effect.repeat(
            sql`
              SELECT
                1
              FROM
                pg_stat_activity
              WHERE
                wait_event_type = 'Lock'
            `,
            { until: Array.isReadonlyArrayNonEmpty },
          ),
          Fiber.await(secondAppend),
        )
        yield* Deferred.succeed(commitFirstEvent, undefined)
        yield* Fiber.join(firstTransaction)

        const actual = yield* Effect.flip(Fiber.join(secondAppend))

        expect(actual).toBeInstanceOf(EventStore.NewEventsFound)
      }).pipe(Effect.provide([Uuid.layer, RealPgClient])),
    { timeout: Duration.toMillis('1 minute') },
  )

  it.effect(
    "doesn't miss events written while a subscriber is handling earlier ones",
    () =>
      Effect.gen(function* () {
        const [existingEvent, newEvent] = sample(TestEvents.thingStarted(), 2)
        const eventStore = yield* _.make(TestEvents.Event)
        const cursor = yield* eventStore.latestCursor
        const received = yield* Queue.unbounded<TestEvents.Event>()
        const handling = yield* Deferred.make<undefined>()
        const finishHandling = yield* Deferred.make<undefined>()

        yield* eventStore.append(existingEvent!)

        yield* Effect.forkChild(
          Stream.runForEach(eventStore.subscribe({ after: cursor }), page =>
            Effect.gen(function* () {
              yield* Queue.offerAll(received, Array.map(page, Struct.get('event')))
              yield* Deferred.succeed(handling, undefined)
              yield* Deferred.await(finishHandling)
            }),
          ),
        )

        yield* Deferred.await(handling)
        yield* eventStore.append(newEvent!)
        yield* Deferred.succeed(finishHandling, undefined)

        const actual = yield* Queue.takeN(received, 2)

        expect(actual).toStrictEqual([existingEvent, newEvent])
      }).pipe(Effect.provide([Uuid.layer, RealPgClient])),
    { timeout: Duration.toMillis('1 minute') },
  )

  it.effect(
    'wakes up a subscriber when an event held back by an open transaction becomes visible',
    () =>
      Effect.gen(function* () {
        const [committedEvent, slowEvent] = sample(TestEvents.thingStarted(), 2)
        const [fastEvent] = sample(TestEvents.thingFinished(), 1)
        const sql = yield* SqlClient.SqlClient
        const eventStore = yield* _.make(TestEvents.Event)
        const otherEventStore = yield* _.make(TestEvents.Event)
        const cursor = yield* eventStore.latestCursor
        const slowEventAppended = yield* Deferred.make<undefined>()
        const commitSlowEvent = yield* Deferred.make<undefined>()

        yield* eventStore.append(committedEvent!)

        const received = yield* receive(eventStore.subscribe({ after: cursor }))
        yield* Queue.take(received)

        const slowTransaction = yield* pipe(
          otherEventStore.append(slowEvent!),
          Effect.andThen(Deferred.succeed(slowEventAppended, undefined)),
          Effect.andThen(Deferred.await(commitSlowEvent)),
          sql.withTransaction,
          Effect.forkScoped,
        )

        yield* Deferred.await(slowEventAppended)
        yield* otherEventStore.append(fastEvent!)
        yield* TestClock.adjust('1 second')

        const receivedWhileHeldBack = yield* Queue.size(received)

        yield* Deferred.succeed(commitSlowEvent, undefined)
        yield* Fiber.join(slowTransaction)
        yield* TestClock.adjust('1 second')

        const actual = yield* Queue.takeN(received, 2)

        expect(receivedWhileHeldBack).toStrictEqual(0)
        expect(actual).toStrictEqual([slowEvent, fastEvent])
      }).pipe(Effect.provide([Uuid.layer, RealPgClient])),
    { timeout: Duration.toMillis('1 minute') },
  )
})

const RealPgClient = Layer.unwrap(
  Effect.gen(function* () {
    const container = yield* Effect.acquireRelease(
      Effect.promise(() => new PostgreSqlContainer('pgvector/pgvector:pg17').start()),
      container => Effect.promise(() => container.stop()),
    )

    return PgClient.layer({ url: Redacted.make(container.getConnectionUri()) })
  }),
)

const rejectNewEvents = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  yield* sql.onDialectOrElse({
    pg: () =>
      Effect.andThen(
        sql`
          CREATE FUNCTION reject_new_events () RETURNS TRIGGER LANGUAGE plpgsql AS $$
          BEGIN
            RAISE EXCEPTION 'rejected';
          END
          $$
        `,
        sql`
          CREATE TRIGGER reject_new_events BEFORE INSERT ON events FOR EACH ROW
          EXECUTE FUNCTION reject_new_events ()
        `,
      ),
    orElse: () => sql`
      CREATE TRIGGER reject_new_events BEFORE INSERT ON events
      BEGIN
      SELECT
        RAISE (
          ABORT,
          'rejected'
        );

      END
    `,
  })
})

describe('formerValues', () => {
  it('accepts former values for fields that are encoded as strings', () => {
    Schema.TaggedClass<ThingRatedWithRenamedValue>()(
      'ThingRated',
      { thingId: Schema.String, rating: Schema.Literals(['great', 'bad']) },
      { formerValues: { rating: { good: 'great', poor: 'bad' } } },
    )
  })

  it('rejects former values for fields the event does not have', () => {
    Schema.TaggedClass<ThingRatedWithRenamedValue>()(
      'ThingRated',
      // @ts-expect-error there's no ratings field (reported here as no overload matches)
      { thingId: Schema.String, rating: Schema.Literals(['great', 'bad']) },
      { formerValues: { ratings: { good: 'great' } } },
    )
  })

  it('rejects current values the field cannot hold', () => {
    Schema.TaggedClass<ThingRatedWithRenamedValue>()(
      'ThingRated',
      // @ts-expect-error excellent isn't a rating (reported here as no overload matches)
      { thingId: Schema.String, rating: Schema.Literals(['great', 'bad']) },
      { formerValues: { rating: { good: 'excellent' } } },
    )
  })
})

class ThingBegan extends Schema.TaggedClass<ThingBegan>()(
  'ThingBegan',
  { thingId: Schema.String },
  { formerTags: ['ThingStarted'] },
) {}

class ThingBeganStoredAsThingStarted extends Schema.TaggedClass<ThingBeganStoredAsThingStarted>()(
  'ThingBegan',
  { thingId: Schema.String },
  { storedAs: 'ThingStarted' },
) {}

const RenamedEvent = Schema.Union([ThingBegan, TestEvents.ThingFinished])

const RenamedEventFilter = EventFilter.make(RenamedEvent)

const RenamedEventStoredAsFormerTag = Schema.Union([ThingBeganStoredAsThingStarted, TestEvents.ThingFinished])

const allEvents = (eventStore: EventStore.EventStore<TestEvents.Event>) =>
  Effect.map(Stream.runCollect(eventStore.all), eventsIn)

const receive = Effect.fnUntraced(function* <A extends AnyEvent, E, R>(pages: Stream.Stream<EventStore.Page<A>, E, R>) {
  const received = yield* Queue.unbounded<A>()

  yield* Effect.forkChild(
    Stream.runForEach(pages, page => Queue.offerAll(received, Array.map(page, Struct.get('event')))),
  )

  return received
})

const eventsIn = <A extends AnyEvent>(pages: ReadonlyArray<EventStore.Page<A>>) =>
  Array.flatMap(pages, Array.map(Struct.get('event')))

class ThingRatedWithRenamedValue extends Schema.TaggedClass<ThingRatedWithRenamedValue>()(
  'ThingRated',
  { thingId: Schema.String, rating: Schema.Literals(['great', 'bad']) },
  { formerValues: { rating: { good: 'great' } } },
) {}

const RenamedValueEvent = Schema.Union([ThingRatedWithRenamedValue, TestEvents.ThingFinished])

const RenamedValueEventFilter = EventFilter.make(RenamedValueEvent)
