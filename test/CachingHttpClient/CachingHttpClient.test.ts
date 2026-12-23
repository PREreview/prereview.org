import { Duration, Effect, Fiber, Layer, Logger, type LogLevel, pipe, Queue, References, Result } from 'effect'
import { HttpClient, type HttpClientError, HttpClientRequest, HttpClientResponse } from 'effect/http'
import { TestClock } from 'effect/testing'
import * as _ from '../../src/CachingHttpClient/index.ts'
import { InternalHttpCacheFailure } from '../../src/CachingHttpClient/index.ts'
import * as StatusCodes from '../../src/StatusCodes.ts'
import * as fc from '../fc.ts'
import { beforeEach, describe, expect, it } from '../vitest.ts'

const stubbedClient = (
  response: HttpClientResponse.HttpClientResponse,
  responseDuration: Duration.Input = 0,
): HttpClient.HttpClient =>
  HttpClient.makeWith<never, never, HttpClientError.HttpClientError, never>(
    () => Effect.succeed(response).pipe(Effect.delay(responseDuration)),
    Effect.succeed,
  )

const stubbedFailingClient = (
  error: HttpClientError.HttpClientError,
): HttpClient.HttpClient.With<HttpClientError.HttpClientError> =>
  HttpClient.makeWith(() => Effect.fail(error), Effect.succeed)

const shouldNotBeCalledHttpClient: HttpClient.HttpClient.With<HttpClientError.HttpClientError> = HttpClient.makeWith(
  () => {
    throw new Error('should not make any http requests with HttpClient')
  },
  Effect.succeed,
)

const redirectStatuses = [
  StatusCodes.MovedPermanently,
  StatusCodes.Found,
  StatusCodes.SeeOther,
  StatusCodes.TemporaryRedirect,
  StatusCodes.PermanentRedirect,
] as const

const emptyQueue = Layer.effect(_.RevalidationQueue, Queue.bounded(0))

