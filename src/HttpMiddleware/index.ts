import {
  Array,
  Cause,
  Duration,
  Effect,
  FileSystem,
  Layer,
  Option,
  Path,
  pipe,
  Redacted,
  Schema,
  String,
  Tracer,
} from 'effect'
import { Headers, HttpMethod, HttpMiddleware, HttpServerRequest, HttpServerResponse, UrlParams } from 'effect/http'
import { AllowSiteCrawlers, FlashMessage, Locale, ScietyListToken, SessionStore } from '../Context.ts'
import * as CookieSignature from '../CookieSignature.ts'
import * as FeatureFlags from '../FeatureFlags.ts'
import { CrowdinInContextLocale, DefaultLocale } from '../locales/index.ts'
import { PublicUrl } from '../public-url.ts'
import * as StatusCodes from '../StatusCodes.ts'
import { Uuid } from '../types/index.ts'
import { UserOnboardingService } from '../user-onboarding.ts'
import { EnsureUserIsLoggedIn, LoggedInUser, SessionId, UserSchema } from '../user.ts'
import * as UserOnboardingStore from '../UserOnboardingStore.ts'
import { FlashMessageSchema } from '../WebApp/Response/index.ts' // oxlint-disable-line module-boundaries/use-index
import { detectLocale } from './DetectLocale.ts'
import { forceLogIn } from './ForceLogIn.ts'
import * as LocaleCookie from './LocaleCookie.ts'
import * as LocaleInPath from './LocaleInPath.ts'
import { securityHeaders } from './SecurityHeaders.ts'
import { hasContentHash } from './StaticFiles.ts'

export const { logger, make, withLoggerDisabled } = HttpMiddleware

export const removeTrailingSlashes = HttpMiddleware.make(app =>
  Effect.gen(function* () {
    const request = yield* HttpServerRequest.HttpServerRequest
    const publicUrl = yield* PublicUrl

    if (HttpMethod.hasBody(request.method) || '/' !== request.url.at(-1) || '/' === request.url) {
      return yield* app
    }

    return HttpServerResponse.redirect(new URL(`${publicUrl.origin}${request.url.slice(0, request.url.length - 1)}`), {
      status: StatusCodes.MovedPermanently,
    })
  }),
)

export const serveStaticFiles = HttpMiddleware.make(app =>
  Effect.gen(function* () {
    const request = yield* HttpServerRequest.HttpServerRequest
    const publicUrl = yield* PublicUrl

    const path = yield* Path.Path

    const urlPath = Array.headNonEmpty(String.split(request.url, '?'))

    const filePath = Option.getOrUndefined(
      path.resolveWithin(path.resolve(import.meta.dirname, '..', '..', 'dist', 'assets'), urlPath.slice(1)),
    )

    if (filePath === undefined || !(yield* isFile(filePath))) {
      return yield* app
    }

    const response = HttpServerResponse.setHeader(
      yield* HttpServerResponse.file(filePath, {}),
      'Link',
      Headers.formatLink([{ target: `${publicUrl.origin}${urlPath}`, rel: ['canonical'] }]),
    )

    if (!hasContentHash(filePath)) {
      return response
    }

    return HttpServerResponse.setHeader(
      response,
      'Cache-Control',
      `public, max-age=${Duration.toSeconds('365 days')}, immutable`,
    )
  }),
)

const isFile = (path: string) =>
  pipe(
    FileSystem.FileSystem,
    Effect.andThen(fs => fs.stat(path)),
    Effect.map(stat => stat.type === 'File'),
    Effect.catch(() => Effect.succeed(false)),
  )

export const logRequest = HttpMiddleware.make(app =>
  Effect.gen(function* () {
    const request = yield* HttpServerRequest.HttpServerRequest
    const publicUrl = yield* PublicUrl
    const redactedNames = yield* UrlParams.CurrentRedactedNames

    const redactedUrl = UrlParams.redactUrl(request.url, redactedNames)
    const url = new URL(`${publicUrl.origin}${redactedUrl}`)

    if (url.pathname === '/health') {
      return yield* app
    }

    yield* Effect.annotateLogs(Effect.logInfo('Received HTTP request'), {
      'http.method': request.method,
      'http.url': redactedUrl,
      'http.path': url.pathname,
      'http.query': Object.fromEntries(url.searchParams),
      'http.referrer': Option.getOrUndefined(Headers.get(request.headers, 'Referer')),
      'http.userAgent': Option.getOrUndefined(Headers.get(request.headers, 'User-Agent')),
      'http.flyClientIp': Option.getOrUndefined(Headers.get(request.headers, 'Fly-Client-IP')),
    })

    return yield* app
  }),
)

