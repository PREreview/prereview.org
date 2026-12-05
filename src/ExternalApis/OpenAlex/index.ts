import { Context, Effect, flow, Layer } from 'effect'
import { HttpClient, HttpClientRequest } from 'effect/http'
import { RateLimiter } from 'effect/persistence'
import { GetTopicsForText } from './GetTopicsForText/index.ts'
import { GetWork } from './GetWork/index.ts'
import { OpenAlexApi } from './OpenAlexApi.ts'

export * from './OpenAlexApi.ts'
export { TextTopicsAreUnavailable, TextTopicsSchema, type TextTopics } from './TextTopics.ts'
export { WorkIsNotFound, WorkIsUnavailable, WorkSchema, type Work } from './Work.ts'

export class OpenAlex extends Context.Service<
  OpenAlex,
  {
    getTopicsForText: (
      ...args: Parameters<typeof GetTopicsForText>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof GetTopicsForText>>,
      Effect.Error<ReturnType<typeof GetTopicsForText>>
    >
    getWork: (
      ...args: Parameters<typeof GetWork>
    ) => Effect.Effect<Effect.Success<ReturnType<typeof GetWork>>, Effect.Error<ReturnType<typeof GetWork>>>
  }
>()('OpenAlex') {}

export const getTopicsForText = (...args: Parameters<(typeof OpenAlex.Service)['getTopicsForText']>) =>
  OpenAlex.use(service => service.getTopicsForText(...args))

export const getWork = (...args: Parameters<(typeof OpenAlex.Service)['getWork']>) =>
  OpenAlex.use(service => service.getWork(...args))

const make: Effect.Effect<typeof OpenAlex.Service, never, HttpClient.HttpClient | OpenAlexApi> = Effect.gen(
  function* () {
    const openAlexApi = yield* OpenAlexApi
    const httpClient = yield* HttpClient.HttpClient.useSync(
      HttpClient.mapRequest(HttpClientRequest.bearerToken(openAlexApi.key)),
    )

    const context = Context.make(HttpClient.HttpClient, httpClient)

    return {
      getTopicsForText: flow(GetTopicsForText, Effect.provide(context)),
      getWork: flow(GetWork, Effect.provide(context)),
    }
  },
)

export const layer = Layer.effect(OpenAlex, make)

export const layerRateLimitedHttpClient = Layer.effect(
  HttpClient.HttpClient,
  Effect.gen(function* () {
    const httpClient = yield* HttpClient.HttpClient
    const limiter = yield* RateLimiter.RateLimiter

    const textHttpClient = httpClient.pipe(
      HttpClient.withRateLimiter({
        limiter,
        key: 'openalex-text',
        algorithm: 'token-bucket',
        limit: 1,
        window: '1 second',
        times: 3,
      }),
      HttpClient.catchTag('RateLimiterError', Effect.die),
    )

    return HttpClient.make(request =>
      new URL(request.url).pathname.startsWith('/text') ? textHttpClient.execute(request) : httpClient.execute(request),
    )
  }),
)