describe('there is no cache entry', () => {
  describe('the request succeeds', () => {
    it.effect.prop(
      'able to cache it',
      [
        fc.httpClientResponse({
          request: fc.httpClientRequest({ method: fc.constant('GET') }),
          status: fc.constant(StatusCodes.OK),
        }),
        fc.durationInput(),
      ],
      ([response, timeToStale]) =>
        Effect.gen(function* () {
          const cache = new Map()
          const client = yield* pipe(
            _.CachingHttpClient({ timeToStale }),
            Effect.provideService(HttpClient.HttpClient, stubbedClient(response)),
            Effect.provide(_.layerInMemory(cache)),
          )

          const actualResponse = yield* client.execute(response.request)
          yield* Effect.yieldNow
          expect(actualResponse).toStrictEqual(response)
          expect(cache.size).toBe(1)
        }).pipe(Effect.provide(emptyQueue)),
    )

    it.effect.prop(
      "doesn't wait for it to be cached",
      [
        fc.httpClientResponse({
          request: fc.httpClientRequest({ method: fc.constant('GET') }),
          status: fc.constant(StatusCodes.OK),
        }),
        fc.durationInput(),
      ],
      ([response, timeToStale]) =>
        Effect.gen(function* () {
          const client = yield* pipe(
            _.CachingHttpClient({ timeToStale }),
            Effect.provideService(HttpClient.HttpClient, stubbedClient(response)),
            Effect.provide(
              Layer.mock(_.HttpCache, {
                get: () => Effect.succeedNone,
                set: () => Effect.never,
              }),
            ),
          )

          const actualResponse = yield* client.execute(response.request)

          expect(actualResponse).toStrictEqual(response)
        }).pipe(Effect.provide(emptyQueue)),
    )

    it.effect.prop(
      'the caller stops waiting',
      [
        fc.httpClientResponse({
          request: fc.httpClientRequest({ method: fc.constant('GET') }),
          status: fc.constant(StatusCodes.OK),
        }),
        fc.durationInput(),
      ],
      ([response, timeToStale]) =>
        Effect.gen(function* () {
          const cache = new Map()
          const client = yield* pipe(
            _.CachingHttpClient({ timeToStale }),
            Effect.provideService(HttpClient.HttpClient, stubbedClient(response, '1 second')),
            Effect.provide(_.layerInMemory(cache)),
          )

          const fiber = yield* Effect.forkChild(client.execute(response.request))
          yield* TestClock.adjust('500 millis')
          yield* Fiber.interrupt(fiber)
          yield* TestClock.adjust('500 millis')

          expect(cache.size).toBe(1)
        }).pipe(Effect.provide(emptyQueue)),
    )

    it.effect.prop(
      'not able to cache it',
      [fc.httpClientResponse(), fc.error(), fc.durationInput()],
      ([response, error, timeToStale]) =>
        Effect.gen(function* () {
          const client = yield* pipe(
            _.CachingHttpClient({ timeToStale }),
            Effect.provideService(HttpClient.HttpClient, stubbedClient(response)),
            Effect.provideService(_.HttpCache, {
              get: () => Effect.succeedNone,
              set: () => new InternalHttpCacheFailure({ cause: error }),
              delete: () => Effect.void,
            }),
          )
          const actualResponse = yield* client.execute(response.request)
          expect(actualResponse).toStrictEqual(response)
        }).pipe(Effect.provide(emptyQueue)),
    )
  })

  describe('the request is not found', () => {
    it.effect.prop(
      'when asked to, it caches it',
      [
        fc.httpClientResponse({
          request: fc.httpClientRequest({ method: fc.constant('GET') }),
          status: fc.constantFrom(StatusCodes.NotFound, StatusCodes.Gone),
        }),
        fc.durationInput(),
        fc.durationInput(),
      ],
      ([response, timeToStale, timeToStaleWhenNotFound]) =>
        Effect.gen(function* () {
          const cache = new Map()
          const client = yield* pipe(
            _.CachingHttpClient({ timeToStale, timeToStaleWhenNotFound }),
            Effect.provideService(HttpClient.HttpClient, stubbedClient(response)),
            Effect.provide(_.layerInMemory(cache)),
          )

          const actualResponse = yield* client.execute(response.request)
          yield* Effect.yieldNow
          expect(actualResponse).toStrictEqual(response)
          expect(cache.size).toBe(1)
        }).pipe(Effect.provide(emptyQueue)),
    )

    it.effect.prop(
      "when not asked to, it doesn't cache it",
      [
        fc.httpClientResponse({
          request: fc.httpClientRequest({ method: fc.constant('GET') }),
          status: fc.constantFrom(StatusCodes.NotFound, StatusCodes.Gone),
        }),
        fc.durationInput(),
      ],
      ([response, timeToStale]) =>
        Effect.gen(function* () {
          const cache = new Map()
          const client = yield* pipe(
            _.CachingHttpClient({ timeToStale }),
            Effect.provideService(HttpClient.HttpClient, stubbedClient(response)),
            Effect.provide(_.layerInMemory(cache)),
          )

          const actualResponse = yield* client.execute(response.request)
          yield* Effect.yieldNow
          expect(actualResponse).toStrictEqual(response)
          expect(cache.size).toBe(0)
        }).pipe(Effect.provide(emptyQueue)),
    )
  })

  describe('the request is redirected', () => {
    it.effect.prop(
      'when asked to, it caches it',
      [
        fc.httpClientResponse({
          request: fc.httpClientRequest({ method: fc.constant('GET') }),
          status: fc.constantFrom(...redirectStatuses),
        }),
        fc.durationInput(),
        fc.durationInput(),
      ],
      ([response, timeToStale, timeToStaleWhenRedirected]) =>
        Effect.gen(function* () {
          const cache = new Map()
          const client = yield* pipe(
            _.CachingHttpClient({ timeToStale, timeToStaleWhenRedirected }),
            Effect.provideService(HttpClient.HttpClient, stubbedClient(response)),
            Effect.provide(_.layerInMemory(cache)),
          )

          const actualResponse = yield* client.execute(response.request)
          yield* Effect.yieldNow
          expect(actualResponse).toStrictEqual(response)
          expect(cache.size).toBe(1)
        }).pipe(Effect.provide(emptyQueue)),
    )

    it.effect.prop(
      "when not asked to, it doesn't cache it",
      [
        fc.httpClientResponse({
          request: fc.httpClientRequest({ method: fc.constant('GET') }),
          status: fc.constantFrom(...redirectStatuses),
        }),
        fc.durationInput(),
      ],
      ([response, timeToStale]) =>
        Effect.gen(function* () {
          const cache = new Map()
          const client = yield* pipe(
            _.CachingHttpClient({ timeToStale }),
            Effect.provideService(HttpClient.HttpClient, stubbedClient(response)),
            Effect.provide(_.layerInMemory(cache)),
          )

          const actualResponse = yield* client.execute(response.request)
          yield* Effect.yieldNow
          expect(actualResponse).toStrictEqual(response)
          expect(cache.size).toBe(0)
        }).pipe(Effect.provide(emptyQueue)),
    )
  })

  describe('the request fails', () => {
    it.effect.prop(
      'with a timeout',
      [fc.httpClientResponse({ request: fc.httpClientRequest({ method: fc.constant('GET') }) }), fc.durationInput()],
      ([response, timeToStale]) =>
        Effect.gen(function* () {
          const cache = new Map()
          const client = yield* pipe(
            _.CachingHttpClient({ timeToStale }),
            Effect.provideService(HttpClient.HttpClient, stubbedClient(response, '3 seconds')),
            Effect.provide(_.layerInMemory(cache)),
          )

          const fiber = yield* pipe(client.execute(response.request), Effect.result, Effect.forkChild)
          yield* TestClock.adjust('3 seconds')
          const actualResponse = yield* Fiber.join(fiber)

          expect(actualResponse).toStrictEqual(Result.fail(expect.objectContaining({ _tag: 'HttpClientError' })))
          expect(cache.size).toBe(0)
        }).pipe(Effect.provide(emptyQueue)),
    )

    it.effect.prop(
      'with a network error',
      [
        fc.httpClientRequest({ method: fc.constant('GET') }),
        fc.durationInput(),
        fc.httpClientRequestError({ reason: fc.constant('Transport') }),
      ],
      ([request, timeToStale, error]) =>
        Effect.gen(function* () {
          const cache = new Map()
          const client = yield* pipe(
            _.CachingHttpClient({ timeToStale }),
            Effect.provideService(HttpClient.HttpClient, stubbedFailingClient(error)),
            Effect.provide(_.layerInMemory(cache)),
          )

          const actualResponse = yield* Effect.result(client.execute(request))

          expect(actualResponse).toStrictEqual(Result.fail(error))
          expect(cache.size).toBe(0)
        }).pipe(Effect.provide(emptyQueue)),
    )

    it.effect.prop(
      'with a response that does not have a 200 status code',
      [
        fc.httpClientResponse({ status: fc.statusCode().filter(status => status !== StatusCodes.OK) }),
        fc.durationInput(),
      ],
      ([response, timeToStale]) =>
        Effect.gen(function* () {
          const cache = new Map()
          const client = yield* pipe(
            _.CachingHttpClient({ timeToStale }),
            Effect.provideService(HttpClient.HttpClient, stubbedClient(response)),
            Effect.provide(_.layerInMemory(cache)),
          )

          const actualResponse = yield* client.execute(response.request)

          expect(actualResponse).toStrictEqual(response)
          expect(cache.size).toBe(0)
        }).pipe(Effect.provide(emptyQueue)),
    )
  })
})

