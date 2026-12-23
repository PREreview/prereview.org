import {
  Context,
  DateTime,
  Effect,
  Equal,
  Fiber,
  flow,
  Function,
  Layer,
  Option,
  pipe,
  Queue,
  Tracer,
  type Duration,
} from 'effect'
import {
  Headers,
  HttpClient,
  HttpClientError,
  UrlParams,
  type HttpClientRequest,
  type HttpClientResponse,
} from 'effect/http'
import * as StatusCodes from '../StatusCodes.ts'
import * as HttpCache from './HttpCache.ts'

export * from './HttpCache.ts'
export { layerInMemory } from './InMemory.ts'
export { layerPersistedToRedis } from './PersistedToRedis.ts'

export class RevalidationQueue extends Context.Service<
  RevalidationQueue,
  Queue.Queue<{
    request: HttpClientRequest.HttpClientRequest
    timeToStale: Duration.Input
    timeToStaleWhenNotFound: Option.Option<Duration.Input>
    timeToStaleWhenRedirected: Option.Option<Duration.Input>
    httpClient: HttpClient.HttpClient
    requestedBy: Option.Option<Tracer.AnySpan>
  }>
>()('RevalidationQueue') {}

// Skips any cached response, but still caches the new one.
export const RequireFreshResponse = Context.Reference<boolean>('CachingHttpClient/RequireFreshResponse', {
  defaultValue: () => false,
})

const isNotFound = (response: HttpClientResponse.HttpClientResponse) =>
  response.status === StatusCodes.NotFound || response.status === StatusCodes.Gone

const isRedirect = (response: HttpClientResponse.HttpClientResponse) =>
  response.status === StatusCodes.MovedPermanently ||
  response.status === StatusCodes.Found ||
  response.status === StatusCodes.SeeOther ||
  response.status === StatusCodes.TemporaryRedirect ||
  response.status === StatusCodes.PermanentRedirect

export const CachingHttpClient: (options: {
  readonly timeToStale: Duration.Input
  readonly requestTimeout?: Duration.Input
  readonly timeToStaleWhenNotFound?: Duration.Input
  readonly timeToStaleWhenRedirected?: Duration.Input
}) => Effect.Effect<HttpClient.HttpClient, never, HttpCache.HttpCache | HttpClient.HttpClient | RevalidationQueue> =
  Effect.fnUntraced(function* ({
    timeToStale,
    requestTimeout = '2 seconds',
    timeToStaleWhenNotFound,
    timeToStaleWhenRedirected,
  }) {
    const httpClient = yield* HttpClient.HttpClient
    const cache = yield* HttpCache.HttpCache
    const revalidationQueue = yield* RevalidationQueue

    const cachingBehavior: (
      request: Effect.Effect<HttpClientRequest.HttpClientRequest>,
    ) => Effect.Effect<HttpClientResponse.HttpClientResponse, HttpClientError.HttpClientError> = Effect.fn(
      'CachingHttpClient',
    )(function* (request) {
      const timestamp = yield* DateTime.now
      const req = yield* request

      if (req.method !== 'GET' || Equal.equals(Headers.get(req.headers, 'Cache-Control'), Option.some('no-store'))) {
        return yield* httpClient.execute(req)
      }

      const logAnnotations = {
        url: req.url,
        urlParams: UrlParams.toString(req.urlParams),
        method: req.method,
      }

      const requireFreshResponse = yield* RequireFreshResponse

      const response = yield* pipe(
        requireFreshResponse ? Effect.succeedNone : cache.get(req),
        Effect.map(Option.getOrUndefined),
        Effect.tapErrorTag('InternalHttpCacheFailure', error =>
          Effect.logWarning('Failed to read from the HttpCache').pipe(
            Effect.annotateLogs({ ...logAnnotations, error }),
          ),
        ),
        Effect.orElseSucceed(Function.constUndefined),
      )

      if (response && DateTime.isLessThan(timestamp, response.staleAt)) {
        yield* Effect.logDebug('Cache hit').pipe(Effect.annotateLogs(logAnnotations))

        return response.response
      }

      if (response && !isNotFound(response.response)) {
        yield* Effect.logDebug('Cache stale').pipe(Effect.annotateLogs(logAnnotations))
        yield* Queue.offer(revalidationQueue, {
          request: req,
          timeToStale,
          timeToStaleWhenNotFound: Option.fromUndefinedOr(timeToStaleWhenNotFound),
          timeToStaleWhenRedirected: Option.fromUndefinedOr(timeToStaleWhenRedirected),
          httpClient,
          requestedBy: yield* Effect.serviceOption(Tracer.ParentSpan),
        })

        return response.response
      }

      yield* Effect.logDebug(response ? 'Cache stale' : 'Cache miss').pipe(Effect.annotateLogs(logAnnotations))

      const cacheResponse = (response: HttpClientResponse.HttpClientResponse, timeToStale: Duration.Input) =>
        pipe(
          cache.set(response, DateTime.addDuration(timestamp, timeToStale)),
          Effect.tapErrorTag('InternalHttpCacheFailure', error =>
            Effect.logError('Unable to cache the response').pipe(Effect.annotateLogs({ error })),
          ),
          Effect.ignore,
          Effect.forkDetach,
        )

      return yield* pipe(
        req,
        httpClient.execute,
        Effect.timeout(requestTimeout),
        Effect.catchTag(
          'TimeoutError',
          error =>
            new HttpClientError.HttpClientError({
              reason: new HttpClientError.TransportError({ request: req, cause: error }),
            }),
        ),
        Effect.tap(response => {
          if (response.status === StatusCodes.OK) {
            return cacheResponse(response, timeToStale)
          }

          if (isNotFound(response) && timeToStaleWhenNotFound !== undefined) {
            return cacheResponse(response, timeToStaleWhenNotFound)
          }

          if (isRedirect(response) && timeToStaleWhenRedirected !== undefined) {
            return cacheResponse(response, timeToStaleWhenRedirected)
          }

          return Effect.void
        }),
        Effect.forkDetach,
        Effect.flatMap(Fiber.join),
      )
    })

    return HttpClient.makeWith(cachingBehavior, Effect.succeed)
  })

