import { Effect, Fiber, Layer, pipe } from 'effect'
import { HttpClient, HttpClientError, HttpClientResponse } from 'effect/http'
import { RateLimiter } from 'effect/persistence'
import { TestClock } from 'effect/testing'
import * as _ from '../../../src/ExternalApis/Datacite/index.ts'
import { describe, expect, it } from '../../vitest.ts'

describe('layerRateLimitedHttpClient', () => {
  it.effect('when rate limited, it tries again', () =>
    Effect.gen(function* () {
      const statuses = [429, 200]
      let requests = 0

      const fiber = yield* pipe(
        HttpClient.get('https://api.datacite.org/dois/10.5281%2Fzenodo.10779310'),
        Effect.provide(
          stubbedLayer(request =>
            Effect.sync(() => {
              requests++
              return HttpClientResponse.fromWeb(request, new Response(null, { status: statuses.shift() ?? 500 }))
            }),
          ),
        ),
        Effect.forkChild,
      )
      yield* TestClock.adjust('1 minute')
      const actual = yield* Fiber.join(fiber)

      expect(actual.status).toStrictEqual(200)
      expect(requests).toBe(2)
    }),
  )

  it.effect('when always rate limited, it gives up', () =>
    Effect.gen(function* () {
      let requests = 0

      const fiber = yield* pipe(
        HttpClient.get('https://api.datacite.org/dois/10.5281%2Fzenodo.10779310'),
        Effect.provide(
          stubbedLayer(request =>
            Effect.sync(() => {
              requests++
              return HttpClientResponse.fromWeb(request, new Response(null, { status: 429 }))
            }),
          ),
        ),
        Effect.forkChild,
      )
      yield* TestClock.adjust('1 minute')
      const actual = yield* Fiber.join(fiber)

      expect(actual.status).toStrictEqual(429)
      expect(requests).toBe(4)
    }),
  )

  it.effect('sends at most a thousand requests in five minutes', () =>
    Effect.gen(function* () {
      let requests = 0

      yield* pipe(
        Effect.forEach(
          Array.from({ length: 1001 }, (_, i) => i),
          i => HttpClient.get(`https://api.datacite.org/dois/10.5281%2Fzenodo.${i}`),
          { concurrency: 'unbounded' },
        ),
        Effect.provide(
          stubbedLayer(request =>
            Effect.sync(() => {
              requests++
              return HttpClientResponse.fromWeb(request, new Response())
            }),
          ),
        ),
        Effect.forkChild,
      )
      yield* TestClock.adjust('1 millis')

      expect(requests).toBe(1000)
    }),
  )

  it.effect('when the rate limiter fails, it fails with an HTTP client error', () =>
    Effect.gen(function* () {
      const actual = yield* pipe(
        HttpClient.get('https://api.datacite.org/dois/10.5281%2Fzenodo.10779310'),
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

const stubbedLayer = (
  respond: (
    request: Parameters<typeof HttpClientResponse.fromWeb>[0],
  ) => Effect.Effect<HttpClientResponse.HttpClientResponse>,
) =>
  pipe(
    _.layerRateLimitedHttpClient,
    Layer.provide([
      Layer.succeed(HttpClient.HttpClient, HttpClient.make(respond)),
      Layer.provide(RateLimiter.layer, RateLimiter.layerStoreMemory),
    ]),
  )
