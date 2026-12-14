import { Context, Effect, flow, Layer, Scope } from 'effect'
import { HttpClient } from 'effect/http'
import { RateLimiter } from 'effect/persistence'
import { GetRecord } from './GetRecord/index.ts'

export { Record, RecordResponseSchema } from './Record.ts'

export class Datacite extends Context.Service<
  Datacite,
  {
    getRecord: (
      ...args: Parameters<typeof GetRecord>
    ) => Effect.Effect<Effect.Success<ReturnType<typeof GetRecord>>, Effect.Error<ReturnType<typeof GetRecord>>>
  }
>()('Datacite') {}

export const getRecord = (...args: Parameters<(typeof Datacite.Service)['getRecord']>) =>
  Datacite.use(service => service.getRecord(...args))

const make: Effect.Effect<typeof Datacite.Service, never, HttpClient.HttpClient> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<HttpClient.HttpClient>(), Context.omit(Scope.Scope))

  return {
    getRecord: flow(GetRecord, Effect.provide(context)),
  }
})

export const layer = Layer.effect(Datacite, make)

export const layerRateLimitedHttpClient = Layer.effect(
  HttpClient.HttpClient,
  Effect.gen(function* () {
    const httpClient = yield* HttpClient.HttpClient
    const limiter = yield* RateLimiter.RateLimiter

    return httpClient.pipe(
      HttpClient.timeout('2 seconds'),
      HttpClient.withRateLimiter({
        limiter,
        key: 'datacite',
        algorithm: 'token-bucket',
        limit: 1000,
        window: '5 minutes',
        times: 3,
        failsWith: 'HttpClientError',
      }),
    )
  }),
)