export const layer = (...args: Parameters<typeof CachingHttpClient>) =>
  Layer.effect(HttpClient.HttpClient, CachingHttpClient(...args))

const revalidationWorker = Effect.gen(function* () {
  const cache = yield* HttpCache.HttpCache
  const revalidationQueue = yield* RevalidationQueue

  const revalidate = Effect.fnUntraced(
    function* ({
      request,
      timeToStale,
      timeToStaleWhenNotFound,
      timeToStaleWhenRedirected,
      httpClient,
    }: {
      request: HttpClientRequest.HttpClientRequest
      timeToStale: Duration.Input
      timeToStaleWhenNotFound: Option.Option<Duration.Input>
      timeToStaleWhenRedirected: Option.Option<Duration.Input>
      httpClient: HttpClient.HttpClient
    }) {
      yield* Effect.logDebug('Cache revalidating request').pipe(
        Effect.annotateLogs({ url: request.url, urlParams: request.urlParams }),
      )

      const response = yield* httpClient.execute(request)
      const timestamp = yield* DateTime.now

      if (response.status === StatusCodes.OK) {
        return yield* cache.set(response, DateTime.addDuration(timestamp, timeToStale))
      }

      if (isNotFound(response) && Option.isSome(timeToStaleWhenNotFound)) {
        return yield* cache.set(response, DateTime.addDuration(timestamp, timeToStaleWhenNotFound.value))
      }

      if (isRedirect(response) && Option.isSome(timeToStaleWhenRedirected)) {
        return yield* cache.set(response, DateTime.addDuration(timestamp, timeToStaleWhenRedirected.value))
      }

      if (isNotFound(response)) {
        return yield* cache.delete(new URL(response.request.url))
      }
    },
    Effect.tapError(error => Effect.logError('Unable to update cached response').pipe(Effect.annotateLogs({ error }))),
  )

  return yield* pipe(
    Queue.take(revalidationQueue),
    Effect.flatMap(item =>
      Effect.withSpan(revalidate(item), 'CachingHttpClient.revalidate', {
        attributes: { url: item.request.url },
        links: Option.match(item.requestedBy, {
          onNone: () => [],
          onSome: span => [{ span, attributes: {} }],
        }),
      }),
    ),
    Effect.ignore,
    Effect.forever,
  )
})

export const layerRevalidationWorker = Layer.effectDiscard(
  Effect.acquireRelease(
    pipe(Effect.logDebug('Revalidation worker started'), Effect.andThen(revalidationWorker)),
    () => Effect.logDebug('Revalidation worker stopped'),
    { interruptible: true },
  ),
)

export const layerRevalidationQueue = Layer.effect(
  RevalidationQueue,
  Effect.acquireRelease(
    pipe(
      Queue.sliding<{
        request: HttpClientRequest.HttpClientRequest
        timeToStale: Duration.Input
        timeToStaleWhenNotFound: Option.Option<Duration.Input>
        timeToStaleWhenRedirected: Option.Option<Duration.Input>
        httpClient: HttpClient.HttpClient
        requestedBy: Option.Option<Tracer.AnySpan>
      }>(100),
      Effect.tap(Effect.logDebug('Revalidation queue started')),
    ),
    flow(Queue.shutdown, Effect.tap(Effect.logDebug('Revalidation queue stopped'))),
  ),
)