describe('there is a cache entry', { concurrent: false }, () => {
  const timeToStale = '10 seconds'
  const url = new URL('https://example.com')
  const originalResponse = HttpClientResponse.fromWeb(
    HttpClientRequest.get(url),
    new Response('original response body', { headers: [['foo', 'bar']] }),
  )
  const newResponse = HttpClientResponse.fromWeb(
    HttpClientRequest.get(url),
    new Response('new response body', { headers: [['foo', 'bar']] }),
  )

  let cache: Map<string, _.CacheValue>

  beforeEach(() =>
    Effect.gen(function* () {
      cache = new Map()
      const clientToPopulateCache = yield* pipe(
        _.CachingHttpClient({ timeToStale }),
        Effect.provideService(HttpClient.HttpClient, stubbedClient(originalResponse)),
        Effect.provide(_.layerInMemory(cache)),
      )
      yield* clientToPopulateCache.get(url)
      yield* Effect.yieldNow
    }).pipe(Effect.provide(emptyQueue), Effect.provide(TestClock.layer()), Effect.runPromise),
  )

  describe('the cached response is fresh', () => {
    it.effect('the cached response is returned without making any requests', () =>
      Effect.gen(function* () {
        const client = yield* pipe(
          _.CachingHttpClient({ timeToStale }),
          Effect.provideService(HttpClient.HttpClient, shouldNotBeCalledHttpClient),
          Effect.provide(_.layerInMemory(cache)),
        )
        const responseFromFreshCache = yield* client.get(url)

        expect(responseFromFreshCache.status).toStrictEqual(originalResponse.status)
        expect(responseFromFreshCache.headers).toStrictEqual(originalResponse.headers)
        expect(yield* responseFromFreshCache.text).toStrictEqual(yield* originalResponse.text)
      }).pipe(Effect.provide(emptyQueue)),
    )
  })

  describe('the cached response is stale', () => {
    it.effect.prop(
      'the cached response is returned immediately',
      [fc.httpClientRequest({ method: fc.constant('GET'), url: fc.constant(url) })],
      ([request]) =>
        Effect.gen(function* () {
          const client = yield* pipe(
            _.CachingHttpClient({ timeToStale }),
            Effect.provideService(HttpClient.HttpClient, shouldNotBeCalledHttpClient),
            Effect.provide(_.layerInMemory(cache)),
          )

          yield* TestClock.adjust(Duration.sum(Duration.fromInputUnsafe(timeToStale), Duration.seconds(2)))
          const responseFromStaleCache = yield* client.execute(request)

          expect(responseFromStaleCache.status).toStrictEqual(originalResponse.status)
          expect(responseFromStaleCache.headers).toStrictEqual(originalResponse.headers)
          expect(yield* responseFromStaleCache.text).toStrictEqual(yield* originalResponse.text)
        }).pipe(Effect.provide(_.layerRevalidationQueue)),
    )

    describe('cached response can be revalidated', () => {
      describe('able to cache it', () => {
        it.effect.prop(
          'updates the cached value',
          [fc.httpClientRequest({ method: fc.constant('GET'), url: fc.constant(url) })],
          ([request]) =>
            Effect.gen(function* () {
              yield* pipe(
                Layer.launch(_.layerRevalidationWorker),
                Effect.provide(_.layerInMemory(cache)),
                Effect.forkChild,
              )

              const client = yield* pipe(
                _.CachingHttpClient({ timeToStale }),
                Effect.provideService(HttpClient.HttpClient, stubbedClient(newResponse)),
                Effect.provide(_.layerInMemory(cache)),
              )

              yield* TestClock.adjust(Duration.sum(Duration.fromInputUnsafe(timeToStale), Duration.seconds(2)))
              yield* client.execute(request)
              yield* TestClock.adjust('1 seconds')
              const responseFromCacheFollowingServingOfStaleEntry = yield* client.execute(request)

              expect(responseFromCacheFollowingServingOfStaleEntry.status).toStrictEqual(newResponse.status)
              expect(responseFromCacheFollowingServingOfStaleEntry.headers).toStrictEqual(newResponse.headers)
              expect(yield* responseFromCacheFollowingServingOfStaleEntry.text).toStrictEqual(yield* newResponse.text)
            }).pipe(Effect.provide(_.layerRevalidationQueue)),
        )
      })

      describe('not able to cache it', () => {
        it.effect.prop(
          'ignores the failure',
          [fc.httpClientRequest({ method: fc.constant('GET'), url: fc.constant(url) })],
          ([request]) =>
            Effect.gen(function* () {
              cache.set = () => {
                throw new Error('failed to set cache value')
              }

              yield* pipe(
                Layer.launch(_.layerRevalidationWorker),
                Effect.provide(_.layerInMemory(cache)),
                Effect.forkChild,
              )

              const client = yield* pipe(
                _.CachingHttpClient({ timeToStale }),
                Effect.provideService(HttpClient.HttpClient, stubbedClient(newResponse)),
                Effect.provide(_.layerInMemory(cache)),
              )

              yield* TestClock.adjust(Duration.sum(Duration.fromInputUnsafe(timeToStale), Duration.seconds(2)))
              const responseFromStaleCache = yield* client.execute(request).pipe(Effect.result)
              yield* TestClock.adjust('1 seconds')
              const responseFromCacheFollowingServingOfStaleEntry = yield* client.execute(request)

              expect(responseFromStaleCache).toStrictEqual(Result.succeed(expect.anything()))
              expect(yield* responseFromCacheFollowingServingOfStaleEntry.text).toStrictEqual(
                yield* originalResponse.text,
              )
            }).pipe(Effect.provide(_.layerRevalidationQueue)),
        )
      })
    })

    describe('cached response is now not found', () => {
      it.effect.each([StatusCodes.NotFound, StatusCodes.Gone])(
        'when asked to, it caches the not-found response (%i)',
        status =>
          Effect.gen(function* () {
            const notFoundResponse = HttpClientResponse.fromWeb(
              HttpClientRequest.get(url),
              new Response('not found', { status }),
            )

            yield* pipe(
              Layer.launch(_.layerRevalidationWorker),
              Effect.provide(_.layerInMemory(cache)),
              Effect.forkChild,
            )

            const client = yield* pipe(
              _.CachingHttpClient({ timeToStale, timeToStaleWhenNotFound: '1 hour' }),
              Effect.provideService(HttpClient.HttpClient, stubbedClient(notFoundResponse)),
              Effect.provide(_.layerInMemory(cache)),
            )

            yield* TestClock.adjust(Duration.sum(Duration.fromInputUnsafe(timeToStale), Duration.seconds(2)))
            yield* client.execute(HttpClientRequest.get(url))
            yield* TestClock.adjust('1 seconds')

            const clientWithoutRequests = yield* pipe(
              _.CachingHttpClient({ timeToStale, timeToStaleWhenNotFound: '1 hour' }),
              Effect.provideService(HttpClient.HttpClient, shouldNotBeCalledHttpClient),
              Effect.provide(_.layerInMemory(cache)),
            )
            const responseFromCache = yield* clientWithoutRequests.get(url)

            expect(responseFromCache.status).toStrictEqual(status)
            expect(yield* responseFromCache.text).toStrictEqual('not found')
          }).pipe(Effect.provide(_.layerRevalidationQueue)),
      )
    })

    describe('cached response is now redirected', () => {
      it.effect.each(redirectStatuses)('when asked to, it caches the redirect (%i)', status =>
        Effect.gen(function* () {
          const redirectResponse = HttpClientResponse.fromWeb(
            HttpClientRequest.get(url),
            new Response(null, { status, headers: { Location: 'http://example.com/elsewhere' } }),
          )

          yield* pipe(Layer.launch(_.layerRevalidationWorker), Effect.provide(_.layerInMemory(cache)), Effect.forkChild)

          const client = yield* pipe(
            _.CachingHttpClient({ timeToStale, timeToStaleWhenRedirected: '1 hour' }),
            Effect.provideService(HttpClient.HttpClient, stubbedClient(redirectResponse)),
            Effect.provide(_.layerInMemory(cache)),
          )

          yield* TestClock.adjust(Duration.sum(Duration.fromInputUnsafe(timeToStale), Duration.seconds(2)))
          yield* client.execute(HttpClientRequest.get(url))
          yield* TestClock.adjust('1 seconds')

          const clientWithoutRequests = yield* pipe(
            _.CachingHttpClient({ timeToStale, timeToStaleWhenRedirected: '1 hour' }),
            Effect.provideService(HttpClient.HttpClient, shouldNotBeCalledHttpClient),
            Effect.provide(_.layerInMemory(cache)),
          )
          const responseFromCache = yield* clientWithoutRequests.get(url)

          expect(responseFromCache.status).toStrictEqual(status)
          expect(responseFromCache.headers['location']).toStrictEqual('http://example.com/elsewhere')
        }).pipe(Effect.provide(_.layerRevalidationQueue)),
      )
    })

    describe('cached response needs to be deleted', () => {
      describe('able to delete it', () => {
        it.effect.prop(
          'deletes the cached value',
          [
            fc.httpClientRequest({ method: fc.constant('GET'), url: fc.constant(url) }),
            fc.constantFrom(StatusCodes.NotFound, StatusCodes.Gone),
          ],
          ([request, status]) =>
            Effect.gen(function* () {
              const newResponse = HttpClientResponse.fromWeb(
                HttpClientRequest.get(url),
                new Response('new response body', { headers: [['foo', 'bar']], status }),
              )

              yield* pipe(
                Layer.launch(_.layerRevalidationWorker),
                Effect.provide(_.layerInMemory(cache)),
                Effect.forkChild,
              )

              const client = yield* pipe(
                _.CachingHttpClient({ timeToStale }),
                Effect.provideService(HttpClient.HttpClient, stubbedClient(newResponse)),
                Effect.provide(_.layerInMemory(cache)),
              )

              yield* TestClock.adjust(Duration.sum(Duration.fromInputUnsafe(timeToStale), Duration.seconds(2)))
              yield* client.execute(request)
              yield* TestClock.adjust('1 seconds')

              const responseFromCacheFollowingServingOfStaleEntry = yield* client.execute(request)

              expect(responseFromCacheFollowingServingOfStaleEntry).toStrictEqual(newResponse)
            }).pipe(Effect.provide(_.layerRevalidationQueue)),
        )
      })

      describe('not able to delete it', () => {
        it.effect.prop(
          'ignores the failure',
          [
            fc.httpClientRequest({ method: fc.constant('GET'), url: fc.constant(url) }),
            fc.constantFrom(StatusCodes.NotFound, StatusCodes.Gone),
          ],
          ([request, status]) =>
            Effect.gen(function* () {
              const newResponse = HttpClientResponse.fromWeb(
                HttpClientRequest.get(url),
                new Response('new response body', { headers: [['foo', 'bar']], status }),
              )

              cache.delete = () => {
                throw new Error('failed to delete cache value')
              }

              yield* pipe(
                Layer.launch(_.layerRevalidationWorker),
                Effect.provide(_.layerInMemory(cache)),
                Effect.forkChild,
              )

              const client = yield* pipe(
                _.CachingHttpClient({ timeToStale }),
                Effect.provideService(HttpClient.HttpClient, stubbedClient(newResponse)),
                Effect.provide(_.layerInMemory(cache)),
              )

              yield* TestClock.adjust(Duration.sum(Duration.fromInputUnsafe(timeToStale), Duration.seconds(2)))
              const responseFromStaleCache = yield* client.execute(request).pipe(Effect.result)
              yield* TestClock.adjust('1 seconds')
              const responseFromCacheFollowingServingOfStaleEntry = yield* client.execute(request)

              expect(responseFromStaleCache).toStrictEqual(Result.succeed(expect.anything()))
              expect(yield* responseFromCacheFollowingServingOfStaleEntry.text).toStrictEqual(
                yield* originalResponse.text,
              )
            }).pipe(Effect.provide(_.layerRevalidationQueue)),
        )
      })
    })

    describe("cached response can't be revalidated", () => {
      describe('when no response is received', () => {
        it.effect.prop(
          'ignores the failure',
          [fc.httpClientRequestError({ reason: fc.constant('Transport') })],
          ([error]) =>
            Effect.gen(function* () {
              yield* pipe(
                Layer.launch(_.layerRevalidationWorker),
                Effect.provide(_.layerInMemory(cache)),
                Effect.forkChild,
              )

              const client = yield* pipe(
                _.CachingHttpClient({ timeToStale }),
                Effect.provideService(HttpClient.HttpClient, stubbedFailingClient(error)),
                Effect.provide(_.layerInMemory(cache)),
              )

              yield* TestClock.adjust(Duration.sum(Duration.fromInputUnsafe(timeToStale), Duration.seconds(2)))
              const responseFromStaleCache = yield* client.get(url).pipe(Effect.result)
              yield* TestClock.adjust('1 seconds')
              const responseFromCacheFollowingServingOfStaleEntry = yield* client.get(url)

              expect(responseFromStaleCache).toStrictEqual(Result.succeed(expect.anything()))
              expect(yield* responseFromCacheFollowingServingOfStaleEntry.text).toStrictEqual(
                yield* originalResponse.text,
              )
            }).pipe(Effect.provide(_.layerRevalidationQueue)),
        )
      })

      describe('with a response that does not have an expected status code', () => {
        it.effect.prop(
          'ignores the failure',
          [
            fc.httpClientResponse({
              request: fc.httpClientRequest({ method: fc.constant('GET'), url: fc.constant(url) }),
              status: fc
                .statusCode()
                .filter(status => ![StatusCodes.OK, StatusCodes.NotFound, StatusCodes.Gone].includes(status as number)),
            }),
          ],
          ([response]) =>
            Effect.gen(function* () {
              yield* pipe(
                Layer.launch(_.layerRevalidationWorker),
                Effect.provide(_.layerInMemory(cache)),
                Effect.forkChild,
              )

              const client = yield* pipe(
                _.CachingHttpClient({ timeToStale }),
                Effect.provideService(HttpClient.HttpClient, stubbedClient(response)),
                Effect.provide(_.layerInMemory(cache)),
              )

              yield* TestClock.adjust(Duration.sum(Duration.fromInputUnsafe(timeToStale), Duration.seconds(2)))
              const responseFromStaleCache = yield* client.get(url).pipe(Effect.result)
              yield* TestClock.adjust('1 seconds')
              const responseFromCacheFollowingServingOfStaleEntry = yield* client.execute(response.request)

              expect(responseFromStaleCache).toStrictEqual(Result.succeed(expect.anything()))
              expect(yield* responseFromCacheFollowingServingOfStaleEntry.text).toStrictEqual(
                yield* originalResponse.text,
              )
            }).pipe(Effect.provide(_.layerRevalidationQueue)),
        )
      })
    })
  })

  describe('a fresh response is required', () => {
    it.effect('when the cached response is fresh, it makes the request and caches it', () =>
      Effect.gen(function* () {
        const client = yield* pipe(
          _.CachingHttpClient({ timeToStale }),
          Effect.provideService(HttpClient.HttpClient, stubbedClient(newResponse)),
          Effect.provide(_.layerInMemory(cache)),
        )
        const response = yield* pipe(client.get(url), Effect.provideService(_.RequireFreshResponse, true))
        yield* Effect.yieldNow

        const clientReadingCache = yield* pipe(
          _.CachingHttpClient({ timeToStale }),
          Effect.provideService(HttpClient.HttpClient, shouldNotBeCalledHttpClient),
          Effect.provide(_.layerInMemory(cache)),
        )
        const cachedResponse = yield* clientReadingCache.get(url)

        expect(response).toStrictEqual(newResponse)
        expect(yield* cachedResponse.text).toStrictEqual(yield* newResponse.text)
      }).pipe(Effect.provide(emptyQueue)),
    )

    it.effect('when the cached response is stale, it makes the request straight away', () =>
      Effect.gen(function* () {
        const client = yield* pipe(
          _.CachingHttpClient({ timeToStale }),
          Effect.provideService(HttpClient.HttpClient, stubbedClient(newResponse)),
          Effect.provide(_.layerInMemory(cache)),
        )

        yield* TestClock.adjust(Duration.sum(Duration.fromInputUnsafe(timeToStale), Duration.seconds(2)))
        const response = yield* pipe(client.get(url), Effect.provideService(_.RequireFreshResponse, true))

        expect(response).toStrictEqual(newResponse)
      }).pipe(Effect.provide(emptyQueue)),
    )
  })
})

