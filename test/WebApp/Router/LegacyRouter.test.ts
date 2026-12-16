import { Effect, Exit, HashSet, Layer, Redacted, Scope } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { EnabledLocales, Locale } from '../../../src/Context.ts'
import { ReviewRequests } from '../../../src/Domain/ReviewRequests/index.ts'
import * as FeatureFlags from '../../../src/FeatureFlags.ts'
import { rawHtml } from '../../../src/html.ts'
import { DefaultLocale } from '../../../src/locales/index.ts'
import * as OrcidOauth from '../../../src/OrcidOauth.ts'
import { PublicUrl } from '../../../src/public-url.ts'
import { SpotlightBanners } from '../../../src/SpotlightBanners/index.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import { LoggedInUser } from '../../../src/user.ts'
import * as _ from '../../../src/WebApp/Router/LegacyRouter.ts'
import { TemplatePage } from '../../../src/WebApp/TemplatePage.ts'
import * as fc from '../../fc.ts'
import { shouldNotBeCalled } from '../../should-not-be-called.ts'
import { afterAll, describe, expect, it } from '../../vitest.ts'

const scope = Effect.runSync(Scope.make())

afterAll(() => Effect.runPromise(Scope.close(scope, Exit.void)))

const router = await Effect.runPromise(Scope.provide(HttpRouter.toHttpEffect(HttpRouter.addAll(_.LegacyRouter)), scope))

const handleRequest = (request: HttpServerRequest.HttpServerRequest) =>
  Effect.provideService(router, HttpServerRequest.HttpServerRequest, request)

