import { Deferred, Effect, Layer, pipe } from 'effect'
import {
  HttpClient,
  type HttpClientError,
  type HttpClientRequest,
  type HttpClientResponse,
  UrlParams,
} from 'effect/http'
import normalizeUrl from 'normalize-url'

export const requestCollapsingHttpClient = Effect.gen(function* () {
  const httpClient = yield* HttpClient.HttpClient

  const openRequests = new Map<
    string,
    Deferred.Deferred<HttpClientResponse.HttpClientResponse, HttpClientError.HttpClientError>
  >()

  return HttpClient.makeWith(
    Effect.fnUntraced(function* (req: Effect.Effect<HttpClientRequest.HttpClientRequest>) {
      const request = yield* req

      if (request.method !== 'GET') {
        return yield* httpClient.execute(request)
      }

      const key = keyForRequest(request)
      const openRequest = openRequests.get(key)

      if (openRequest) {
        yield* Effect.logDebug('Collapsing HTTP request').pipe(
          Effect.annotateLogs({
            url: request.url,
            urlParams: UrlParams.toString(request.urlParams),
            method: request.method,
          }),
        )

        return yield* Deferred.await(openRequest)
      }

      const deferred = yield* Deferred.make<HttpClientResponse.HttpClientResponse, HttpClientError.HttpClientError>()

      openRequests.set(key, deferred)

      yield* pipe(
        httpClient.execute(request),
        // Stop collapsing into this request before anyone sees its response, so a request that follows makes its own.
        Effect.ensuring(Effect.sync(() => openRequests.delete(key))),
        Effect.exit,
        Effect.andThen(exit => Deferred.done(deferred, exit)),
        Effect.forkDetach,
      )

      return yield* Deferred.await(deferred)
    }),
    Effect.succeed,
  )
})

export const layer = Layer.effect(HttpClient.HttpClient, requestCollapsingHttpClient)

const keyForRequest = (request: HttpClientRequest.HttpClientRequest): string => {
  const url = new URL(request.url)
  url.search = pipe(UrlParams.fromInput(url.searchParams), UrlParams.appendAll(request.urlParams), UrlParams.toString)

  return normalizeUrl(url.href, { removeTrailingSlash: false, stripHash: true, stripWWW: false })
}
