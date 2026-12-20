import { Array, Context, Effect, flow, Layer, Scope } from 'effect'
import { HttpClient } from 'effect/http'
import { RateLimiter } from 'effect/persistence'
import { AddPeerReview } from './AddPeerReview/index.ts'
import { DeletePeerReview } from './DeletePeerReview/index.ts'
import { GetPeerReviews } from './GetPeerReviews/index.ts'
import { GetPersonalDetails } from './GetPersonalDetails/index.ts'
import { OrcidApi } from './OrcidApi.ts'
import { Search } from './Search/index.ts'
import { UpdatePeerReview } from './UpdatePeerReview/index.ts'

export * from './OrcidApi.ts'

export class Orcid extends Context.Service<
  Orcid,
  {
    addPeerReview: (
      ...args: Parameters<typeof AddPeerReview>
    ) => Effect.Effect<Effect.Success<ReturnType<typeof AddPeerReview>>, Effect.Error<ReturnType<typeof AddPeerReview>>>
    deletePeerReview: (
      ...args: Parameters<typeof DeletePeerReview>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof DeletePeerReview>>,
      Effect.Error<ReturnType<typeof DeletePeerReview>>
    >
    getPeerReviews: (
      ...args: Parameters<typeof GetPeerReviews>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof GetPeerReviews>>,
      Effect.Error<ReturnType<typeof GetPeerReviews>>
    >
    getPersonalDetails: (
      ...args: Parameters<typeof GetPersonalDetails>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof GetPersonalDetails>>,
      Effect.Error<ReturnType<typeof GetPersonalDetails>>
    >
    search: (
      ...args: Parameters<typeof Search>
    ) => Effect.Effect<Effect.Success<ReturnType<typeof Search>>, Effect.Error<ReturnType<typeof Search>>>
    updatePeerReview: (
      ...args: Parameters<typeof UpdatePeerReview>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof UpdatePeerReview>>,
      Effect.Error<ReturnType<typeof UpdatePeerReview>>
    >
  }
>()('Orcid') {}

export const addPeerReview = (...args: Parameters<(typeof Orcid.Service)['addPeerReview']>) =>
  Orcid.use(service => service.addPeerReview(...args))

export const deletePeerReview = (...args: Parameters<(typeof Orcid.Service)['deletePeerReview']>) =>
  Orcid.use(service => service.deletePeerReview(...args))

export const getPeerReviews = (...args: Parameters<(typeof Orcid.Service)['getPeerReviews']>) =>
  Orcid.use(service => service.getPeerReviews(...args))

export const getPersonalDetails = (...args: Parameters<(typeof Orcid.Service)['getPersonalDetails']>) =>
  Orcid.use(service => service.getPersonalDetails(...args))

export const search = (...args: Parameters<(typeof Orcid.Service)['search']>) =>
  Orcid.use(service => service.search(...args))

export const updatePeerReview = (...args: Parameters<(typeof Orcid.Service)['updatePeerReview']>) =>
  Orcid.use(service => service.updatePeerReview(...args))

const make: Effect.Effect<typeof Orcid.Service, never, HttpClient.HttpClient | OrcidApi> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<HttpClient.HttpClient | OrcidApi>(), Context.omit(Scope.Scope))

  return {
    addPeerReview: flow(AddPeerReview, Effect.provide(context)),
    deletePeerReview: flow(DeletePeerReview, Effect.provide(context)),
    getPeerReviews: flow(GetPeerReviews, Effect.provide(context)),
    getPersonalDetails: flow(GetPersonalDetails, Effect.provide(context)),
    search: flow(Search, Effect.provide(context)),
    updatePeerReview: flow(UpdatePeerReview, Effect.provide(context)),
  }
})

export const layer = Layer.effect(Orcid, make)

const memberApiHosts = ['api.orcid.org', 'api.sandbox.orcid.org']

const requestsPerSecond = (api: typeof OrcidApi.Service) =>
  Array.contains(memberApiHosts, api.origin.hostname) ? 24 : 12

export const layerRateLimitedHttpClient = Layer.effect(
  HttpClient.HttpClient,
  Effect.gen(function* () {
    const httpClient = yield* HttpClient.HttpClient
    const limiter = yield* RateLimiter.RateLimiter
    const api = yield* OrcidApi

    return httpClient.pipe(
      HttpClient.timeout('2 seconds'),
      HttpClient.withRateLimiter({
        limiter,
        key: 'orcid',
        algorithm: 'token-bucket',
        limit: requestsPerSecond(api),
        window: '1 second',
        times: 3,
        failsWith: 'HttpClientError',
      }),
    )
  }),
)
