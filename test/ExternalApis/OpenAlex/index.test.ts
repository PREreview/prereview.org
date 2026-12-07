import { Effect, Fiber, Layer, pipe } from 'effect'
import { HttpClient, HttpClientError, HttpClientResponse } from 'effect/http'
import { RateLimiter } from 'effect/persistence'
import { TestClock } from 'effect/testing'
import * as _ from '../../../src/ExternalApis/OpenAlex/index.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import { describe, expect, it } from '../../vitest.ts'

describe('layerRateLimitedHttpClient', () => {
  describe('with a text request', () => {
    it.effect('sends one request per second', () =>
      Effect.gen(function* () {
        let requests = 0

        const fiber = yield* pipe(
          Effect.all(
            Array.from({ length: 3 }, () => HttpClient.get('https://api.openalex.org/text/topics')),
            {
              concurrency: 'unbounded',
            },
          ),
          Effect.provide(rateLimitedHttpClient(StatusCodes.OK, () => requests++)),
          Effect.forkChild,
        )

        yield* TestClock.adjust('0 seconds')
        expect(requests).toBe(1)

        yield* TestClock.adjust('1 second')
        expect(requests).toBe(2)

        yield* TestClock.adjust('1 second')
        expect(requests).toBe(3)

        yield* Fiber.join(fiber)
      }),
    )

    it.effect('when always rate limited, it gives up', () =>
      Effect.gen(function* () {
        let requests = 0

        const fiber = yield* pipe(
          HttpClient.get('https://api.openalex.org/text/topics'),
          Effect.provide(rateLimitedHttpClient(StatusCodes.TooManyRequests, () => requests++)),
          Effect.forkChild,
        )
        yield* TestClock.adjust('1 minute')
        const actual = yield* Fiber.join(fiber)

        expect(actual.status).toStrictEqual(StatusCodes.TooManyRequests)
        expect(requests).toBe(4)
      }),
    )

    it.effect('when the rate limiter fails, it fails with an HTTP client error', () =>
      Effect.gen(function* () {
        const actual = yield* pipe(
          HttpClient.get('https://api.openalex.org/text/topics'),
          Effect.provide(
            pipe(
              _.layerRateLimitedHttpClient,
              Layer.provide([
                Layer.succeed(
                  HttpClient.HttpClient,
                  HttpClient.make(request => Effect.succeed(HttpClientResponse.fromWeb(request, new Response()))),
                ),
                Layer.provide(
                  RateLimiter.layer,
                  Layer.mock(RateLimiter.RateLimiterStore, {
                    tokenBucket: () =>
                      Effect.fail(
                        new RateLimiter.RateLimiterError({
                          reason: new RateLimiter.RateLimitStoreError({ message: 'Store is unavailable' }),
                        }),
                      ),
                  }),
                ),
              ]),
            ),
          ),
          Effect.flip,
        )

        expect(actual).toBeInstanceOf(HttpClientError.HttpClientError)
      }),
    )
  })

  describe('with another request', () => {
    it.effect("doesn't limit requests", () =>
      Effect.gen(function* () {
        let requests = 0

        const fiber = yield* pipe(
          Effect.all(
            Array.from({ length: 3 }, () => HttpClient.get('https://api.openalex.org/works/W4323049128')),
            { concurrency: 'unbounded' },
          ),
          Effect.provide(rateLimitedHttpClient(StatusCodes.OK, () => requests++)),
          Effect.forkChild,
        )

        yield* TestClock.adjust('0 seconds')
        expect(requests).toBe(3)

        yield* Fiber.join(fiber)
      }),
    )

    it.effect("doesn't retry when rate limited", () =>
      Effect.gen(function* () {
        let requests = 0

        const fiber = yield* pipe(
          HttpClient.get('https://api.openalex.org/works/W4323049128'),
          Effect.provide(rateLimitedHttpClient(StatusCodes.TooManyRequests, () => requests++)),
          Effect.forkChild,
        )
        yield* TestClock.adjust('1 minute')
        const actual = yield* Fiber.join(fiber)

        expect(actual.status).toStrictEqual(StatusCodes.TooManyRequests)
        expect(requests).toBe(1)
      }),
    )
  })
})

const rateLimitedHttpClient = (status: number, onRequest: () => void) =>
  pipe(
    _.layerRateLimitedHttpClient,
    Layer.provide([
      Layer.succeed(
        HttpClient.HttpClient,
        HttpClient.make(request =>
          Effect.sync(() => {
            onRequest()
            return HttpClientResponse.fromWeb(request, new Response(null, { status }))
          }),
        ),
      ),
      Layer.provide(RateLimiter.layer, RateLimiter.layerStoreMemory),
    ]),
  )