describe('LegacyRouter', () => {
  it.effect.each<[string, string]>([
    ['/10.1101/2020.08.27.270835', '/preprints/doi-10.1101-2020.08.27.270835'],
    ['/10.5281/zenodo.3733767', '/preprints/doi-10.5281-zenodo.3733767'],
    [
      '/author-invite/0d062cd7-d41c-49b9-90ce-d8e1beb8687d/verify-email-address?verify=988349ad-ef61-46e4-860b-f6c0610ab56f',
      '/verify-email-address?verificationToken=988349ad-ef61-46e4-860b-f6c0610ab56f&redirectTo=%2Fauthor-invite%2F0d062cd7-d41c-49b9-90ce-d8e1beb8687d%2Fcheck-your-prereview',
    ],
    ['/coc', '/code-of-conduct'],
    ['/communities', '/clubs'],
    ['/communities?page=1', '/clubs'],
    ['/communities?search=&page=2&limit=10&offset=0', '/clubs'],
    ['/docs/about', '/about'],
    ['/docs/codeofconduct', '/code-of-conduct'],
    ['/docs/code_of_conduct', '/code-of-conduct'],
    ['/docs/resources', '/resources'],
    ['/edi-statement', '/edia-statement'],
    ['/edia', '/edia-statement'],
    ['/find-a-preprint', '/review-a-preprint'],
    ['/login', '/log-in'],
    ['/login?next=/10.1101/2020.03.24.004655', '/log-in'],
    ['/logout', '/log-out'],
    [
      '/my-details/change-email-address?verify=4a4316a0-6a9c-463e-9297-fbc49ec0a5e5',
      '/verify-email-address?verificationToken=4a4316a0-6a9c-463e-9297-fbc49ec0a5e5',
    ],
    ['/october-2026-newsletter', '/blog/october-2026-newsletter'],
    ['/preprint-journal-clubs', '/live-reviews'],
    ['/preprints/arxiv-1312.0906', '/preprints/doi-10.48550-arxiv.1312.0906'],
    ['/preprints/arXiv-2106.14108', '/preprints/doi-10.48550-arxiv.2106.14108'],
    [
      '/preprints/doi-10.1101-2022.02.14.480364/write-a-prereview/already-written',
      '/preprints/doi-10.1101-2022.02.14.480364/write-a-prereview/review-type',
    ],
    [
      '/preprints/doi-10.1101-2022.10.06.511170/write-a-prereview/verify-email-address?verify=988349ad-ef61-46e4-860b-f6c0610ab56f',
      '/verify-email-address?verificationToken=988349ad-ef61-46e4-860b-f6c0610ab56f&redirectTo=%2Fpreprints%2Fdoi-10.1101-2022.10.06.511170%2Fwrite-a-prereview%2Fcheck-your-prereview',
    ],
    [
      '/preprints/doi-10.1590-a+b-c/write-a-prereview/already-written',
      '/preprints/doi-10.1590-a%2Bb-c/write-a-prereview/review-type',
    ],
    [
      '/preprints/philsci-22206/write-a-prereview/already-written',
      '/preprints/philsci-22206/write-a-prereview/review-type',
    ],
    [
      '/preprints/philsci-22206/write-a-prereview/verify-email-address?verify=988349ad-ef61-46e4-860b-f6c0610ab56f',
      '/verify-email-address?verificationToken=988349ad-ef61-46e4-860b-f6c0610ab56f&redirectTo=%2Fpreprints%2Fphilsci-22206%2Fwrite-a-prereview%2Fcheck-your-prereview',
    ],
    ['/prereview-hello-world', '/blog/prereview-hello-world'],
    ['/prereview.org', '/'],
    ['/PREreview.org', '/'],
    ['/reviews/new', '/review-a-preprint'],
    ['/signup', '/log-in'],
    [
      '/write-a-comment/0d062cd7-d41c-49b9-90ce-d8e1beb8687d/verify-email-address?token=988349ad-ef61-46e4-860b-f6c0610ab56f',
      '/verify-email-address?verificationToken=988349ad-ef61-46e4-860b-f6c0610ab56f&redirectTo=%2Fwrite-a-comment%2F0d062cd7-d41c-49b9-90ce-d8e1beb8687d%2Fneed-to-verify-email-address',
    ],
    ['/tag/prereview-champion', '/blog/tags/champions-program'],
    ['/)', '/'],
    ['/),', '/'],
  ])('redirects %s', ([path, expected]) =>
    Effect.gen(function* () {
      const request = HttpServerRequest.fromWeb(new Request(`http://localhost/${path}`))

      const response = yield* handleRequest(request)

      expect(response).toStrictEqual(HttpServerResponse.redirect(expected, { status: StatusCodes.MovedPermanently }))
    }).pipe(
      Effect.provideService(TemplatePage, shouldNotBeCalled),
      Effect.provideService(Locale, DefaultLocale),
      Effect.provideService(EnabledLocales, HashSet.empty()),
      Effect.provide(
        OrcidOauth.layer({ url: new URL('http://orcid.test'), clientId: 'id', clientSecret: Redacted.make('secret') }),
      ),
      Effect.provideService(PublicUrl, new URL('http://example.com')),
      Effect.provide([FeatureFlags.layerDefaults, Layer.mock(ReviewRequests, {}), Layer.mock(SpotlightBanners, {})]),
    ),
  )

  it.effect.each<[string]>([
    ['/admin'],
    ['/api'],
    ['/api/docs'],
    ['/api/openapi.json'],
    ['/communities/africarxiv'],
    ['/communities/africarxiv?page=2'],
    ['/communities/africarxiv?page=2&limit=10&offset=0&search='],
    ['/communities/africarxiv/new'],
    ['/communities/eLifeAmbassadors'],
    ['/communities/eLifeAmbassadors?page=2'],
    ['/communities/eLifeAmbassadors?page=2&limit=10&offset=0&search='],
    ['/communities/eLifeAmbassadors/new'],
    ['/community-settings/6abac91b-1bd6-4178-8c72-38695c2e9680'],
    ['/community-settings/c36edcca-ba95-475d-a851-ad0f277ac99d'],
    ['/events/434b46a1-0c52-4a09-9802-bddc16873b88'],
    ['/prereviewers'],
    ['/prereviewers?page=1'],
    [
      '/prereviewers?badges=Reviewer+Trainee%2CPREreview+V1&sort=dateJoined&page=2&limit=10&offset=10&communities=Photosynthesis',
    ],
    ['/settings/api'],
    ['/settings/drafts'],
  ])('removed page for %s', ([path]) =>
    Effect.gen(function* () {
      const request = HttpServerRequest.fromWeb(new Request(`http://localhost${path}`))

      const response = yield* handleRequest(request)

      expect(response.status).toStrictEqual(StatusCodes.NotFound)
    }).pipe(
      Effect.provideService(TemplatePage, () => rawHtml('page-content')),
      Effect.provideService(Locale, DefaultLocale),
      Effect.provideService(EnabledLocales, HashSet.empty()),
      Effect.provide(
        OrcidOauth.layer({
          url: new URL('http://orcid.test'),
          clientId: 'id',
          clientSecret: Redacted.make('secret'),
        }),
      ),
      Effect.provideService(PublicUrl, new URL('http://example.com')),
      Effect.provide([FeatureFlags.layerDefaults, Layer.mock(ReviewRequests, {}), Layer.mock(SpotlightBanners, {})]),
    ),
  )

  it.effect.each<[string]>([
    ['/dashboard'],
    ['/dashboard?page=2'],
    ['/dashboard?search=covid-19&page=2&limit=10&offset=0'],
    ['/dashboard/new'],
    ['/dashboard/new?page=2'],
    ['/dashboard/new?search=covid-19&page=2&limit=10&offset=0'],
    ['/extension'],
    ['/author/chad'],
    ['/author/chris'],
    ['/tag/community'],
    ['/tag/prereview-clubs'],
  ])('removed page for %s', ([path]) =>
    Effect.gen(function* () {
      const request = HttpServerRequest.fromWeb(new Request(`http://localhost${path}`))

      const response = yield* handleRequest(request)

      expect(response.status).toStrictEqual(StatusCodes.Gone)
    }).pipe(
      Effect.provideService(TemplatePage, () => rawHtml('page-content')),
      Effect.provideService(Locale, DefaultLocale),
      Effect.provideService(EnabledLocales, HashSet.empty()),
      Effect.provide(
        OrcidOauth.layer({
          url: new URL('http://orcid.test'),
          clientId: 'id',
          clientSecret: Redacted.make('secret'),
        }),
      ),
      Effect.provideService(PublicUrl, new URL('http://example.com')),
      Effect.provide([FeatureFlags.layerDefaults, Layer.mock(ReviewRequests, {}), Layer.mock(SpotlightBanners, {})]),
    ),
  )

  it.effect.each<[string, string]>([
    [
      '/author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/start-now',
    ],
    [
      '/author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/decline',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/decline',
    ],
    [
      '/author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/start-now',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/accept-invite',
    ],
    [
      '/author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/enter-email-address',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/accept-invite',
    ],
    [
      '/author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/verify-email-address',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/accept-invite',
    ],
    [
      '/author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/choose-name',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/accept-invite',
    ],
    [
      '/author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/check-your-prereview',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/accept-invite',
    ],
    [
      '/author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/name-published',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/accept-invite',
    ],
    [
      '/dataset-review-author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/start-now',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/start-now',
    ],
    [
      '/dataset-review-author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/accept-invite',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/accept-invite',
    ],
    [
      '/dataset-review-author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/decline',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/decline',
    ],
    [
      '/dataset-review-author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/choose-name',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/choose-name',
    ],
    [
      '/dataset-review-author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/enter-email-address',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/enter-email-address',
    ],
    [
      '/dataset-review-author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/verify-email-address',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/verify-email-address',
    ],
    [
      '/dataset-review-author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/check-your-prereview',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/check-your-prereview',
    ],
    [
      '/dataset-review-author-invite/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/name-published',
      '/author-invites/ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0/name-published',
    ],
    ['/dataset-review-author-invite/1055806/choose-name', '/author-invites/1055806/choose-name'],
    ['/dataset-review-author-invite/1055806/enter-email-address', '/author-invites/1055806/enter-email-address'],
    ['/dataset-review-author-invite/1055806/verify-email-address', '/author-invites/1055806/verify-email-address'],
    ['/dataset-review-author-invite/1055806/check-your-prereview', '/author-invites/1055806/check-your-prereview'],
    ['/dataset-review-author-invite/1055806/name-published', '/author-invites/1055806/name-published'],
  ])('redirects the author invite page %s', ([path, expected]) =>
    Effect.gen(function* () {
      const request = HttpServerRequest.fromWeb(new Request(`http://localhost${path}`, { method: 'POST' }))

      const response = yield* handleRequest(request)

      expect(response).toStrictEqual(HttpServerResponse.redirect(expected, { status: StatusCodes.SeeOther }))
    }).pipe(
      Effect.provideService(TemplatePage, shouldNotBeCalled),
      Effect.provideService(Locale, DefaultLocale),
      Effect.provideService(EnabledLocales, HashSet.empty()),
      Effect.provide(
        OrcidOauth.layer({ url: new URL('http://orcid.test'), clientId: 'id', clientSecret: Redacted.make('secret') }),
      ),
      Effect.provideService(PublicUrl, new URL('http://example.com')),
      Effect.provide([FeatureFlags.layerDefaults, Layer.mock(ReviewRequests, {}), Layer.mock(SpotlightBanners, {})]),
    ),
  )

  it.effect.prop(
    'redirects a page for requesting a review of a preprint to the review request',
    [
      fc.user(),
      fc.uuid(),
      fc.constantFrom('PublishedReviewRequest', 'ReviewRequestPendingPublication'),
      fc.constantFrom(
        'choose-name',
        'enter-email-address',
        'need-to-verify-email-address',
        'receive-notifications',
        'check-your-request',
        'request-published',
      ),
    ],
    ([user, reviewRequestId, tag, page]) =>
      Effect.gen(function* () {
        const request = HttpServerRequest.fromWeb(
          new Request(`http://localhost/preprints/doi-10.1101-2020.08.27.270835/request-a-prereview/${page}`),
        )

        const response = yield* handleRequest(request)

        expect(response.status).toStrictEqual(StatusCodes.SeeOther)
        expect(response.headers['location']).toStrictEqual(`/request-a-review/${reviewRequestId}/${page}`)
        expect(response.headers['cache-control']).toStrictEqual('no-cache, private')
        expect(response.headers['vary']).toStrictEqual('Cookie')
      }).pipe(
        Effect.provideService(TemplatePage, shouldNotBeCalled),
        Effect.provideService(Locale, DefaultLocale),
        Effect.provideService(EnabledLocales, HashSet.empty()),
        Effect.provideService(LoggedInUser, user),
        Effect.provide(
          OrcidOauth.layer({
            url: new URL('http://orcid.test'),
            clientId: 'id',
            clientSecret: Redacted.make('secret'),
          }),
        ),
        Effect.provideService(PublicUrl, new URL('http://example.com')),
        Effect.provide([
          FeatureFlags.layerDefaults,
          Layer.mock(ReviewRequests, {
            findReviewRequestByAPrereviewer: () => Effect.succeedSome({ _tag: tag, id: reviewRequestId }),
          }),
          Layer.mock(SpotlightBanners, {}),
        ]),
      ),
  )
})