describe('there is a cached not-found response', { concurrent: false }, () => {
  const timeToStale = '1 day'
  const timeToStaleWhenNotFound = '10 seconds'
  const url = new URL('https://example.com')
  const notFoundResponse = HttpClientResponse.fromWeb(
    HttpClientRequest.get(url),
    new Response('not found', { status: StatusCodes.NotFound }),
  )
  const newResponse = HttpClientResponse.fromWeb(HttpClientRequest.get(url), new Response('new response body'))

  let cache: Map<string, _.CacheValue>

  beforeEach(() =>
    Effect.gen(function* () {
      cache = new Map()
      const clientToPopulateCache = yield* pipe(
        _.CachingHttpClient({ timeToStale, timeToStaleWhenNotFound }),
        Effect.provideService(HttpClient.HttpClient, stubbedClient(notFoundResponse)),
        Effect.provide(_.layerInMemory(cache)),
      )
      yield* clientToPopulateCache.get(url)
      yield* Effect.yieldNow
    }).pipe(Effect.provide(emptyQueue), Effect.provide(TestClock.layer()), Effect.runPromise),
  )

  it.effect('when fresh, it is returned without making any requests', () =>
    Effect.gen(function* () {
      const client = yield* pipe(
        _.CachingHttpClient({ timeToStale, timeToStaleWhenNotFound }),
        Effect.provideService(HttpClient.HttpClient, shouldNotBeCalledHttpClient),
        Effect.provide(_.layerInMemory(cache)),
      )
      const response = yield* client.get(url)

      expect(response.status).toStrictEqual(StatusCodes.NotFound)
      expect(yield* response.text).toStrictEqual('not found')
    }).pipe(Effect.provide(emptyQueue)),
  )

  it.effect('when stale, it makes the request straight away', () =>
    Effect.gen(function* () {
      const client = yield* pipe(
        _.CachingHttpClient({ timeToStale, timeToStaleWhenNotFound }),
        Effect.provideService(HttpClient.HttpClient, stubbedClient(newResponse)),
        Effect.provide(_.layerInMemory(cache)),
      )

      yield* TestClock.adjust(Duration.sum(Duration.fromInputUnsafe(timeToStaleWhenNotFound), Duration.seconds(2)))
      const response = yield* client.get(url)

      expect(response).toStrictEqual(newResponse)
    }).pipe(Effect.provide(emptyQueue)),
  )
})