export const addSecurityHeaders = HttpMiddleware.make(app =>
  Effect.gen(function* () {
    const publicUrl = yield* PublicUrl
    const response = yield* app
    const useCrowdinInContext = yield* FeatureFlags.useCrowdinInContext
    const enableContentfulPreview = yield* FeatureFlags.canPreviewContentFromContentful

    return HttpServerResponse.setHeaders(
      response,
      securityHeaders(publicUrl.protocol, useCrowdinInContext, enableContentfulPreview),
    )
  }),
)

export const addXRobotsTagHeader = HttpMiddleware.make(app =>
  Effect.gen(function* () {
    const allowSiteCrawlers = yield* AllowSiteCrawlers
    const response = yield* app

    if (allowSiteCrawlers) {
      return response
    }

    return HttpServerResponse.setHeader(response, 'X-Robots-Tag', 'none, noarchive')
  }),
)

export const addTraceIdHeader = HttpMiddleware.make(app =>
  Effect.gen(function* () {
    const response = yield* app
    const tracer = yield* Effect.tracer

    if (tracer === Tracer.nativeTracer) {
      return response
    }

    const span = yield* Effect.option(Effect.currentSpan)

    return Option.match(span, {
      onNone: () => response,
      onSome: span => HttpServerResponse.setHeader(response, 'X-Trace-Id', span.traceId),
    })
  }),
)

export const annotateLogsWithRequestId = HttpMiddleware.make(app =>
  pipe(
    HttpServerRequest.HttpServerRequest,
    Effect.map(req => req.headers),
    Effect.flatMap(headers => Effect.fromOption(Headers.get(headers, 'Fly-Request-Id'))),
    Effect.orElseSucceed(() => null),
    Effect.andThen(requestId => Effect.annotateLogs(app, 'requestId', requestId)),
  ),
)

export const getFlashMessage = HttpMiddleware.make(app =>
  pipe(
    HttpServerRequest.schemaCookies(Schema.Struct({ 'flash-message': FlashMessageSchema })),
    Effect.matchEffect({
      onFailure: () => app,
      onSuccess: cookies => Effect.provideService(app, FlashMessage, cookies['flash-message']),
    }),
  ),
)

export const getLoggedInUser = HttpMiddleware.make(app =>
  Effect.gen(function* () {
    const { cookie, store } = yield* SessionStore

    const sessionId = yield* pipe(
      HttpServerRequest.schemaCookies(
        Schema.Struct({ session: Schema.String }).pipe(Schema.encodeKeys({ session: cookie })),
      ),
      Effect.andThen(({ session }) => CookieSignature.unsign(session)),
      Effect.andThen(Schema.decodeUnknownEffect(Uuid.UuidSchema)),
      Effect.option,
    )

    const session = yield* Option.match(sessionId, {
      onNone: () => Effect.succeedNone,
      onSome: sessionId =>
        pipe(
          store.get(sessionId),
          Effect.flatMap(Effect.fromOption),
          Effect.andThen(Schema.decodeUnknownEffect(Schema.Struct({ user: UserSchema }))),
          Effect.option,
        ),
    })

    return yield* Option.match(Option.all({ session, sessionId }), {
      onNone: () => app,
      onSome: Effect.fnUntraced(function* ({ session: { user }, sessionId }) {
        const userOnboarding = yield* Effect.orElseSucceed(UserOnboardingStore.get(user.orcid), () => ({
          seenMyDetailsPage: false,
        }))

        return yield* pipe(
          app,
          Effect.provideService(SessionId, sessionId),
          Effect.provideService(LoggedInUser, user),
          Effect.provideService(UserOnboardingService, userOnboarding),
        )
      }),
    })
  }),
)