describe('getting from the cache fails', () => {
  it.effect.prop(
    'makes the real request',
    [fc.httpClientResponse(), fc.durationInput(), fc.anything()],
    ([response, timeToStale, error]) =>
      Effect.gen(function* () {
        const client = yield* pipe(
          _.CachingHttpClient({ timeToStale }),
          Effect.provideService(HttpClient.HttpClient, stubbedClient(response)),
          Effect.provide(
            Layer.mock(_.HttpCache, {
              get: () => new InternalHttpCacheFailure({ cause: error }),
              set: () => Effect.void,
            }),
          ),
        )
        const actualResponse = yield* client.execute(response.request)

        expect(actualResponse).toStrictEqual(response)
      }).pipe(Effect.provide(emptyQueue)),
  )

  it.effect.prop(
    'logs a warning with the URL',
    [fc.httpClientResponse({ request: fc.httpClientRequest({ method: fc.constant('GET') }) }), fc.anything()],
    ([response, error]) =>
      Effect.gen(function* () {
        const logs: Array<{
          logLevel: LogLevel.LogLevel
          message: unknown
          annotations: Readonly<Record<string, unknown>>
        }> = []
        const capturingLogger = Logger.make(({ logLevel, message, fiber }) => {
          logs.push({ logLevel, message, annotations: fiber.getRef(References.CurrentLogAnnotations) })
        })

        const client = yield* pipe(
          _.CachingHttpClient({ timeToStale: '1 day' }),
          Effect.provideService(HttpClient.HttpClient, stubbedClient(response)),
          Effect.provide(
            Layer.mock(_.HttpCache, {
              get: () => new InternalHttpCacheFailure({ cause: error }),
              set: () => Effect.void,
            }),
          ),
        )
        yield* client.execute(response.request).pipe(Effect.provide(Logger.layer([capturingLogger])))

        expect(logs).toContainEqual({
          logLevel: 'Warn',
          message: ['Failed to read from the HttpCache'],
          annotations: expect.objectContaining({
            url: response.request.url,
            error: new InternalHttpCacheFailure({ cause: error }),
          }),
        })
      }).pipe(Effect.provide(emptyQueue)),
  )
})

describe('with a no-store GET request', () => {
  it.effect.prop(
    'does not interact with cache',
    [
      fc.httpClientResponse({
        request: fc.httpClientRequest({
          method: fc.constant('GET'),
          headers: fc.headers(fc.constant({ 'Cache-Control': 'no-store' })),
        }),
      }),
      fc.statusCode(),
      fc.durationInput(),
    ],
    ([response, timeToStale]) =>
      Effect.gen(function* () {
        const client = yield* pipe(
          _.CachingHttpClient({ timeToStale }),
          Effect.provideService(HttpClient.HttpClient, stubbedClient(response)),
          Effect.provide(Layer.mock(_.HttpCache, {})),
        )
        const actualResponse = yield* client.execute(response.request)

        expect(actualResponse).toStrictEqual(response)
      }).pipe(Effect.provide(emptyQueue)),
  )
})

describe('with a non-GET request', () => {
  it.effect.prop(
    'does not interact with cache',
    [
      fc.httpClientResponse({
        request: fc.httpClientRequest({ method: fc.requestMethod().filter(method => method !== 'GET') }),
      }),
      fc.statusCode(),
      fc.durationInput(),
    ],
    ([response, timeToStale]) =>
      Effect.gen(function* () {
        const client = yield* pipe(
          _.CachingHttpClient({ timeToStale }),
          Effect.provideService(HttpClient.HttpClient, stubbedClient(response)),
          Effect.provide(Layer.mock(_.HttpCache, {})),
        )
        const actualResponse = yield* client.execute(response.request)

        expect(actualResponse).toStrictEqual(response)
      }).pipe(Effect.provide(emptyQueue)),
  )
})