export const ensureUserIsLoggedIn = HttpMiddleware.make(app =>
  pipe(
    EnsureUserIsLoggedIn,
    Effect.andThen(user => Effect.provideService(app, LoggedInUser, user)),
    Effect.catchTag('UserIsNotLoggedIn', () => forceLogIn),
  ),
)

export const removeLocaleFromPathForRouting = HttpMiddleware.make(app =>
  Effect.gen(function* () {
    const request = yield* HttpServerRequest.HttpServerRequest
    const url = yield* LocaleInPath.removeLocaleFromPath(request.url)

    return yield* Effect.provideService(app, HttpServerRequest.HttpServerRequest, request.modify({ url }))
  }),
)

export const getLocale = HttpMiddleware.make(app =>
  Effect.gen(function* () {
    const useCrowdinInContext = yield* FeatureFlags.useCrowdinInContext

    if (useCrowdinInContext) {
      return yield* Effect.provideService(app, Locale, CrowdinInContextLocale)
    }

    const localeFromPath = yield* pipe(
      HttpServerRequest.HttpServerRequest,
      Effect.map(request => request.url),
      Effect.andThen(LocaleInPath.getLocaleFromPath),
      Effect.flatMap(Effect.fromOption),
      Effect.orElseSucceed(() => undefined),
    )

    if (typeof localeFromPath === 'string') {
      const response = yield* Effect.provideService(app, Locale, localeFromPath)
      return yield* pipe(response, LocaleCookie.setLocaleCookie(localeFromPath))
    }

    const locale = yield* Effect.map(LocaleCookie.getLocaleFromCookie, Option.getOrUndefined)

    if (typeof locale === 'string') {
      return yield* Effect.provideService(app, Locale, locale)
    }

    const request = yield* HttpServerRequest.HttpServerRequest

    const detectedLocale = yield* pipe(
      Effect.fromOption(Headers.get(request.headers, 'Accept-Language')),
      Effect.andThen(detectLocale),
      Effect.flatMap(Effect.fromOption),
      Effect.orElseSucceed(() => DefaultLocale),
    )

    const response = yield* Effect.provideService(app, Locale, detectedLocale)

    return yield* pipe(response, LocaleCookie.setLocaleCookie(detectedLocale))
  }),
)

export const requireScietyListToken = HttpMiddleware.make(app =>
  Effect.gen(function* () {
    const scietyListToken = yield* ScietyListToken
    const request = yield* HttpServerRequest.HttpServerRequest

    const authorizationHeader = Headers.get(request.headers, 'Authorization')

    if (Option.isNone(authorizationHeader)) {
      return HttpServerResponse.empty({ status: StatusCodes.Unauthorized })
    }

    if (authorizationHeader.value !== `Bearer ${Redacted.value(scietyListToken)}`) {
      return HttpServerResponse.empty({ status: StatusCodes.Forbidden })
    }

    return yield* app
  }),
)

export const stopSuspiciousRequests = HttpMiddleware.make(app =>
  Effect.gen(function* () {
    const request = yield* HttpServerRequest.HttpServerRequest

    const isRequestSuspicious = pipe(
      decodeRepeatedly(request.url, 3),
      Option.map(String.replaceAll('\\', '/')),
      Option.map(String.includes('../')),
      Option.getOrElse(() => true),
    )

    if (isRequestSuspicious) {
      return HttpServerResponse.empty({ status: StatusCodes.NotFound })
    }

    return yield* app
  }),
)

const decode = Option.liftThrowable(decodeURIComponent)

const decodeRepeatedly = (url: string, times: number): Option.Option<string> => {
  const decoded = decode(url)

  if (Option.isNone(decoded) || decoded.value === url) {
    return Option.some(url)
  }

  if (times === 0) {
    return Option.none()
  }

  return decodeRepeatedly(decoded.value, times - 1)
}

export const logStopped = Layer.effectDiscard(Effect.addFinalizer(() => Effect.logInfo('Server stopped')))

export const logDefects = Effect.tapCause(cause =>
  Cause.hasDies(cause)
    ? Effect.annotateLogs(Effect.logFatal('Failed to create response'), 'cause', Cause.pretty(cause))
    : Effect.void,
)
