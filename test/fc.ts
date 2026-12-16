import { mod11_2 } from 'cdigit'
import {
  Array,
  DateTime,
  Duration,
  HashSet,
  Number,
  Option,
  Predicate,
  Redacted,
  Result,
  Schema,
  Struct,
  Tuple,
} from 'effect'
import {
  HttpBody,
  HttpClientError,
  HttpClientRequest,
  HttpClientResponse,
  type HttpMethod,
  HttpServerRequest,
  UrlParams,
} from 'effect/http'
import * as fc from 'fast-check'
import type { Json, JsonRecord } from 'fp-ts/lib/Json.js'
import ISO6391, { type LanguageCode } from 'iso-639-1'
import fs from 'node:fs'
import path from 'node:path'
import type { Page } from '../src/CmsContent/index.ts'
import type * as Clubs from '../src/Domain/Clubs/index.ts'
import * as Comments from '../src/Domain/Comments/index.ts'
import {
  type ContactEmailAddress,
  UnverifiedContactEmailAddress,
  VerifiedContactEmailAddress,
} from '../src/Domain/ContactEmailAddresses/index.ts'
import type * as DatasetReviews from '../src/Domain/DatasetReviews/index.ts'
import * as Datasets from '../src/Domain/Datasets/index.ts'
import * as Events from '../src/Domain/Events/Events.ts'
import {
  AvailablePreprint,
  NoLongerAvailablePreprint,
  WithdrawnPreprint as PreprintReviewWithdrawnPreprint,
  Prereview,
  PublishedPreprintReview,
} from '../src/Domain/PreprintReviews/index.ts'
import {
  AdvancePreprintId,
  AfricarxivFigsharePreprintId,
  AfricarxivOsfPreprintId,
  type AfricarxivPreprintId,
  AfricarxivUbuntunetPreprintId,
  AfricarxivZenodoPreprintId,
  ArcadiaSciencePreprintId,
  ArxivPreprintId,
  AuthoreaPreprintId,
  BiorxivOrMedrxivPreprintId,
  BiorxivPreprintId,
  ChemrxivPreprintId,
  type CoarNotifyTargetPreprintId,
  CurvenotePreprintId,
  EartharxivPreprintId,
  EcoevorxivPreprintId,
  EdarxivPreprintId,
  EngrxivPreprintId,
  type IndeterminatePreprintId,
  type IndeterminatePreprintIdWithDoi,
  JmirPreprintId,
  JxivPreprintId,
  KtisisPreprintId,
  LifecycleJournalPreprintId,
  MedrxivPreprintId,
  MetaarxivPreprintId,
  NeurolibrePreprintId,
  OsfOrLifecycleJournalPreprintId,
  OsfPreprintId,
  OsfPreprintsPreprintId,
  PhilsciPreprintId,
  Preprint,
  type PreprintId,
  type PreprintIdWithDoi,
  PreprintTitle,
  PreprintsorgPreprintId,
  PsyarxivPreprintId,
  PsychArchivesPreprintId,
  RadialPreprintId,
  ResearchSquarePreprintId,
  ScieloPreprintId,
  ScienceOpenPreprintId,
  SocarxivPreprintId,
  SsrnPreprintId,
  TechrxivPreprintId,
  UmsidaPreprintId,
  VerixivPreprintId,
  WithdrawnPreprint,
  WithdrawnPreprintTitle,
  ZenodoOrAfricarxivPreprintId,
  ZenodoPreprintId,
  isPreprintDoi,
} from '../src/Domain/Preprints/index.ts'
import type {
  CareerStage,
  IsOpenForRequests,
  Languages,
  Location,
  ResearchInterests,
} from '../src/Domain/Prereviewers/index.ts'
import * as Prereviewers from '../src/Domain/Prereviewers/index.ts'
import type { ReviewRequestToAcknowledgeDetails } from '../src/Domain/ReviewRequests/GetReviewRequestToAcknowledge/Query.ts'
import type { ReviewRequestToShareOnTheCommunitySlackDetails } from '../src/Domain/ReviewRequests/GetReviewRequestToShareOnTheCommunitySlack/Query.ts'
import type * as ReviewRequests from '../src/Domain/ReviewRequests/index.ts'
import { type ContentfulConfig, ContentfulId } from '../src/ExternalApis/Contentful/index.ts'
import { type CoarNotify, type Nodemailer, type OpenAlex, Slack } from '../src/ExternalApis/index.ts'
import type { GhostPage } from '../src/ExternalInteractions/index.ts'
import type { CrossrefPreprintId } from '../src/ExternalInteractions/PreprintData/Crossref/PreprintId.ts'
import type { DatacitePreprintId } from '../src/ExternalInteractions/PreprintData/Datacite/PreprintId.ts'
import type { JapanLinkCenterPreprintId } from '../src/ExternalInteractions/PreprintData/JapanLinkCenter/PreprintId.ts'
import { type Html, type PlainText, sanitizeHtml, html as toHtml, plainText as toPlainText } from '../src/html.ts'
import {
  type SupportedLocale,
  SupportedLocales,
  type UserSelectableLanguage,
  UserSelectableLanguages,
  type UserSelectableLocale,
  UserSelectableLocales,
} from '../src/locales/index.ts'
import assets from '../src/manifest.json' with { type: 'json' }
import type { OrcidToken } from '../src/orcid-token.ts'
import type { SlackUserId } from '../src/slack-user-id.ts'
import type { SlackUser } from '../src/slack-user.ts'
import * as StatusCodes from '../src/StatusCodes.ts'
import { Doi, hasRegistrant, isDoi } from '../src/types/Doi.ts'
import { EmailAddress } from '../src/types/EmailAddress.ts'
import { type FieldId, fieldIds } from '../src/types/field.ts'
import { type Handle, isHandle } from '../src/types/Handle.ts'
import { OrcidLocale, ProfileId, SciProfilesId } from '../src/types/index.ts'
import { type Name, NameSchema } from '../src/types/Name.ts'
import { type NonEmptyString, isNonEmptyString } from '../src/types/NonEmptyString.ts'
import { type OrcidId, isOrcidId } from '../src/types/OrcidId.ts'
import type { Pseudonym } from '../src/types/Pseudonym.ts'
import * as Pseudonyms from '../src/types/Pseudonym.ts'
import { type Slug, SlugSchema } from '../src/types/Slug.ts'
import { type SubfieldId, subfieldIds } from '../src/types/subfield.ts'
import { type TopicId, topicIds } from '../src/types/Topic.ts'
import { Uuid } from '../src/types/Uuid.ts'
import type { UserOnboarding } from '../src/user-onboarding.ts'
import type { User } from '../src/user.ts'
import type { OrcidOAuthEnv } from '../src/WebApp/connect-orcid/index.ts'
import type { OAuthEnv } from '../src/WebApp/log-in/index.ts'
import {
  type FlashMessageResponse,
  FlashMessageSchema,
  type LogInResponse,
  type PageResponse,
  type RedirectResponse,
  type StreamlinePageResponse,
  type TwoUpPageResponse,
} from '../src/WebApp/Response/index.ts'

export type Arbitrary<T> = fc.Arbitrary<T>

export const {
  anything,
  array,
  boolean,
  date,
  dictionary,
  integer,
  lorem,
  oneof,
  option,
  record,
  string,
  stringMatching,
  tuple,
  uniqueArray,
  webUrl,
} = fc

export function constant<const T>(value: T): Arbitrary<T> {
  return fc.constant(value)
}

export function constantFrom<const T extends Array<unknown>>(...values: T): Arbitrary<T[number]> {
  return fc.constantFrom(...values)
}

export const hashSet = <A>(
  arb: fc.Arbitrary<A>,
  constraints?: fc.UniqueArraySharedConstraints,
): fc.Arbitrary<HashSet.HashSet<A>> => fc.uniqueArray(arb, constraints).map(HashSet.fromIterable)

export const redacted = <A>(arb: fc.Arbitrary<A>): fc.Arbitrary<Redacted.Redacted<A>> => arb.map(Redacted.make)

export const some = <A>(arb: fc.Arbitrary<A>): fc.Arbitrary<Option.Option<A>> => arb.map(Option.some)

export const maybe = <A>(someArb: fc.Arbitrary<A>): fc.Arbitrary<Option.Option<A>> =>
  fc.oneof(some(someArb), fc.constant(Option.none()))

export const left = <E>(arb: fc.Arbitrary<E>): fc.Arbitrary<Result.Result<never, E>> => arb.map(Result.fail)

const right = <A>(arb: fc.Arbitrary<A>): fc.Arbitrary<Result.Result<A>> => arb.map(Result.succeed)

export const either = <E, A>(leftArb: fc.Arbitrary<E>, rightArb: fc.Arbitrary<A>): fc.Arbitrary<Result.Result<A, E>> =>
  fc.oneof(left(leftArb), right(rightArb))

export const urlParams = (params?: fc.Arbitrary<UrlParams.Input>): fc.Arbitrary<UrlParams.UrlParams> =>
  (params ?? fc.webQueryParameters().map(params => new URLSearchParams(params))).map(params =>
    UrlParams.fromInput(params),
  )

export const durationInput = ({ min = 0 }: { min?: Duration.Input } = {}): fc.Arbitrary<Duration.Input> =>
  fc.integer({ min: Math.ceil(Duration.toSeconds(min)) }).map(Duration.seconds)

export const json = (): fc.Arbitrary<Json> => fc.jsonValue() as fc.Arbitrary<Json>

export const jsonRecord = (): fc.Arbitrary<JsonRecord> => fc.dictionary(fc.string(), json())

export const alphanumeric = (): fc.Arbitrary<string> =>
  fc.mapToConstant(
    { num: 26, build: v => String.fromCodePoint(v + 0x61) },
    { num: 10, build: v => String.fromCodePoint(v + 0x30) },
  )

export const invisibleCharacter = (): fc.Arbitrary<string> => fc.oneof(lineTerminator(), whiteSpaceCharacter())

export const lineTerminator = (): fc.Arbitrary<string> => constantFrom('\n', '\r', '\u2028', '\u2029')

export const whiteSpaceCharacter = (): fc.Arbitrary<string> =>
  constantFrom(
    '\t',
    '\v',
    '\f',
    ' ',
    '\ufeff',
    '\u00a0',
    '\u1680',
    '\u2000',
    '\u2001',
    '\u2002',
    '\u2003',
    '\u2004',
    '\u2005',
    '\u2006',
    '\u2007',
    '\u2008',
    '\u2009',
    '\u200a',
    '\u202f',
    '\u205f',
    '\u3000',
  )

export const partialRecord = <T, TConstraints extends { requiredKeys: Array<keyof T> } | undefined>(
  recordModel: { [K in keyof T]: fc.Arbitrary<T[K]> },
  constraints?: TConstraints,
): fc.Arbitrary<
  fc.RecordValue<{ [K in keyof T]: T[K] }, TConstraints extends undefined ? { requiredKeys: [] } : TConstraints>
> =>
  fc
    .constantFrom(
      ...Object.getOwnPropertyNames(recordModel).filter(
        property => !(constraints?.requiredKeys.includes(property as keyof T) ?? false),
      ),
    )
    .chain(omit =>
      fc.record(
        Object.fromEntries(Object.entries(recordModel).filter(([key]) => key !== omit)) as Record<
          string,
          fc.Arbitrary<unknown>
        >,
        (constraints ?? { requiredKeys: [] }) as never,
      ),
    )

export const uuid = (): fc.Arbitrary<Uuid> => fc.uuid().map(Uuid)

export const locale = (): fc.Arbitrary<string> =>
  constantFrom(
    'arb',
    'de',
    'de-AT',
    'de-DE-u-co-phonebk',
    'en',
    'en-001',
    'en-GB-u-ca-islamic',
    'en-US',
    'en-emodeng',
    'es',
    'es-419',
    'km',
    'km-Khmr-KH',
    'km-fonipa',
    'hi',
    'th',
    'th-TH-u-nu-thai',
    'uz-Arab',
    'uz-Latn',
    'zh',
    'zh-CN',
    'zh-Hans-CN',
  )

export const supportedLocale = (): fc.Arbitrary<SupportedLocale> =>
  constantFrom(...Array.fromIterable(SupportedLocales))

export const userSelectableLocale = (): fc.Arbitrary<UserSelectableLocale> =>
  constantFrom(...Array.fromIterable(UserSelectableLocales))

export const userSelectableLanguage = (): fc.Arbitrary<UserSelectableLanguage> =>
  constantFrom(...Array.fromIterable(UserSelectableLanguages))

export const pageResponse = ({
  allowRobots,
  canonical,
  status,
}: {
  allowRobots?: fc.Arbitrary<PageResponse['allowRobots']>
  canonical?: fc.Arbitrary<PageResponse['canonical']>
  status?: fc.Arbitrary<PageResponse['status']>
} = {}): fc.Arbitrary<PageResponse> =>
  fc.record({
    _tag: constant('PageResponse'),
    canonical:
      canonical ??
      fc.option(
        url().map(url => url.pathname),
        { nil: undefined },
      ),
    current: fc.option(
      constantFrom(
        'about-us',
        'clubs',
        'code-of-conduct',
        'edia-statement',
        'funding',
        'home',
        'how-to-use',
        'live-reviews',
        'menu',
        'my-details',
        'partners',
        'people',
        'privacy-policy',
        'reviews',
        'trainings',
      ),
      { nil: undefined },
    ),
    skipToLabel: constant('main'),
    status: status ?? statusCode(),
    title: plainText(),
    description: fc.option(plainText(), { nil: undefined }),
    main: html(),
    js: fc.array(
      js().filter(
        (js): js is Exclude<EndsWith<keyof typeof assets, '.js'>, 'expander-button.js' | 'skip-link.js'> =>
          !['expander-button.js', 'skip-link.js'].includes(js),
      ),
    ),
    allowRobots: allowRobots ?? fc.option(constant(false), { nil: undefined }),
  })

export const streamlinePageResponse = ({
  allowRobots,
  canonical,
  status,
}: {
  allowRobots?: fc.Arbitrary<StreamlinePageResponse['allowRobots']>
  canonical?: fc.Arbitrary<StreamlinePageResponse['canonical']>
  status?: fc.Arbitrary<StreamlinePageResponse['status']>
} = {}): fc.Arbitrary<StreamlinePageResponse> =>
  fc.record({
    _tag: constant('StreamlinePageResponse'),
    canonical: canonical ?? fc.option(fc.string(), { nil: undefined }),
    current: fc.option(
      constantFrom(
        'about-us',
        'clubs',
        'code-of-conduct',
        'edia-statement',
        'funding',
        'home',
        'how-to-use',
        'live-reviews',
        'menu',
        'my-details',
        'partners',
        'people',
        'privacy-policy',
        'reviews',
        'trainings',
      ),
      { nil: undefined },
    ),
    skipToLabel: constant('main'),
    status: status ?? statusCode(),
    title: plainText(),
    description: fc.option(plainText(), { nil: undefined }),
    main: html(),
    js: fc.array(
      js().filter(
        (js): js is Exclude<EndsWith<keyof typeof assets, '.js'>, 'expander-button.js' | 'skip-link.js'> =>
          !['expander-button.js', 'skip-link.js'].includes(js),
      ),
    ),
    allowRobots: allowRobots ?? fc.option(constant(false), { nil: undefined }),
  })

export const twoUpPageResponse = (): fc.Arbitrary<TwoUpPageResponse> =>
  fc.record({
    _tag: constant('TwoUpPageResponse'),
    canonical: url().map(url => url.pathname),
    title: plainText(),
    description: fc.oneof(plainText(), constant(undefined)),
    h1: html(),
    aside: html(),
    main: html(),
    type: fc.constantFrom('preprint', 'dataset'),
  })

export const redirectResponse = (): fc.Arbitrary<RedirectResponse> =>
  fc.record({
    _tag: constant('RedirectResponse'),
    status: constantFrom(StatusCodes.SeeOther, StatusCodes.Found, StatusCodes.MovedPermanently),
    location: fc.oneof(fc.webPath(), url()),
  })

export const flashMessage = (): fc.Arbitrary<typeof FlashMessageSchema.Type> =>
  fc.constantFrom(...FlashMessageSchema.literals)

export const flashMessageResponse = (): fc.Arbitrary<FlashMessageResponse> =>
  fc.record({
    _tag: constant('FlashMessageResponse'),
    location: fc.webPath(),
    message: flashMessage(),
  })

export const logInResponse = (): fc.Arbitrary<LogInResponse> =>
  fc.record({
    _tag: constant('LogInResponse'),
    location: fc.webPath(),
  })

const asset = (): fc.Arbitrary<keyof typeof assets> =>
  constantFrom(...(Object.keys(assets) as Array<keyof typeof assets>))

const js = (): fc.Arbitrary<EndsWith<keyof typeof assets, '.js'>> =>
  asset().filter((asset): asset is EndsWith<typeof asset, '.js'> => asset.endsWith('.js'))

export const emailAddress = (): fc.Arbitrary<EmailAddress> => fc.emailAddress().map(EmailAddress)

export const contactEmailAddress = (): fc.Arbitrary<ContactEmailAddress> =>
  fc.oneof(unverifiedContactEmailAddress(), verifiedContactEmailAddress())

export const unverifiedContactEmailAddress = (): fc.Arbitrary<UnverifiedContactEmailAddress> =>
  fc
    .record({
      value: emailAddress(),
      contactAddressId: uuid(),
    })
    .map(data => new UnverifiedContactEmailAddress(data))

export const verifiedContactEmailAddress = (): fc.Arbitrary<VerifiedContactEmailAddress> =>
  fc
    .record({
      value: emailAddress(),
    })
    .map(data => new VerifiedContactEmailAddress(data))

export const error = (): fc.Arbitrary<Error> => fc.string().map(error => new Error(error))

export const fileInDirectory = (directory: string): fc.Arbitrary<NonSharedBuffer> =>
  constantFrom(...fs.readdirSync(directory))
    .map(sample => path.resolve(directory, sample))
    .map(file =>
      Object.defineProperties(fs.readFileSync(file), {
        [fc.toStringMethod]: { value: () => fc.stringify(file) },
      }),
    )

export const httpBody = (): fc.Arbitrary<HttpBody.HttpBody> =>
  fc.string().map(text =>
    Object.defineProperties(HttpBody.text(text), {
      [fc.toStringMethod]: { value: () => fc.stringify(text) },
    }),
  )

export const httpClientRequest = ({
  headers: _headers,
  method,
  url: _url,
}: {
  headers?: fc.Arbitrary<Headers>
  method?: fc.Arbitrary<HttpClientRequest.HttpClientRequest['method']>
  url?: fc.Arbitrary<string | URL>
} = {}): fc.Arbitrary<HttpClientRequest.HttpClientRequest> =>
  fc
    .record({
      body: httpBody(),
      headers: _headers ?? headers(),
      method: method ?? requestMethod(),
      url: _url ?? url(),
    })
    .map(({ method, url, ...options }) =>
      Object.defineProperties(HttpClientRequest.make(method as HttpMethod.HttpMethod)(url, options), {
        [fc.toStringMethod]: { value: () => fc.stringify({ method, url, ...options }) },
      }),
    )

export const httpClientResponse = ({
  request,
  ...response
}: {
  request?: fc.Arbitrary<HttpClientRequest.HttpClientRequest>
} & Parameters<typeof fetchResponse>[0] = {}): fc.Arbitrary<HttpClientResponse.HttpClientResponse> =>
  fc
    .record({
      request: request ?? httpClientRequest(),
      response: fetchResponse(response),
    })
    .map(({ request, response }) =>
      Object.defineProperties(HttpClientResponse.fromWeb(request, response), {
        [fc.toStringMethod]: { value: () => fc.stringify({ request, response: response.clone() }) },
      }),
    )

export const httpClientRequestError = ({
  reason,
}: {
  reason?: fc.Arbitrary<'Transport' | 'Encode' | 'InvalidUrl'>
} = {}): fc.Arbitrary<HttpClientError.HttpClientError> =>
  fc
    .record({
      request: httpClientRequest(),
      reason: reason ?? constantFrom('Transport', 'Encode', 'InvalidUrl'),
    })
    .map(
      ({ request, reason }) =>
        new HttpClientError.HttpClientError({
          reason:
            reason === 'Transport'
              ? new HttpClientError.TransportError({ request })
              : reason === 'Encode'
                ? new HttpClientError.EncodeError({ request })
                : new HttpClientError.InvalidUrlError({ request }),
        }),
    )

export const httpClientResponseError = (): fc.Arbitrary<HttpClientError.HttpClientError> =>
  fc
    .record({
      request: httpClientRequest(),
      response: httpClientResponse(),
      reason: constantFrom('StatusCode', 'Decode', 'EmptyBody'),
    })
    .map(
      ({ request, response, reason }) =>
        new HttpClientError.HttpClientError({
          reason:
            reason === 'StatusCode'
              ? new HttpClientError.StatusCodeError({ request, response })
              : reason === 'Decode'
                ? new HttpClientError.DecodeError({ request, response })
                : new HttpClientError.EmptyBodyError({ request, response }),
        }),
    )

export const httpClientError = (): fc.Arbitrary<HttpClientError.HttpClientError> =>
  fc.oneof(httpClientRequestError(), httpClientResponseError())

export const httpServerRequest = (
  ...args: Parameters<typeof fetchRequest>
): fc.Arbitrary<HttpServerRequest.HttpServerRequest> => fetchRequest(...args).map(HttpServerRequest.fromWeb)

export const cookieName = (): fc.Arbitrary<string> => fc.lorem({ maxCount: 1 })

export const html = (): fc.Arbitrary<Html> => fc.lorem().map(text => toHtml`<p>${text}</p>`)

export const sanitizedHtml = (): fc.Arbitrary<Html> => fc.string().map(sanitizeHtml)

export const plainText = (): fc.Arbitrary<PlainText> => fc.string().map(toPlainText)

export const oauth = (): fc.Arbitrary<Omit<OrcidOAuthEnv['orcidOauth'] & OAuthEnv['oauth'], 'redirectUri'>> =>
  fc.record({
    authorizeUrl: url(),
    clientId: fc.string(),
    clientSecret: fc.string(),
    revokeUrl: url(),
    tokenUrl: url(),
  })

export const coarNotifyRequestReview = ({
  objectCiteAs,
}: {
  objectCiteAs?: fc.Arbitrary<CoarNotify.RequestReview['object']['ietf:cite-as']>
} = {}): fc.Arbitrary<CoarNotify.RequestReview> =>
  fc.record({
    '@context': fc.tuple(
      constant('https://www.w3.org/ns/activitystreams'),
      constantFrom('https://coar-notify.net', 'https://purl.org/coar/notify'),
    ),
    id: fc.string(),
    type: fc.constant(['Offer', 'coar-notify:ReviewAction']),
    origin: fc.record(
      {
        id: url(),
        inbox: url(),
        type: constantFrom('Organization', 'Service'),
      },
      { requiredKeys: ['id', 'type'] },
    ),
    target: fc.record({
      id: url(),
      inbox: url(),
      type: constantFrom('Organization', 'Service'),
    }),
    object: fc.record({
      id: fc.string(),
      'ietf:cite-as': objectCiteAs ?? preprintDoi(),
    }),
    actor: fc.record({
      id: url(),
      type: fc.constantFrom('Application', 'Group', 'Organization', 'Person', 'Service'),
      name: name(),
    }),
  })

export const coarNotifyAnnounceReview = (): fc.Arbitrary<CoarNotify.AnnounceReview> =>
  fc.record({
    '@context': fc.tuple(
      constant('https://www.w3.org/ns/activitystreams'),
      constantFrom('https://coar-notify.net', 'https://purl.org/coar/notify'),
    ),
    id: url(),
    type: fc.constant(['Announce', 'coar-notify:ReviewAction']),
    origin: fc.record(
      {
        id: url(),
        inbox: url(),
        type: constantFrom('Organization', 'Service'),
      },
      { requiredKeys: ['id', 'type'] },
    ),
    target: fc.record({
      id: url(),
      inbox: url(),
      type: constantFrom('Organization', 'Service'),
    }),
    context: fc.record({
      id: url(),
      'ietf:cite-as': fc.oneof(doi(), url()),
    }),
    object: fc.record({
      id: url(),
      'ietf:cite-as': doi(),
      type: constant(['Page', 'sorg:Review']),
    }),
  })

export const coarNotifyMessage = (): fc.Arbitrary<CoarNotify.Message> =>
  fc.oneof(coarNotifyAnnounceReview(), coarNotifyRequestReview())

export const openAlexWork = ({
  abstract_inverted_index,
  authorships,
  topics,
}: {
  abstract_inverted_index?: fc.Arbitrary<OpenAlex.Work['abstract_inverted_index']>
  authorships?: fc.Arbitrary<OpenAlex.Work['authorships']>
  topics?: fc.Arbitrary<OpenAlex.Work['topics']>
} = {}): fc.Arbitrary<OpenAlex.Work> =>
  fc.record(
    {
      title: fc.string(),
      type: fc.string(),
      publication_date: plainDate(),
      primary_location: maybe(
        fc.record({ landing_page_url: maybe(url()), source: maybe(fc.record({ display_name: fc.string() })) }),
      ),
      abstract_inverted_index: abstract_inverted_index ?? maybe(fc.dictionary(fc.string(), fc.array(fc.nat()))),
      is_pulled: fc.boolean(),
      authorships:
        authorships ??
        fc.array(
          fc.record({
            author: fc.record({ display_name: maybe(name()), orcid: maybe(orcidId()) }),
            raw_author_name: name(),
          }),
        ),
      language: maybe(languageCode()),
      keywords: fc.array(
        fc.record({
          display_name: name(),
          id: url(),
        }),
      ),
      topics:
        topics ??
        fc.array(
          fc.record({
            display_name: name(),
            id: url(),
            subfield: fc.record({ display_name: name(), id: url() }),
            field: fc.record({ display_name: name(), id: url() }),
            domain: fc.record({ display_name: name(), id: url() }),
          }),
        ),
    },
    { requiredKeys: ['title', 'abstract_inverted_index', 'authorships', 'keywords', 'topics'] },
  )

export const doiRegistrant = (): fc.Arbitrary<string> =>
  fc
    .tuple(
      fc.string({ unit: constantFrom('0', '1', '2', '3', '4', '5', '6', '7', '8', '9'), minLength: 2 }),
      fc.array(fc.string({ unit: constantFrom('0', '1', '2', '3', '4', '5', '6', '7', '8', '9'), minLength: 1 })),
    )
    .map(([one, two]) => [one, ...two].join('.'))

export const doi = <R extends string>(withRegistrant?: fc.Arbitrary<R>): fc.Arbitrary<Doi<R>> =>
  fc
    .tuple(withRegistrant ?? doiRegistrant(), fc.string({ unit: 'grapheme', minLength: 1 }))
    .map(([prefix, suffix]) => `10.${prefix}/${suffix}`)
    .filter(isDoi as Predicate.Refinement<unknown, Doi<R>>)

export const handlePrefix = (): fc.Arbitrary<string> =>
  fc.array(fc.integer({ min: 0, max: 99999 }), { minLength: 1, maxLength: 3 }).map(parts => parts.join('.'))

export const handle = <P extends string>(withPrefix?: fc.Arbitrary<P>): fc.Arbitrary<Handle<P>> =>
  fc
    .tuple(withPrefix ?? handlePrefix(), fc.string({ unit: 'grapheme', minLength: 1 }))
    .map(([prefix, suffix]) => `${prefix}/${suffix}`)
    .filter(isHandle as Predicate.Refinement<unknown, Handle<P>>)

export const nonPreprintDoi = (): fc.Arbitrary<Doi> => doi().filter(Predicate.not(isPreprintDoi))

export const preprintDoi = (): fc.Arbitrary<PreprintIdWithDoi['value']> => preprintIdWithDoi().map(id => id.value)

export const nonDatasetDoi = (): fc.Arbitrary<Doi> =>
  fc.oneof(
    doi().filter(Predicate.not(Datasets.isDatasetDoi)),
    preprintDoi().filter(Predicate.not(hasRegistrant('5281'))),
  )

export const nonPreprintOrDatasetDoi = (): fc.Arbitrary<Doi> =>
  nonPreprintDoi().filter(Predicate.not(Datasets.isDatasetDoi))

export const datasetDoi = (): fc.Arbitrary<Datasets.DatasetId['value']> => datasetId().map(id => id.value)

export const nonPreprintUrl = (): fc.Arbitrary<URL> =>
  fc.oneof(
    url(),
    supportedDatasetUrl()
      .filter(([, id]) => !isPreprintDoi(id.value))
      .map(Tuple.get(0)),
    unsupportedPreprintUrl(),
  )

export const supportedPreprintUrl = (): fc.Arbitrary<[URL, Array.NonEmptyReadonlyArray<IndeterminatePreprintId>]> =>
  fc.oneof(
    fc
      .oneof(
        africarxivPreprintUrl(),
        arxivPreprintUrl(),
        authoreaPreprintUrl(),
        biorxivPreprintUrl(),
        edarxivPreprintUrl(),
        engrxivPreprintUrl(),
        jmirPreprintUrl(),
        jxivPreprintUrl(),
        medrxivPreprintUrl(),
        metaarxivPreprintUrl(),
        neurolibrePreprintUrl(),
        philsciPreprintUrl(),
        preprintsorgPreprintUrl(),
        psyarxivPreprintUrl(),
        researchSquarePreprintUrl(),
        scieloPreprintUrl(),
        scienceOpenPreprintUrl(),
        socarxivPreprintUrl(),
        techrxivPreprintUrl(),
      )
      .map(([url, id]) => Tuple.make(url, Array.of(id))),
    lifecycleJournalPreprintUrl(),
    osfPreprintUrl(),
    osfPreprintsPreprintUrl(),
  )

export const unsupportedPreprintUrl = (): fc.Arbitrary<URL> =>
  fc.oneof(chemrxivPreprintUrl(), eartharxivPreprintUrl(), ecoevorxivPreprintUrl())

export const crossrefPreprintDoi = (): fc.Arbitrary<CrossrefPreprintId['value']> =>
  crossrefPreprintId().map(id => id.value)

export const datacitePreprintDoi = (): fc.Arbitrary<DatacitePreprintId['value']> =>
  datacitePreprintId().map(id => id.value)

export const japanLinkCenterPreprintDoi = (): fc.Arbitrary<JapanLinkCenterPreprintId['value']> =>
  japanLinkCenterPreprintId().map(id => id.value)

export const advancePreprintId = (): fc.Arbitrary<AdvancePreprintId> =>
  doi(constant('31124')).map(doi => new AdvancePreprintId({ value: doi }))

export const africarxivPreprintId = (): fc.Arbitrary<AfricarxivPreprintId> =>
  fc.oneof(
    africarxivFigsharePreprintId(),
    africarxivOsfPreprintId(),
    africarxivUbuntunetPreprintId(),
    africarxivZenodoPreprintId(),
  )

export const africarxivPreprintUrl = (): fc.Arbitrary<[URL, AfricarxivPreprintId]> =>
  fc.oneof(africarxivFigsharePreprintUrl(), africarxivOsfPreprintUrl())

export const africarxivFigsharePreprintId = (): fc.Arbitrary<AfricarxivFigsharePreprintId> =>
  doi(constant('6084')).map(doi => new AfricarxivFigsharePreprintId({ value: doi }))

export const africarxivFigsharePreprintUrl = (): fc.Arbitrary<[URL, AfricarxivFigsharePreprintId]> =>
  fc
    .tuple(
      fc.string({ unit: fc.oneof(alphanumeric(), constant('-')), minLength: 1 }),
      fc.string({ unit: fc.oneof(alphanumeric(), constantFrom('_')), minLength: 1 }),
      fc.integer({ min: 1 }),
    )
    .map(([type, title, id]) => [
      new URL(`https://africarxiv.figshare.com/articles/${type}/${title}/${id}`),
      new AfricarxivFigsharePreprintId({ value: Doi(`10.6084/m9.figshare.${id}.v1`) }),
    ])

export const africarxivOsfPreprintId = (): fc.Arbitrary<AfricarxivOsfPreprintId> =>
  doi(constant('31730')).map(doi => new AfricarxivOsfPreprintId({ value: doi }))

export const africarxivOsfPreprintUrl = (): fc.Arbitrary<[URL, AfricarxivOsfPreprintId]> =>
  fc
    .string({ unit: alphanumeric(), minLength: 1 })
    .map(id => [
      new URL(`https://osf.io/preprints/africarxiv/${id}`),
      new AfricarxivOsfPreprintId({ value: Doi(`10.31730/osf.io/${id}`) }),
    ])

export const africarxivUbuntunetPreprintId = (): fc.Arbitrary<AfricarxivUbuntunetPreprintId> =>
  doi(constant('60763')).map(doi => new AfricarxivUbuntunetPreprintId({ value: doi }))

export const africarxivZenodoPreprintId = (): fc.Arbitrary<AfricarxivZenodoPreprintId> =>
  doi(constant('5281')).map(doi => new AfricarxivZenodoPreprintId({ value: doi }))

export const arcadiaSciencePreprintId = (): fc.Arbitrary<ArcadiaSciencePreprintId> =>
  doi(constant('57844')).map(doi => new ArcadiaSciencePreprintId({ value: doi }))

export const arxivPreprintId = (): fc.Arbitrary<ArxivPreprintId> =>
  doi(constant('48550')).map(doi => new ArxivPreprintId({ value: doi }))

export const arxivPreprintUrl = (): fc.Arbitrary<[URL, ArxivPreprintId]> =>
  fc
    .string({ unit: constantFrom('0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.'), minLength: 1 })
    .filter(suffix => isDoi(`10.48550/${suffix}`))
    .map(suffix => [
      new URL(`https://arxiv.org/abs/${suffix}`),
      new ArxivPreprintId({ value: Doi(`10.48550/arXiv.${suffix}`) }),
    ])

export const authoreaPreprintId = (): fc.Arbitrary<AuthoreaPreprintId> =>
  doi(constant('22541')).map(doi => new AuthoreaPreprintId({ value: doi }))

export const authoreaPreprintUrl = (): fc.Arbitrary<[URL, AuthoreaPreprintId]> =>
  authoreaPreprintId().map(id => [new URL(`https://www.authorea.com/doi/full/${encodeURIComponent(id.value)}`), id])

export const biorxivPreprintId = (): fc.Arbitrary<BiorxivPreprintId> =>
  doi(constantFrom('1101', '64898')).map(doi => new BiorxivPreprintId({ value: doi }))

export const biorxivPreprintUrl = (): fc.Arbitrary<[URL, BiorxivPreprintId]> =>
  fc
    .tuple(
      constantFrom('1101', '64898'),
      fc.string({ unit: constantFrom('0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.'), minLength: 1 }),
    )
    .map(([registrant, suffix]) => `10.${registrant}/${suffix}`)
    .filter(Predicate.compose(isDoi, hasRegistrant('1101', '64898')))
    .map(doi => [new URL(`https://www.biorxiv.org/content/${doi}`), new BiorxivPreprintId({ value: doi })])

export const chemrxivPreprintId = (): fc.Arbitrary<ChemrxivPreprintId> =>
  doi(constant('26434')).map(doi => new ChemrxivPreprintId({ value: doi }))

export const chemrxivPreprintUrl = (): fc.Arbitrary<URL> =>
  fc
    .string({ unit: alphanumeric(), minLength: 1 })
    .map(id => new URL(`https://chemrxiv.org/engage/chemrxiv/article-details/${id}`))

export const curvenotePreprintId = (): fc.Arbitrary<CurvenotePreprintId> =>
  doi(constant('62329')).map(doi => new CurvenotePreprintId({ value: doi }))

export const eartharxivPreprintId = (): fc.Arbitrary<EartharxivPreprintId> =>
  doi(constant('31223')).map(doi => new EartharxivPreprintId({ value: doi }))

export const eartharxivPreprintUrl = (): fc.Arbitrary<URL> =>
  fc.integer({ min: 1 }).map(id => new URL(`https://eartharxiv.org/repository/view/${id}/`))

export const ecoevorxivPreprintId = (): fc.Arbitrary<EcoevorxivPreprintId> =>
  doi(constant('32942')).map(doi => new EcoevorxivPreprintId({ value: doi }))

export const ecoevorxivPreprintUrl = (): fc.Arbitrary<URL> =>
  fc.integer({ min: 1 }).map(id => new URL(`https://ecoevorxiv.org/repository/view/${id}/`))

export const edarxivPreprintId = (): fc.Arbitrary<EdarxivPreprintId> =>
  doi(constant('35542')).map(doi => new EdarxivPreprintId({ value: doi }))

export const edarxivPreprintUrl = (): fc.Arbitrary<[URL, EdarxivPreprintId]> =>
  fc
    .tuple(
      fc.string({ unit: alphanumeric(), minLength: 1 }),
      fc.constantFrom('https://edarxiv.org', 'https://osf.io/preprints/edarxiv'),
    )
    .map(([id, baseUrl]) => [
      new URL(`${baseUrl}/${id}`),
      new EdarxivPreprintId({ value: Doi(`10.35542/osf.io/${id}`) }),
    ])

export const engrxivPreprintId = (): fc.Arbitrary<EngrxivPreprintId> =>
  doi(constant('31224')).map(doi => new EngrxivPreprintId({ value: doi }))

export const engrxivPreprintUrl = (): fc.Arbitrary<[URL, EngrxivPreprintId]> =>
  fc
    .integer({ min: 1 })
    .map(id => [
      new URL(`https://engrxiv.org/preprint/view/${id}`),
      new EngrxivPreprintId({ value: Doi(`10.31224/${id}`) }),
    ])

export const jmirPreprintId = (): fc.Arbitrary<JmirPreprintId> =>
  doi(constant('2196')).map(doi => new JmirPreprintId({ value: doi }))

export const jmirPreprintUrl = (): fc.Arbitrary<[URL, JmirPreprintId]> =>
  fc
    .integer({ min: 1 })
    .map(id => [
      new URL(`https://preprints.jmir.org/preprint/${id}`),
      new JmirPreprintId({ value: Doi(`10.2196/preprints.${id}`) }),
    ])

export const jxivPreprintId = (): fc.Arbitrary<JxivPreprintId> =>
  doi(constant('51094')).map(doi => new JxivPreprintId({ value: doi }))

export const jxivPreprintUrl = (): fc.Arbitrary<[URL, JxivPreprintId]> =>
  fc
    .integer({ min: 1 })
    .map(id => [
      new URL(`https://jxiv.jst.go.jp/index.php/jxiv/preprint/view/${id}`),
      new JxivPreprintId({ value: Doi(`10.51094/jxiv.${id}`) }),
    ])

export const lifecycleJournalPreprintId = (): fc.Arbitrary<LifecycleJournalPreprintId> =>
  doi(constantFrom('17605', '71240')).map(doi => new LifecycleJournalPreprintId({ value: doi }))

export const lifecycleJournalPreprintUrl = (): fc.Arbitrary<
  [URL, [OsfOrLifecycleJournalPreprintId, OsfPreprintsPreprintId]]
> =>
  fc
    .string({ unit: alphanumeric(), minLength: 1 })
    .map(id => [
      new URL(`https://osf.io/${id}`),
      [
        new OsfOrLifecycleJournalPreprintId({ value: Doi(`10.17605/osf.io/${id}`) }),
        new OsfPreprintsPreprintId({ value: Doi(`10.31219/osf.io/${id}`) }),
      ],
    ])

export const medrxivPreprintId = (): fc.Arbitrary<MedrxivPreprintId> =>
  doi(constantFrom('1101', '64898')).map(doi => new MedrxivPreprintId({ value: doi }))

export const medrxivPreprintUrl = (): fc.Arbitrary<[URL, MedrxivPreprintId]> =>
  fc
    .tuple(
      constantFrom('1101', '64898'),
      fc.string({ unit: constantFrom('0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.'), minLength: 1 }),
    )
    .map(([registrant, suffix]) => `10.${registrant}/${suffix}`)
    .filter(Predicate.compose(isDoi, hasRegistrant('1101', '64898')))
    .map(doi => [new URL(`https://www.medrxiv.org/content/${doi}`), new MedrxivPreprintId({ value: doi })])

export const metaarxivPreprintId = (): fc.Arbitrary<MetaarxivPreprintId> =>
  doi(constant('31222')).map(doi => new MetaarxivPreprintId({ value: doi }))

export const metaarxivPreprintUrl = (): fc.Arbitrary<[URL, MetaarxivPreprintId]> =>
  fc
    .string({ unit: alphanumeric(), minLength: 1 })
    .map(id => [
      new URL(`https://osf.io/preprints/metaarxiv/${id}`),
      new MetaarxivPreprintId({ value: Doi(`10.31222/osf.io/${id}`) }),
    ])

export const neurolibrePreprintId = (): fc.Arbitrary<NeurolibrePreprintId> =>
  doi(constant('55458')).map(doi => new NeurolibrePreprintId({ value: doi }))

export const neurolibrePreprintUrl = (): fc.Arbitrary<[URL, NeurolibrePreprintId]> =>
  fc
    .string({ unit: constantFrom('0', '1', '2', '3', '4', '5', '6', '7', '8', '9'), minLength: 1 })
    .map(id => [
      new URL(`https://neurolibre.org/papers/10.55458/neurolibre.${id}`),
      new NeurolibrePreprintId({ value: Doi(`10.55458/neurolibre.${id}`) }),
    ])

export const osfPreprintId = (): fc.Arbitrary<OsfPreprintId> =>
  doi(constant('17605')).map(doi => new OsfPreprintId({ value: doi }))

export const osfPreprintUrl = (): fc.Arbitrary<[URL, [OsfOrLifecycleJournalPreprintId, OsfPreprintsPreprintId]]> =>
  fc
    .string({ unit: alphanumeric(), minLength: 1 })
    .map(id => [
      new URL(`https://osf.io/${id}`),
      [
        new OsfOrLifecycleJournalPreprintId({ value: Doi(`10.17605/osf.io/${id}`) }),
        new OsfPreprintsPreprintId({ value: Doi(`10.31219/osf.io/${id}`) }),
      ],
    ])

export const osfPreprintsPreprintId = (): fc.Arbitrary<OsfPreprintsPreprintId> =>
  doi(constant('31219')).map(doi => new OsfPreprintsPreprintId({ value: doi }))

export const osfPreprintsPreprintUrl = (): fc.Arbitrary<
  [URL, [OsfOrLifecycleJournalPreprintId, OsfPreprintsPreprintId] | [OsfPreprintsPreprintId]]
> =>
  fc.oneof(
    fc
      .string({ unit: alphanumeric(), minLength: 1 })
      .map(id =>
        Tuple.make(
          new URL(`https://osf.io/${id}`),
          Tuple.make(
            new OsfOrLifecycleJournalPreprintId({ value: Doi(`10.17605/osf.io/${id}`) }),
            new OsfPreprintsPreprintId({ value: Doi(`10.31219/osf.io/${id}`) }),
          ),
        ),
      ),
    fc
      .string({ unit: alphanumeric(), minLength: 1 })
      .map(id =>
        Tuple.make(
          new URL(`https://osf.io/preprints/${id}`),
          Tuple.make(new OsfPreprintsPreprintId({ value: Doi(`10.31219/osf.io/${id}`) })),
        ),
      ),
  )

export const ktisisPreprintId = (): fc.Arbitrary<KtisisPreprintId> =>
  fc.tuple(fc.integer({ min: 1 }), fc.option(fc.integer({ min: 1 }), { nil: undefined })).map(
    ([item, version]) =>
      new KtisisPreprintId({
        value: `20.500.14279/${item}${version === undefined ? '' : `.${version}`}` as Handle<'20.500.14279'>,
      }),
  )

export const philsciPreprintId = (): fc.Arbitrary<PhilsciPreprintId> =>
  fc.integer({ min: 1 }).map(id => new PhilsciPreprintId({ value: id }))

export const philsciPreprintUrl = (): fc.Arbitrary<[URL, PhilsciPreprintId]> =>
  philsciPreprintId().map(id => [new URL(`https://philsci-archive.pitt.edu/${id.value}/`), id])

export const preprintsorgPreprintId = (): fc.Arbitrary<PreprintsorgPreprintId> =>
  doi(constant('20944')).map(doi => new PreprintsorgPreprintId({ value: doi }))

export const preprintsorgPreprintUrl = (): fc.Arbitrary<[URL, PreprintsorgPreprintId]> =>
  fc
    .tuple(
      fc.string({ unit: fc.oneof(alphanumeric(), constant('.')), minLength: 1 }).filter(id => !/^\.{1,2}$/.test(id)),
      fc.integer({ min: 1 }),
    )
    .map(([id, version]) => [
      new URL(`https://www.preprints.org/manuscript/${id}/v${version}`),
      new PreprintsorgPreprintId({ value: Doi(`10.20944/preprints${id}.v${version}`) }),
    ])

export const psyarxivPreprintId = (): fc.Arbitrary<PsyarxivPreprintId> =>
  doi(constant('31234')).map(doi => new PsyarxivPreprintId({ value: doi }))

export const psyarxivPreprintUrl = (): fc.Arbitrary<[URL, PsyarxivPreprintId]> =>
  fc
    .tuple(
      fc.string({ unit: alphanumeric(), minLength: 1 }),
      fc.constantFrom('https://psyarxiv.com', 'https://osf.io/preprints/psyarxiv'),
    )
    .map(([id, baseUrl]) => [
      new URL(`${baseUrl}/${id}`),
      new PsyarxivPreprintId({ value: Doi(`10.31234/osf.io/${id}`) }),
    ])

export const psychArchivesPreprintId = (): fc.Arbitrary<PsychArchivesPreprintId> =>
  doi(constant('23668')).map(doi => new PsychArchivesPreprintId({ value: doi }))

export const radialPreprintId = (): fc.Arbitrary<RadialPreprintId> =>
  doi(constant('82153')).map(doi => new RadialPreprintId({ value: doi }))

export const researchSquarePreprintId = (): fc.Arbitrary<ResearchSquarePreprintId> =>
  doi(constant('21203')).map(doi => new ResearchSquarePreprintId({ value: doi }))

export const researchSquarePreprintUrl = (): fc.Arbitrary<[URL, ResearchSquarePreprintId]> =>
  fc
    .tuple(fc.integer({ min: 1 }), fc.integer({ min: 1 }))
    .map(([id, version]) => [
      new URL(`https://www.researchsquare.com/article/rs-${id}/v${version}`),
      new ResearchSquarePreprintId({ value: Doi(`10.21203/rs.3.rs-${id}/v${version}`) }),
    ])

export const scieloPreprintId = (): fc.Arbitrary<ScieloPreprintId> =>
  doi(constant('1590')).map(doi => new ScieloPreprintId({ value: doi }))

export const scieloPreprintUrl = (): fc.Arbitrary<[URL, ScieloPreprintId]> =>
  fc
    .integer({ min: 1 })
    .map(id => [
      new URL(`https://preprints.scielo.org/index.php/scielo/preprint/view/${id}`),
      new ScieloPreprintId({ value: Doi(`10.1590/SciELOPreprints.${id}`) }),
    ])

export const scienceOpenPreprintId = (): fc.Arbitrary<ScienceOpenPreprintId> =>
  doi(constant('14293')).map(doi => new ScienceOpenPreprintId({ value: doi }))

export const scienceOpenPreprintUrl = (): fc.Arbitrary<[URL, ScienceOpenPreprintId]> =>
  scienceOpenPreprintId().map(({ value }) => [
    new URL(`https://www.scienceopen.com/hosted-document?doi=${encodeURIComponent(value)}`),
    new ScienceOpenPreprintId({ value }),
  ])

export const socarxivPreprintId = (): fc.Arbitrary<SocarxivPreprintId> =>
  doi(constant('31235')).map(doi => new SocarxivPreprintId({ value: doi }))

export const socarxivPreprintUrl = (): fc.Arbitrary<[URL, SocarxivPreprintId]> =>
  fc
    .string({ unit: alphanumeric(), minLength: 1 })
    .map(id => [
      new URL(`https://osf.io/preprints/socarxiv/${id}`),
      new SocarxivPreprintId({ value: Doi(`10.31235/osf.io/${id}`) }),
    ])

export const ssrnPreprintId = (): fc.Arbitrary<SsrnPreprintId> =>
  doi(constant('2139')).map(doi => new SsrnPreprintId({ value: doi }))

export const ssrnPreprintUrl = (): fc.Arbitrary<[URL, SsrnPreprintId]> =>
  fc
    .integer({ min: 1 })
    .map(id => [new URL(`https://ssrn.com/abstract=${id}`), new SsrnPreprintId({ value: Doi(`10.2139/ssrn.${id}`) })])

export const verixivPreprintId = (): fc.Arbitrary<VerixivPreprintId> =>
  doi(constant('12688')).map(doi => new VerixivPreprintId({ value: doi }))

export const techrxivPreprintId = (): fc.Arbitrary<TechrxivPreprintId> =>
  doi(constant('36227')).map(doi => new TechrxivPreprintId({ value: doi }))

export const techrxivPreprintUrl = (): fc.Arbitrary<[URL, TechrxivPreprintId]> =>
  techrxivPreprintId().map(id => [new URL(`https://www.techrxiv.org/doi/full/${encodeURIComponent(id.value)}`), id])

export const umsidaPreprintId = (): fc.Arbitrary<UmsidaPreprintId> =>
  doi(constant('21070')).map(doi => new UmsidaPreprintId({ value: doi }))

export const zenodoPreprintId = (): fc.Arbitrary<ZenodoPreprintId> =>
  doi(constant('5281')).map(doi => new ZenodoPreprintId({ value: doi }))

export const zenodoPreprintUrl = (): fc.Arbitrary<[URL, ZenodoPreprintId]> =>
  fc
    .integer({ min: 1 })
    .map(id => [
      new URL(`https://zenodo.org/records/${id}`),
      new ZenodoPreprintId({ value: Doi(`10.5281/zenodo.${id}`) }),
    ])

export const biorxivOrMedrxivPreprintId = (): fc.Arbitrary<BiorxivOrMedrxivPreprintId> =>
  doi(constantFrom('1101', '64898')).map(doi => new BiorxivOrMedrxivPreprintId({ value: doi }))

export const osfOrLifecycleJournalPreprintId = (): fc.Arbitrary<OsfOrLifecycleJournalPreprintId> =>
  doi(constant('17605')).map(doi => new OsfOrLifecycleJournalPreprintId({ value: doi }))

export const zenodoOrAfricarxivPreprintId = (): fc.Arbitrary<ZenodoOrAfricarxivPreprintId> =>
  doi(constant('5281')).map(doi => new ZenodoOrAfricarxivPreprintId({ value: doi }))

export const preprintId = (): fc.Arbitrary<PreprintId> =>
  fc.oneof(ktisisPreprintId(), philsciPreprintId(), preprintIdWithDoi())

export const preprintIdWithDoi = (): fc.Arbitrary<PreprintIdWithDoi> =>
  fc.oneof(
    advancePreprintId(),
    africarxivPreprintId(),
    arcadiaSciencePreprintId(),
    arxivPreprintId(),
    authoreaPreprintId(),
    biorxivPreprintId(),
    chemrxivPreprintId(),
    curvenotePreprintId(),
    eartharxivPreprintId(),
    ecoevorxivPreprintId(),
    edarxivPreprintId(),
    engrxivPreprintId(),
    jmirPreprintId(),
    jxivPreprintId(),
    lifecycleJournalPreprintId(),
    medrxivPreprintId(),
    metaarxivPreprintId(),
    neurolibrePreprintId(),
    osfPreprintId(),
    osfPreprintsPreprintId(),
    preprintsorgPreprintId(),
    psyarxivPreprintId(),
    psychArchivesPreprintId(),
    radialPreprintId(),
    researchSquarePreprintId(),
    scieloPreprintId(),
    scienceOpenPreprintId(),
    socarxivPreprintId(),
    ssrnPreprintId(),
    techrxivPreprintId(),
    umsidaPreprintId(),
    verixivPreprintId(),
    zenodoPreprintId(),
  )

export const indeterminatePreprintId = (): fc.Arbitrary<IndeterminatePreprintId> =>
  fc.oneof(ktisisPreprintId(), philsciPreprintId(), indeterminatePreprintIdWithDoi())

export const indeterminatePreprintIdWithDoi = (): fc.Arbitrary<IndeterminatePreprintIdWithDoi> =>
  fc.oneof(
    preprintIdWithDoi(),
    biorxivOrMedrxivPreprintId(),
    osfOrLifecycleJournalPreprintId(),
    zenodoOrAfricarxivPreprintId(),
  )

export const crossrefPreprintId = (): fc.Arbitrary<CrossrefPreprintId> =>
  fc.oneof(
    advancePreprintId(),
    africarxivOsfPreprintId(),
    authoreaPreprintId(),
    biorxivPreprintId(),
    chemrxivPreprintId(),
    curvenotePreprintId(),
    eartharxivPreprintId(),
    ecoevorxivPreprintId(),
    edarxivPreprintId(),
    engrxivPreprintId(),
    lifecycleJournalPreprintId().filter(id => hasRegistrant('71240')(id.value)) as fc.Arbitrary<never>,
    medrxivPreprintId(),
    metaarxivPreprintId(),
    neurolibrePreprintId(),
    osfPreprintsPreprintId(),
    preprintsorgPreprintId(),
    psyarxivPreprintId(),
    researchSquarePreprintId(),
    scieloPreprintId(),
    scienceOpenPreprintId(),
    socarxivPreprintId(),
    ssrnPreprintId(),
    techrxivPreprintId(),
    umsidaPreprintId(),
    verixivPreprintId(),
  )

export const datacitePreprintId = (): fc.Arbitrary<DatacitePreprintId> =>
  fc.oneof(
    africarxivFigsharePreprintId(),
    africarxivUbuntunetPreprintId(),
    africarxivZenodoPreprintId(),
    arcadiaSciencePreprintId(),
    arxivPreprintId(),
    lifecycleJournalPreprintId().filter(id => hasRegistrant('17605')(id.value)) as fc.Arbitrary<never>,
    osfPreprintId(),
    psychArchivesPreprintId(),
    zenodoPreprintId(),
  )

export const japanLinkCenterPreprintId = (): fc.Arbitrary<JapanLinkCenterPreprintId> => jxivPreprintId()

export const orcidId = (): fc.Arbitrary<OrcidId> =>
  fc
    .string({
      unit: fc.constantFrom('0', '1', '2', '3', '4', '5', '6', '7', '8', '9'),
      minLength: 4 + 4 + 4 + 3,
      maxLength: 4 + 4 + 4 + 3,
    })
    .map(value => mod11_2.generate(value).replaceAll(/.{4}(?=.)/g, '$&-'))
    .filter(isOrcidId)

export const sciProfilesId = (): fc.Arbitrary<SciProfilesId.SciProfilesId> =>
  fc.integer({ min: 1 }).map(String).map(SciProfilesId.SciProfilesId)

export const coarNotifyTargetPreprintId = (): fc.Arbitrary<CoarNotifyTargetPreprintId> =>
  fc.oneof(ktisisPreprintId(), preprintsorgPreprintId())

export const notACoarNotifyTargetPreprintId = (): fc.Arbitrary<Exclude<PreprintId, CoarNotifyTargetPreprintId>> =>
  fc.oneof(
    africarxivFigsharePreprintId(),
    africarxivOsfPreprintId(),
    africarxivZenodoPreprintId(),
    arcadiaSciencePreprintId(),
    authoreaPreprintId(),
    curvenotePreprintId(),
    jmirPreprintId(),
    jxivPreprintId(),
    philsciPreprintId(),
    psychArchivesPreprintId(),
    scienceOpenPreprintId(),
    ssrnPreprintId(),
    verixivPreprintId(),
    advancePreprintId(),
    africarxivUbuntunetPreprintId(),
    arxivPreprintId(),
    biorxivPreprintId(),
    chemrxivPreprintId(),
    eartharxivPreprintId(),
    ecoevorxivPreprintId(),
    edarxivPreprintId(),
    engrxivPreprintId(),
    lifecycleJournalPreprintId(),
    medrxivPreprintId(),
    metaarxivPreprintId(),
    neurolibrePreprintId(),
    osfPreprintId(),
    osfPreprintsPreprintId(),
    psyarxivPreprintId(),
    researchSquarePreprintId(),
    scieloPreprintId(),
    socarxivPreprintId(),
    techrxivPreprintId(),
    umsidaPreprintId(),
    zenodoPreprintId(),
  )

export const datasetId = (): fc.Arbitrary<Datasets.DatasetId> =>
  fc.oneof(dryadDatasetId(), scieloDatasetId(), zenodoDatasetId())

export const nonDatasetUrl = (): fc.Arbitrary<URL> =>
  fc.oneof(url(), supportedPreprintUrl().map(Tuple.get(0)), unsupportedPreprintUrl())

export const supportedDatasetUrl = (): fc.Arbitrary<[URL, Datasets.DatasetId]> =>
  fc.oneof(dryadDatasetUrl(), scieloDatasetUrl(), zenodoDatasetUrl())

export const dryadDatasetId = (): fc.Arbitrary<Datasets.DryadDatasetId> =>
  doi(constantFrom('5061', '5068', '6071', '6078', '6086', '7272', '7280', '7291', '15146', '25338', '25349')).map(
    doi => new Datasets.DryadDatasetId({ value: doi }),
  )

export const dryadDatasetUrl = (): fc.Arbitrary<[URL, Datasets.DryadDatasetId]> =>
  dryadDatasetId()
    .filter(id => !id.value.endsWith('/'))
    .map(id => [new URL(`https://datadryad.org/dataset/doi:${encodeURIComponent(id.value)}`), id])

export const scieloDatasetId = (): fc.Arbitrary<Datasets.ScieloDatasetId> =>
  doi(constantFrom('48331')).map(doi => new Datasets.ScieloDatasetId({ value: doi }))

export const scieloDatasetUrl = (): fc.Arbitrary<[URL, Datasets.ScieloDatasetId]> =>
  scieloDatasetId().map(id => [
    new URL(`https://data.scielo.org/dataset.xhtml?persistentId=doi:${encodeURIComponent(id.value)}`),
    id,
  ])

export const zenodoDatasetId = (): fc.Arbitrary<Datasets.ZenodoDatasetId> =>
  doi(constantFrom('5281')).map(doi => new Datasets.ZenodoDatasetId({ value: doi }))

export const zenodoDatasetUrl = (): fc.Arbitrary<[URL, Datasets.ZenodoDatasetId]> =>
  fc
    .integer({ min: 1 })
    .map(id => [
      new URL(`https://zenodo.org/records/${id}`),
      new Datasets.ZenodoDatasetId({ value: Doi(`10.5281/zenodo.${id}`) }),
    ])

export const fieldId = (): fc.Arbitrary<FieldId> => fc.constantFrom(...fieldIds)

export const subfieldId = (): fc.Arbitrary<SubfieldId> => fc.constantFrom(...subfieldIds)

export const topicId = (): fc.Arbitrary<TopicId> => fc.constantFrom(...topicIds)

export const careerStage = (): fc.Arbitrary<CareerStage> =>
  fc.record({ value: careerStageValue(), visibility: careerStageVisibility() })

export const careerStageValue = (): fc.Arbitrary<CareerStage['value']> => constantFrom('early', 'mid', 'late')

export const careerStageVisibility = (): fc.Arbitrary<CareerStage['visibility']> => constantFrom('public', 'restricted')

export const languages = (): fc.Arbitrary<Languages> =>
  fc.record({ value: nonEmptyString(), visibility: languagesVisibility() })

export const languagesVisibility = (): fc.Arbitrary<Languages['visibility']> => constantFrom('public', 'restricted')

export const location = (): fc.Arbitrary<Location> =>
  fc.record({ value: nonEmptyString(), visibility: locationVisibility() })

export const locationVisibility = (): fc.Arbitrary<Location['visibility']> => constantFrom('public', 'restricted')

export const researchInterests = (): fc.Arbitrary<ResearchInterests> =>
  fc.record({ value: nonEmptyString(), visibility: researchInterestsVisibility() })

export const researchInterestsVisibility = (): fc.Arbitrary<ResearchInterests['visibility']> =>
  constantFrom('public', 'restricted')

export const isOpenForRequests = (): fc.Arbitrary<IsOpenForRequests> =>
  fc.oneof(constant({ value: false }), fc.record({ value: constant(true), visibility: isOpenForRequestsVisibility() }))

export const isOpenForRequestsVisibility = (): fc.Arbitrary<
  Extract<IsOpenForRequests, { value: true }>['visibility']
> => constantFrom('public', 'restricted')

export const slackChannelId = (): fc.Arbitrary<Slack.ChannelId> => fc.string().map(id => Slack.ChannelId.make(id))

export const slackTimestamp = (): fc.Arbitrary<Slack.Timestamp> => fc.string().map(id => Slack.Timestamp.make(id))

export const slackUser = (): fc.Arbitrary<SlackUser> => fc.record({ name: name(), image: url(), profile: url() })

export const slackUserId = (): fc.Arbitrary<SlackUserId> =>
  fc.record({
    userId: nonEmptyString().map(id => Slack.UserId.make(id)),
    accessToken: redacted(nonEmptyString()),
    scopes: hashSet(nonEmptyString()),
  })

export const orcidToken = (): fc.Arbitrary<OrcidToken> =>
  fc.record({
    accessToken: nonEmptyString(),
    scopes: hashSet(nonEmptyString()),
  })

export const clubDetails = (): fc.Arbitrary<Clubs.ClubDetails> =>
  fc.record(
    {
      id: uuid(),
      status: constantFrom('active', 'inactive'),
      name: fc.record({
        language: languageCode(),
        text: name(),
      }),
      formerNames: nonEmptyArray(name()),
      slug: slug(),
      description: fc.record({
        language: languageCode(),
        text: html(),
      }),
      added: plainDate(),
      leads: nonEmptyArray(orcidId()),
      contact: emailAddress(),
      joinLink: url(),
    },
    { requiredKeys: ['id', 'name', 'slug', 'description', 'added', 'leads'] },
  )

export const clubName = (): fc.Arbitrary<Clubs.ClubName> =>
  fc.record({
    id: uuid(),
    language: languageCode(),
    name: name(),
    slug: slug(),
  })

export const pseudonym = (): fc.Arbitrary<Pseudonym> =>
  fc
    .record(
      {
        color: fc.constantFrom(...Pseudonyms.Color.literals),
        animal: fc.constantFrom(...Pseudonyms.Animal.literals),
        number: fc.nat(),
      },
      { requiredKeys: ['color', 'animal'] },
    )
    .map(({ color, animal, number }) =>
      number === undefined ? (`${color} ${animal}` as Pseudonym) : (`${color} ${animal} ${number}` as Pseudonym),
    )

export const profileId = (): fc.Arbitrary<ProfileId.ProfileId> => fc.oneof(orcidProfileId(), pseudonymProfileId())

export const orcidProfileId = (): fc.Arbitrary<ProfileId.OrcidProfileId> => orcidId().map(ProfileId.forOrcid)

export const pseudonymProfileId = (): fc.Arbitrary<ProfileId.PseudonymProfileId> =>
  pseudonym().map(ProfileId.forPseudonym)

export const dateTimeUtc = (): fc.Arbitrary<DateTime.Utc> => fc.date().map(DateTime.fromDateUnsafe)

export const year = (): fc.Arbitrary<number> => fc.integer({ min: -271820, max: 275759 })

export const plainYearMonth = (): fc.Arbitrary<Temporal.PlainYearMonth> =>
  fc
    .record({
      year: year(),
      month: fc.integer({ min: 1, max: 12 }),
    })
    .map(args => Temporal.PlainYearMonth.from(args))

export const plainDate = (): fc.Arbitrary<Temporal.PlainDate> =>
  fc
    .record({
      year: year(),
      month: fc.integer({ min: 1, max: 12 }),
      day: fc.integer({ min: 1, max: 31 }),
    })
    .map(args => Temporal.PlainDate.from(args))

export const plainTime = (): fc.Arbitrary<Temporal.PlainTime> =>
  fc
    .record({
      hour: fc.integer({ min: 0, max: 23 }),
      minute: fc.integer({ min: 0, max: 59 }),
      second: fc.integer({ min: 0, max: 59 }),
      millisecond: fc.integer({ min: 0, max: 999 }),
      microsecond: fc.integer({ min: 0, max: 999 }),
      nanosecond: fc.integer({ min: 0, max: 999 }),
    })
    .map(args => Temporal.PlainTime.from(args))

export const plainDateTime = (): fc.Arbitrary<Temporal.PlainDateTime> =>
  fc.tuple(plainDate(), plainTime()).map(([plainDate, plainTime]) => plainDate.toPlainDateTime(plainTime))

export const instant = (): fc.Arbitrary<Temporal.Instant> =>
  fc
    .date()
    .filter(date => Number.between(date.getUTCFullYear(), { minimum: -271820, maximum: 275759 }))
    .map(date => Temporal.Instant.from(date.toISOString()))

export const origin = (): fc.Arbitrary<URL> => url().map(url => new URL(url.origin))

export const url = (): fc.Arbitrary<URL> => fc.webUrl({ withQueryParameters: true }).map(url => new URL(url))

export const requestMethod = (): fc.Arbitrary<HttpMethod.HttpMethod> =>
  constantFrom('DELETE', 'GET', 'HEAD', 'OPTIONS', 'PATCH', 'POST', 'PUT')

const headerName = () =>
  fc.string({
    unit: fc.string({ minLength: 1, maxLength: 1 }).filter(char => /^[\^_`a-zA-Z\-0-9!#$%&'*+.|~]$/.test(char)),
    minLength: 1,
  })

export const headers = (include: fc.Arbitrary<Record<string, string>> = constant({})) =>
  fc
    .tuple(
      fc.option(fc.dictionary(headerName(), fc.lorem()), { nil: undefined }).map(init =>
        Object.defineProperties(new Headers(init), {
          [fc.toStringMethod]: { value: () => fc.stringify(init) },
        }),
      ),
      include,
    )
    .map(([headers, include]) => {
      Object.entries(include).forEach(([key, value]) => {
        headers.set(key, value)
      })
      return headers
    })

export const statusCode = (): fc.Arbitrary<StatusCodes.StatusCode> =>
  constantFrom(...StatusCodes.StatusCodes.filter(status => status >= 200))

export const cacheableStatusCode = (): fc.Arbitrary<StatusCodes.CacheableStatusCodes> =>
  statusCode().filter(StatusCodes.isCacheable)

export const nonCacheableStatusCode = (): fc.Arbitrary<StatusCodes.NonCacheableStatusCodes> =>
  statusCode().filter(StatusCodes.isNonCacheable)

export const fetchRequest = ({
  headers: headers_,
  method: method_,
  url: url_,
}: {
  headers?: fc.Arbitrary<Headers>
  method?: fc.Arbitrary<string>
  url?: fc.Arbitrary<URL>
} = {}): fc.Arbitrary<Request> =>
  fc
    .record({
      headers: headers_ ?? headers(),
      method: method_ ?? requestMethod(),
      url: url_ ?? url(),
    })
    .map(args => {
      return Object.defineProperties(new Request(args.url, args), {
        [fc.toStringMethod]: { value: () => fc.stringify({ ...args, headers: { ...args.headers } }) },
      })
    })

export const fetchResponse = ({
  headers: headers_,
  status,
  json,
  body,
}: {
  headers?: fc.Arbitrary<Headers>
  status?: fc.Arbitrary<StatusCodes.StatusCode>
  json?: fc.Arbitrary<Json>
  body?: fc.Arbitrary<BodyInit>
} = {}): fc.Arbitrary<Response> =>
  fc
    .record({
      headers: headers_ ?? headers(),
      status:
        status ??
        statusCode().filter(status =>
          (json ?? body)
            ? ![StatusCodes.NoContent, StatusCodes.ResetContent].includes(status as never) &&
              (status < 300 || status >= 400)
            : true,
        ),
      body: json ? json.map(JSON.stringify) : (body ?? fc.string()),
    })
    .map(args => {
      return Object.defineProperties(
        new Response(
          ![StatusCodes.NoContent, StatusCodes.ResetContent].includes(args.status as never) &&
            (args.status < 300 || args.status >= 400)
            ? args.body
            : undefined,
          {
            headers: args.headers,
            status: args.status,
          },
        ),
        {
          [fc.toStringMethod]: { value: () => fc.stringify({ ...args, headers: { ...args.headers } }) },
        },
      )
    })

export const nonEmptyArray = <T>(
  arb: fc.Arbitrary<T>,
  constraints: fc.ArrayConstraints = {},
): fc.Arbitrary<Array.NonEmptyArray<T>> => fc.array(arb, { minLength: 1, ...constraints }).filter(Array.isArrayNonEmpty)

export const nonEmptyString = (): fc.Arbitrary<NonEmptyString> => fc.string({ minLength: 1 }).filter(isNonEmptyString)

export const nonEmptyTrimmedString = (): fc.Arbitrary<NonEmptyString> =>
  fc
    .string({ minLength: 1 })
    .map(string => string.trim())
    .filter(isNonEmptyString)

export const name = (): fc.Arbitrary<Name> =>
  fc
    .string({ minLength: 1 })
    .map(string => string.replaceAll(/\s+/g, ' ').trim())
    .filter(Schema.is(NameSchema))

export const slug = (): fc.Arbitrary<Slug> =>
  fc
    .array(
      fc.mapToConstant(
        { num: 26, build: v => String.fromCodePoint(v + 0x61) },
        { num: 10, build: v => String.fromCodePoint(v + 0x30) },
      ),
      { minLength: 1 },
    )
    .map(Array.join('-'))
    .map(slug => SlugSchema.make(slug))

export const blankHtml = (): fc.Arbitrary<string> => {
  const whitespace = constantFrom(' ', '&nbsp;', ' ', '<br>', '<br />')

  const { block } = fc.letrec<{ inline: string; block: string }>(tie => ({
    inline: fc.oneof(
      { depthSize: 'small', maxDepth: 3 },
      whitespace,
      fc
        .tuple(constantFrom('a', 'b', 'em', 'i', 'strong', 'sub', 'sup'), fc.array(tie('inline'), { maxLength: 3 }))
        .map(([tag, children]) => `<${tag}>${children.join('')}</${tag}>`),
    ),
    block: fc.oneof(
      { depthSize: 'small', maxDepth: 2 },
      fc
        .tuple(constantFrom('h1', 'h2', 'h3', 'p'), fc.array(tie('inline'), { maxLength: 3 }))
        .map(([tag, children]) => `<${tag}>${children.join('')}</${tag}>`),
      fc
        .tuple(constantFrom('ol', 'ul'), nonEmptyArray(fc.array(tie('block'), { maxLength: 2 }), { maxLength: 3 }))
        .map(([tag, items]) => `<${tag}>${items.map(children => `<li>${children.join('')}</li>`).join('')}</${tag}>`),
    ),
  }))

  return fc
    .tuple(fc.array(block, { maxLength: 3 }), constantFrom('', '\n'))
    .map(([blocks, separator]) => blocks.join(separator))
}

export const nonEmptyStringOf = (charArb: fc.Arbitrary<string>): fc.Arbitrary<NonEmptyString> =>
  fc.string({ unit: charArb, minLength: 1 }).filter(isNonEmptyString)

export const languageCode = (): fc.Arbitrary<LanguageCode> => constantFrom(...ISO6391.getAllCodes())

export const orcidLocale = (): fc.Arbitrary<OrcidLocale.OrcidLocale> => constantFrom(...OrcidLocale.OrcidLocales)

export const contentfulId = (): fc.Arbitrary<ContentfulId> =>
  fc.stringMatching(/^[A-Za-z0-9_-]+$/).map(id => ContentfulId.make(id))

export const contentfulConfig = (): fc.Arbitrary<typeof ContentfulConfig.Service> =>
  fc.record({
    accessToken: redacted(fc.string()),
    previewAccessToken: redacted(fc.string()),
    environmentId: contentfulId(),
    spaceId: contentfulId(),
  })

export const cmsPage = (): fc.Arbitrary<Page> =>
  fc.record({
    title: html(),
    html: html(),
    locale: supportedLocale(),
    js: hashSet(fc.constantFrom('flourish-embed.js', 'youtube-embed.js')),
  })

export const ghostPage = (): fc.Arbitrary<GhostPage.GhostPage> =>
  fc.record({
    html: html(),
    locale: supportedLocale(),
  })

export const publicPersona = ({
  name: personaName,
}: {
  name?: fc.Arbitrary<Prereviewers.PublicPersona['name']>
} = {}): fc.Arbitrary<Prereviewers.PublicPersona> =>
  fc
    .record({
      orcidId: orcidId(),
      name: personaName ?? maybe(name()),
    })
    .map(args => new Prereviewers.PublicPersona(args))

export const pseudonymPersona = (): fc.Arbitrary<Prereviewers.PseudonymPersona> =>
  fc
    .record({
      pseudonym: pseudonym(),
    })
    .map(args => new Prereviewers.PseudonymPersona(args))

export const persona = (): fc.Arbitrary<Prereviewers.Persona> => fc.oneof(publicPersona(), pseudonymPersona())

export const user = ({ orcid: userOrcid }: { orcid?: fc.Arbitrary<User['orcid']> } = {}): fc.Arbitrary<User> =>
  fc.record({ orcid: userOrcid ?? orcidId() })

export const userOnboarding = ({
  seenMyDetailsPage,
}: {
  seenMyDetailsPage?: fc.Arbitrary<UserOnboarding['seenMyDetailsPage']>
} = {}): fc.Arbitrary<UserOnboarding> =>
  fc.record({
    seenMyDetailsPage: seenMyDetailsPage ?? fc.boolean(),
  })

export const email = (): fc.Arbitrary<Nodemailer.Email> =>
  fc.record({
    from: fc.record({ name: nonEmptyTrimmedString(), address: emailAddress() }),
    to: fc.record({ name: nonEmptyTrimmedString(), address: emailAddress() }),
    subject: nonEmptyTrimmedString(),
    text: nonEmptyTrimmedString(),
    html: html(),
  })

export const preprint = ({ authors }: { authors?: Arbitrary<Preprint['authors']> } = {}): fc.Arbitrary<Preprint> =>
  fc
    .record(
      {
        abstract: fc.record({
          language: languageCode(),
          text: html(),
        }),
        authors:
          authors ??
          nonEmptyArray(
            fc.record(
              {
                name: name(),
                orcid: orcidId(),
              },
              { requiredKeys: ['name'] },
            ),
          ),
        id: preprintId(),
        posted: plainDate(),
        title: fc.record({
          language: languageCode(),
          text: html(),
        }),
        url: url(),
      },
      { requiredKeys: ['authors', 'id', 'posted', 'title', 'url'] },
    )
    .map(args => Preprint(args))

export const withdrawnPreprint = (): fc.Arbitrary<WithdrawnPreprint> =>
  fc
    .record(
      {
        abstract: fc.record({
          language: languageCode(),
          text: html(),
        }),
        authors: nonEmptyArray(
          fc.record(
            {
              name: name(),
              orcid: orcidId(),
            },
            { requiredKeys: ['name'] },
          ),
        ),
        id: preprintId(),
        posted: plainDate(),
        title: fc.record({
          language: languageCode(),
          text: html(),
        }),
      },
      { requiredKeys: ['id'] },
    )
    .map(args => WithdrawnPreprint(args))

export const preprintTitle = ({ id }: { id?: fc.Arbitrary<PreprintId> } = {}): fc.Arbitrary<PreprintTitle> =>
  fc
    .record({
      id: id ?? preprintId(),
      language: languageCode(),
      title: html(),
    })
    .map(args => PreprintTitle(args))

export const withdrawnPreprintTitle = ({
  id,
}: { id?: fc.Arbitrary<PreprintId> } = {}): fc.Arbitrary<WithdrawnPreprintTitle> =>
  fc
    .record(
      {
        id: id ?? preprintId(),
        title: fc.record({
          language: languageCode(),
          text: html(),
        }),
      },
      { requiredKeys: ['id'] },
    )
    .map(args => WithdrawnPreprintTitle(args))

export const availablePreprint = (): fc.Arbitrary<AvailablePreprint> =>
  fc
    .record({
      id: preprintId(),
      language: languageCode(),
      title: html(),
      url: url(),
    })
    .map(args => new AvailablePreprint(args))

export const dataset = (): fc.Arbitrary<Datasets.Dataset> =>
  fc
    .record(
      {
        abstract: fc.record({
          language: languageCode(),
          text: html(),
        }),
        authors: nonEmptyArray(
          fc.record(
            {
              name: name(),
              orcid: orcidId(),
            },
            { requiredKeys: ['name'] },
          ),
        ),
        id: datasetId(),
        posted: fc.oneof(plainDate(), plainYearMonth(), year()),
        title: fc.record({
          language: languageCode(),
          text: html(),
        }),
        url: url(),
      },
      { requiredKeys: ['authors', 'id', 'posted', 'title', 'url'] },
    )
    .map(args => new Datasets.Dataset(args))

export const datasetTitle = (): fc.Arbitrary<Datasets.DatasetTitle> =>
  fc
    .record({
      id: datasetId(),
      language: languageCode(),
      title: html(),
    })
    .map(args => new Datasets.DatasetTitle(args))

export const prereview = ({
  preprintId: _preprintId,
}: {
  preprintId?: fc.Arbitrary<AvailablePreprint['id']>
} = {}): fc.Arbitrary<Prereview> =>
  fc
    .record({
      authors: fc.record({
        named: nonEmptyArray(fc.record({ name: name(), orcid: orcidId() }, { requiredKeys: ['name'] })),
        anonymous: fc.integer({ min: 0 }),
      }),
      doi: doi(),
      id: fc.integer(),
      language: fc.option(languageCode(), { nil: undefined }),
      license: constantFrom('CC-BY-4.0', 'CC0-1.0'),
      live: fc.boolean(),
      published: plainDate(),
      preprint: fc
        .record({
          id: _preprintId ?? preprintId(),
          language: languageCode(),
          title: html(),
          url: url(),
        })
        .map(args => new AvailablePreprint(args)),
      requested: fc.boolean(),
      structured: fc.boolean(),
      text: html(),
    })
    .map(args => new Prereview(args))

export const prereviewOfAnyPreprint = (): fc.Arbitrary<Prereview> =>
  fc
    .tuple(
      prereview(),
      fc.oneof(
        availablePreprint(),
        indeterminatePreprintId().map(id => new NoLongerAvailablePreprint({ id })),
        fc
          .record(
            { id: preprintId(), title: fc.record({ language: languageCode(), text: html() }) },
            { requiredKeys: ['id'] },
          )
          .map(args => new PreprintReviewWithdrawnPreprint(args)),
      ),
    )
    .map(([review, preprint]) => new Prereview({ ...review, preprint }))

export const publishedPreprintReview = ({
  preprintId: _preprintId,
}: {
  preprintId?: fc.Arbitrary<AvailablePreprint['id']>
} = {}): fc.Arbitrary<PublishedPreprintReview> =>
  fc
    .record({
      authors: fc.record({ named: nonEmptyArray(persona()), anonymous: fc.integer({ min: 0 }) }),
      competingInterests: fc.oneof(
        fc.record({ _tag: constant('Yes'), comment: nonEmptyString() }),
        fc.record({ _tag: constantFrom('No', 'NotAnswered') }),
      ),
      content: fc.record({ _tag: constant('Full'), text: html() }),
      doi: doi(),
      id: fc.oneof(fc.integer(), uuid()),
      license: constantFrom('CC-BY-4.0', 'CC0-1.0'),
      live: fc.boolean(),
      published: fc.oneof(instant(), plainDate()),
      preprint: fc
        .record({
          id: _preprintId ?? preprintId(),
          language: languageCode(),
          title: html(),
          url: url(),
        })
        .map(args => new AvailablePreprint(args)),
      requested: fc.boolean(),
      topics: fc.array(topicId()),
      useOfAi: fc.oneof(
        fc.record({ _tag: constant('Yes'), comment: maybe(nonEmptyString()) }),
        fc.record({ _tag: constantFrom('No', 'NotAnswered') }),
      ),
    })
    .map(args => new PublishedPreprintReview(args))

export const publishedPreprintReviewOfAnyPreprint = (): fc.Arbitrary<PublishedPreprintReview> =>
  fc
    .tuple(
      publishedPreprintReview(),
      fc.oneof(
        availablePreprint(),
        indeterminatePreprintId().map(id => new NoLongerAvailablePreprint({ id })),
        fc
          .record(
            { id: preprintId(), title: fc.record({ language: languageCode(), text: html() }) },
            { requiredKeys: ['id'] },
          )
          .map(args => new PreprintReviewWithdrawnPreprint(args)),
      ),
    )
    .map(([review, preprint]) => new PublishedPreprintReview({ ...review, preprint }))

export const publishedDatasetReview = ({
  author,
}: {
  author?: fc.Arbitrary<DatasetReviews.PublishedReview['author']>
} = {}): fc.Arbitrary<DatasetReviews.PublishedReview> =>
  fc.record({
    author: author ?? fc.record({ orcidId: orcidId(), persona: constantFrom('public', 'pseudonym') }),
    clubId: maybe(uuid()),
    dataset: datasetId(),
    doi: doi(),
    id: uuid(),
    questions: fc.record({
      qualityRating: maybe(
        fc.record({
          rating: constantFrom('excellent', 'fair', 'poor', 'unsure'),
          detail: maybe(nonEmptyString()),
        }),
      ),
      answerToIfTheDatasetFollowsFairAndCarePrinciples: fc.record({
        answer: constantFrom('yes', 'partly', 'no', 'unsure'),
        detail: maybe(nonEmptyString()),
      }),
      answerToIfTheDatasetHasEnoughMetadata: maybe(
        fc.record({
          answer: constantFrom('yes', 'partly', 'no', 'unsure'),
          detail: maybe(nonEmptyString()),
        }),
      ),
      answerToIfTheDatasetHasTrackedChanges: maybe(
        fc.record({
          answer: constantFrom('yes', 'partly', 'no', 'unsure'),
          detail: maybe(nonEmptyString()),
        }),
      ),
      answerToIfTheDatasetHasDataCensoredOrDeleted: maybe(
        fc.record({
          answer: constantFrom('yes', 'partly', 'no', 'unsure'),
          detail: maybe(nonEmptyString()),
        }),
      ),
      answerToIfTheDatasetIsAppropriateForThisKindOfResearch: maybe(
        fc.record({
          answer: constantFrom('yes', 'partly', 'no', 'unsure'),
          detail: maybe(nonEmptyString()),
        }),
      ),
      answerToIfTheDatasetSupportsRelatedConclusions: maybe(
        fc.record({
          answer: constantFrom('yes', 'partly', 'no', 'unsure'),
          detail: maybe(nonEmptyString()),
        }),
      ),
      answerToIfTheDatasetIsDetailedEnough: maybe(
        fc.record({
          answer: constantFrom('yes', 'partly', 'no', 'unsure'),
          detail: maybe(nonEmptyString()),
        }),
      ),
      answerToIfTheDatasetIsErrorFree: maybe(
        fc.record({
          answer: constantFrom('yes', 'partly', 'no', 'unsure'),
          detail: maybe(nonEmptyString()),
        }),
      ),
      answerToIfTheDatasetMattersToItsAudience: maybe(
        fc.record({
          answer: constantFrom('very-consequential', 'somewhat-consequential', 'not-consequential', 'unsure'),
          detail: maybe(nonEmptyString()),
        }),
      ),
      answerToIfTheDatasetIsReadyToBeShared: maybe(
        fc.record({
          answer: constantFrom('yes', 'no', 'unsure'),
          detail: maybe(nonEmptyString()),
        }),
      ),
      answerToIfTheDatasetIsMissingAnything: maybe(nonEmptyString()),
    }),
    competingInterests: maybe(nonEmptyString()),
    license: constantFrom('CC-BY-4.0', 'CC0-1.0'),
    generativeAiIdeas: maybe(
      declaredIfAiWasUsedToGenerateNewIdeasForADatasetReview().map(Struct.get('generativeAiIdeas')),
    ),
    published: plainDate(),
  })

export const publishedDatasetReviewDetails = (): fc.Arbitrary<DatasetReviews.PublishedReviewDetails> =>
  fc.record({
    doi: doi(),
    id: uuid(),
    persona: constantFrom('public', 'pseudonym'),
  })

export const datasetReviewPreview = ({
  author,
}: {
  author?: fc.Arbitrary<DatasetReviews.DatasetReviewPreview['author']>
} = {}): fc.Arbitrary<DatasetReviews.DatasetReviewPreview> =>
  fc.record<DatasetReviews.DatasetReviewPreview>({
    author: author ?? fc.record({ orcidId: orcidId(), persona: constantFrom('public', 'pseudonym') }),
    authorsToInvite: maybe(nonEmptyArray(name())),
    dataset: datasetId(),
    competingInterests: competingInterestsForADatasetReviewWereDeclared().map(Struct.get('competingInterests')),
    qualityRating: ratedTheQualityOfTheDataset().map(Struct.pick(['rating', 'detail'])),
    answerToIfTheDatasetFollowsFairAndCarePrinciples: answeredIfTheDatasetFollowsFairAndCarePrinciples().map(
      Struct.pick(['answer', 'detail']),
    ),
    answerToIfTheDatasetHasEnoughMetadata: answeredIfTheDatasetHasEnoughMetadata().map(
      Struct.pick(['answer', 'detail']),
    ),
    answerToIfTheDatasetHasTrackedChanges: answeredIfTheDatasetHasTrackedChanges().map(
      Struct.pick(['answer', 'detail']),
    ),
    answerToIfTheDatasetHasDataCensoredOrDeleted: answeredIfTheDatasetHasDataCensoredOrDeleted().map(
      Struct.pick(['answer', 'detail']),
    ),
    answerToIfTheDatasetIsAppropriateForThisKindOfResearch:
      answeredIfTheDatasetIsAppropriateForThisKindOfResearch().map(Struct.pick(['answer', 'detail'])),
    answerToIfTheDatasetSupportsRelatedConclusions: answeredIfTheDatasetSupportsRelatedConclusions().map(
      Struct.pick(['answer', 'detail']),
    ),
    answerToIfTheDatasetIsDetailedEnough: answeredIfTheDatasetIsDetailedEnough().map(Struct.pick(['answer', 'detail'])),
    answerToIfTheDatasetIsErrorFree: answeredIfTheDatasetIsErrorFree().map(Struct.pick(['answer', 'detail'])),
    answerToIfTheDatasetMattersToItsAudience: answeredIfTheDatasetMattersToItsAudience().map(
      Struct.pick(['answer', 'detail']),
    ),
    answerToIfTheDatasetIsReadyToBeShared: answeredIfTheDatasetIsReadyToBeShared().map(
      Struct.pick(['answer', 'detail']),
    ),
    answerToIfTheDatasetIsMissingAnything: answeredIfTheDatasetIsMissingAnything().map(Struct.get('answer')),
    generativeAiIdeas: declaredIfAiWasUsedToGenerateNewIdeasForADatasetReview().map(Struct.get('generativeAiIdeas')),
    license: constantFrom('CC-BY-4.0', 'CC0-1.0'),
  })

export const datasetReviewDataForZenodoRecord = ({
  author,
  otherAuthors,
}: {
  author?: fc.Arbitrary<DatasetReviews.DataForZenodoRecord['author']>
  otherAuthors?: fc.Arbitrary<DatasetReviews.DataForZenodoRecord['otherAuthors']>
} = {}): fc.Arbitrary<DatasetReviews.DataForZenodoRecord> =>
  fc.record({
    author: author ?? fc.record({ orcidId: orcidId(), persona: constantFrom('public', 'pseudonym') }),
    otherAuthors:
      otherAuthors ??
      fc.option(fc.array(fc.record({ orcidId: orcidId(), persona: constantFrom('public', 'pseudonym') })), {
        nil: undefined,
      }),
    anonymousAuthors: fc.option(fc.integer({ min: 0 }), { nil: undefined }),
    dataset: datasetId(),
    datasetReviewId: uuid(),
    competingInterests: competingInterestsForADatasetReviewWereDeclared().map(Struct.get('competingInterests')),
    qualityRating: maybe(ratedTheQualityOfTheDataset().map(Struct.pick(['rating', 'detail']))),
    answerToIfTheDatasetFollowsFairAndCarePrinciples: answeredIfTheDatasetFollowsFairAndCarePrinciples().map(
      Struct.pick(['answer', 'detail']),
    ),
    answerToIfTheDatasetHasEnoughMetadata: maybe(
      answeredIfTheDatasetHasEnoughMetadata().map(Struct.pick(['answer', 'detail'])),
    ),
    answerToIfTheDatasetHasTrackedChanges: maybe(
      answeredIfTheDatasetHasTrackedChanges().map(Struct.pick(['answer', 'detail'])),
    ),
    answerToIfTheDatasetHasDataCensoredOrDeleted: maybe(
      answeredIfTheDatasetHasDataCensoredOrDeleted().map(Struct.pick(['answer', 'detail'])),
    ),
    answerToIfTheDatasetIsAppropriateForThisKindOfResearch: maybe(
      answeredIfTheDatasetIsAppropriateForThisKindOfResearch().map(Struct.pick(['answer', 'detail'])),
    ),
    answerToIfTheDatasetSupportsRelatedConclusions: maybe(
      answeredIfTheDatasetSupportsRelatedConclusions().map(Struct.pick(['answer', 'detail'])),
    ),
    answerToIfTheDatasetIsDetailedEnough: maybe(
      answeredIfTheDatasetIsDetailedEnough().map(Struct.pick(['answer', 'detail'])),
    ),
    answerToIfTheDatasetIsErrorFree: maybe(answeredIfTheDatasetIsErrorFree().map(Struct.pick(['answer', 'detail']))),
    answerToIfTheDatasetMattersToItsAudience: maybe(
      answeredIfTheDatasetMattersToItsAudience().map(Struct.pick(['answer', 'detail'])),
    ),
    answerToIfTheDatasetIsReadyToBeShared: maybe(
      answeredIfTheDatasetIsReadyToBeShared().map(Struct.pick(['answer', 'detail'])),
    ),
    answerToIfTheDatasetIsMissingAnything: answeredIfTheDatasetIsMissingAnything().map(Struct.get('answer')),
    license: constantFrom('CC-BY-4.0', 'CC0-1.0'),
    generativeAiIdeas: maybe(
      declaredIfAiWasUsedToGenerateNewIdeasForADatasetReview().map(Struct.get('generativeAiIdeas')),
    ),
  })

export const receivedReviewRequest = ({
  subject,
}: {
  subject?: fc.Arbitrary<ReviewRequests.ReceivedReviewRequest['subject']>
} = {}): fc.Arbitrary<ReviewRequests.ReceivedReviewRequest> =>
  fc.record({
    id: uuid(),
    subject: subject ?? fc.oneof(doi(), handle()),
  })

export const reviewRequestForAPreprintToAcknowledgeDetails = (): fc.Arbitrary<
  Extract<ReviewRequestToAcknowledgeDetails, { _tag: 'ReviewRequestForAPreprintToAcknowledge' }>
> =>
  fc.record({
    _tag: constant('ReviewRequestForAPreprintToAcknowledge'),
    requester: fc.record({ name: name(), emailAddress: emailAddress() }),
    preprintId: indeterminatePreprintId(),
  })

export const reviewRequestForADatasetToAcknowledgeDetails = (): fc.Arbitrary<
  Extract<ReviewRequestToAcknowledgeDetails, { _tag: 'ReviewRequestForADatasetToAcknowledge' }>
> =>
  fc.record({
    _tag: constant('ReviewRequestForADatasetToAcknowledge'),
    requester: fc.record({ name: name(), emailAddress: emailAddress() }),
    datasetId: datasetId(),
  })

export const reviewRequestToCategorize = (): fc.Arbitrary<ReviewRequests.ReviewRequestToCategorize> =>
  fc.record({ subject: preprintTitle() })

export const prereviewerAuthor = ({ persona }: { persona?: 'public' | 'pseudonym' } = {}): fc.Arbitrary<
  Extract<ReviewRequestToShareOnTheCommunitySlackDetails['author'], { _tag: 'Prereviewer' }>
> =>
  fc.record({
    _tag: constant('Prereviewer'),
    orcidId: orcidId(),
    persona: persona !== undefined ? constant(persona) : constantFrom('public', 'pseudonym'),
  })

export const requesterAuthor = (): fc.Arbitrary<
  Extract<ReviewRequestToShareOnTheCommunitySlackDetails['author'], { _tag: 'Requester' }>
> => fc.record({ _tag: constant('Requester'), name: maybe(name()) })

export const reviewRequestForAPreprintToShareOnTheCommunitySlackDetails = ({
  author,
}: {
  author?: fc.Arbitrary<ReviewRequestToShareOnTheCommunitySlackDetails['author']>
} = {}): fc.Arbitrary<
  Extract<ReviewRequestToShareOnTheCommunitySlackDetails, { _tag: 'ReviewRequestForAPreprintToShare' }>
> =>
  fc.record({
    _tag: constant('ReviewRequestForAPreprintToShare'),
    author: author ?? fc.oneof(prereviewerAuthor(), requesterAuthor()),
    preprintId: indeterminatePreprintId(),
  })

export const reviewRequestForADatasetToShareOnTheCommunitySlackDetails = (): fc.Arbitrary<
  Extract<ReviewRequestToShareOnTheCommunitySlackDetails, { _tag: 'ReviewRequestForADatasetToShare' }>
> =>
  fc.record({
    _tag: constant('ReviewRequestForADatasetToShare'),
    author: requesterAuthor(),
    datasetId: datasetId(),
  })

export const reviewRequestForAPreprintToShareOnTheCommunitySlack = (): fc.Arbitrary<
  Extract<ReviewRequests.ReviewRequestToShareOnTheCommunitySlack, { _tag: 'ReviewRequestForAPreprintToShare' }>
> => fc.record({ _tag: constant('ReviewRequestForAPreprintToShare'), author: maybe(name()), preprint: preprint() })

export const reviewRequestForADatasetToShareOnTheCommunitySlack = (): fc.Arbitrary<
  Extract<ReviewRequests.ReviewRequestToShareOnTheCommunitySlack, { _tag: 'ReviewRequestForADatasetToShare' }>
> => fc.record({ _tag: constant('ReviewRequestForADatasetToShare'), author: maybe(name()), dataset: dataset() })

export const reviewRequestToShareOnTheCommunitySlack =
  (): fc.Arbitrary<ReviewRequests.ReviewRequestToShareOnTheCommunitySlack> =>
    fc.oneof(
      reviewRequestForAPreprintToShareOnTheCommunitySlack(),
      reviewRequestForADatasetToShareOnTheCommunitySlack(),
    )

export const reviewRequestToAcknowledgeDetails = (): fc.Arbitrary<ReviewRequestToAcknowledgeDetails> =>
  fc.oneof(reviewRequestForAPreprintToAcknowledgeDetails(), reviewRequestForADatasetToAcknowledgeDetails())

export const reviewRequestToAcknowledge = (): fc.Arbitrary<ReviewRequests.ReviewRequestToAcknowledge> =>
  fc.record({
    requester: fc.record({ name: name(), emailAddress: emailAddress() }),
    subject: preprintTitle(),
  })

export const commentWasStarted = ({
  commentId,
}: {
  commentId?: fc.Arbitrary<Events.CommentWasStarted['commentId']>
} = {}): fc.Arbitrary<Events.CommentWasStarted> =>
  fc
    .record({
      commentId: commentId ?? uuid(),
      prereviewId: fc.integer(),
      authorId: orcidId(),
    })
    .map(data => new Events.CommentWasStarted(data))

export const commentWasEntered = ({
  commentId,
}: {
  commentId?: fc.Arbitrary<Events.CommentWasEntered['commentId']>
} = {}): fc.Arbitrary<Events.CommentWasEntered> =>
  fc
    .record({
      commentId: commentId ?? uuid(),
      comment: html(),
    })
    .map(data => new Events.CommentWasEntered(data))

export const personaForCommentWasChosen = ({
  commentId,
}: {
  commentId?: fc.Arbitrary<Events.PersonaForCommentWasChosen['commentId']>
} = {}): fc.Arbitrary<Events.PersonaForCommentWasChosen> =>
  fc
    .record({
      commentId: commentId ?? uuid(),
      persona: constantFrom('public', 'pseudonym'),
    })
    .map(data => new Events.PersonaForCommentWasChosen(data))

export const competingInterestsForCommentWereDeclared = ({
  commentId,
}: {
  commentId?: fc.Arbitrary<Events.CompetingInterestsForCommentWereDeclared['commentId']>
} = {}): fc.Arbitrary<Events.CompetingInterestsForCommentWereDeclared> =>
  fc
    .record({
      commentId: commentId ?? uuid(),
      competingInterests: maybe(nonEmptyString()),
    })
    .map(data => new Events.CompetingInterestsForCommentWereDeclared(data))

export const existenceOfVerifiedEmailAddressForCommentWasConfirmed = ({
  commentId,
}: {
  commentId?: fc.Arbitrary<Events.ExistenceOfVerifiedEmailAddressForCommentWasConfirmed['commentId']>
} = {}): fc.Arbitrary<Events.ExistenceOfVerifiedEmailAddressForCommentWasConfirmed> =>
  fc
    .record({ commentId: commentId ?? uuid() })
    .map(data => new Events.ExistenceOfVerifiedEmailAddressForCommentWasConfirmed(data))

export const publicationOfCommentWasRequested = ({
  commentId,
}: {
  commentId?: fc.Arbitrary<Events.PublicationOfCommentWasRequested['commentId']>
} = {}): fc.Arbitrary<Events.PublicationOfCommentWasRequested> =>
  fc.record({ commentId: commentId ?? uuid() }).map(data => new Events.PublicationOfCommentWasRequested(data))

export const commentWasAssignedADoi = ({
  commentId,
}: {
  commentId?: fc.Arbitrary<Events.CommentWasAssignedADoi['commentId']>
} = {}): fc.Arbitrary<Events.CommentWasAssignedADoi> =>
  fc
    .record({
      commentId: commentId ?? uuid(),
      id: fc.integer(),
      doi: doi(),
    })
    .map(data => new Events.CommentWasAssignedADoi(data))

export const commentWasPublished = ({
  commentId,
}: {
  commentId?: fc.Arbitrary<Events.CommentWasPublished['commentId']>
} = {}): fc.Arbitrary<Events.CommentWasPublished> =>
  fc
    .record({ commentId: commentId ?? uuid(), publishedAt: instant() }, { requiredKeys: ['commentId'] })
    .map(data => new Events.CommentWasPublished(data))

export const publicationDateForCommentWasImported = ({
  commentId,
}: {
  commentId?: fc.Arbitrary<Events.PublicationDateForCommentWasImported['commentId']>
} = {}): fc.Arbitrary<Events.PublicationDateForCommentWasImported> =>
  fc
    .record({ commentId: commentId ?? uuid(), publishedAt: instant() })
    .map(data => new Events.PublicationDateForCommentWasImported(data))

export const commentWasWithdrawn = ({
  commentId,
}: {
  commentId?: fc.Arbitrary<Events.CommentWasWithdrawn['commentId']>
} = {}): fc.Arbitrary<Events.CommentWasWithdrawn> =>
  fc
    .record({ commentId: commentId ?? uuid(), withdrawnAt: instant(), reason: constant('spam') })
    .map(data => new Events.CommentWasWithdrawn(data))

export const commentEvent = (
  args: {
    commentId?: fc.Arbitrary<Events.CommentEvent['commentId']>
  } = {},
): fc.Arbitrary<Events.CommentEvent> =>
  fc.oneof(
    commentWasStarted(args),
    commentWasEntered(args),
    personaForCommentWasChosen(args),
    competingInterestsForCommentWereDeclared(args),
    existenceOfVerifiedEmailAddressForCommentWasConfirmed(args),
    publicationOfCommentWasRequested(args),
    commentWasAssignedADoi(args),
    commentWasPublished(args),
    publicationDateForCommentWasImported(args),
    commentWasWithdrawn(args),
  )

export const datasetReviewWasStarted = ({
  datasetId: _datasetId,
  datasetReviewId,
}: {
  datasetId?: fc.Arbitrary<Events.DatasetReviewWasStarted['datasetId']>
  datasetReviewId?: fc.Arbitrary<Events.DatasetReviewWasStarted['datasetReviewId']>
} = {}): fc.Arbitrary<Events.DatasetReviewWasStarted> =>
  fc
    .record({
      authorId: orcidId(),
      datasetId: _datasetId ?? datasetId(),
      datasetReviewId: datasetReviewId ?? uuid(),
    })
    .map(data => new Events.DatasetReviewWasStarted(data))

export const ratedTheQualityOfTheDataset = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.RatedTheQualityOfTheDataset['datasetReviewId']>
} = {}): fc.Arbitrary<Events.RatedTheQualityOfTheDataset> =>
  fc
    .record({
      rating: constantFrom('excellent', 'fair', 'poor', 'unsure'),
      detail: maybe(nonEmptyString()),
      datasetReviewId: datasetReviewId ?? uuid(),
    })
    .map(data => new Events.RatedTheQualityOfTheDataset(data))

export const answeredIfTheDatasetFollowsFairAndCarePrinciples = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.AnsweredIfTheDatasetFollowsFairAndCarePrinciples['datasetReviewId']>
} = {}): fc.Arbitrary<Events.AnsweredIfTheDatasetFollowsFairAndCarePrinciples> =>
  fc
    .record({
      answer: constantFrom('yes', 'partly', 'no', 'unsure'),
      detail: maybe(nonEmptyString()),
      datasetReviewId: datasetReviewId ?? uuid(),
    })
    .map(data => new Events.AnsweredIfTheDatasetFollowsFairAndCarePrinciples(data))

export const answeredIfTheDatasetHasEnoughMetadata = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.AnsweredIfTheDatasetHasEnoughMetadata['datasetReviewId']>
} = {}): fc.Arbitrary<Events.AnsweredIfTheDatasetHasEnoughMetadata> =>
  fc
    .record({
      answer: constantFrom('yes', 'partly', 'no', 'unsure'),
      detail: maybe(nonEmptyString()),
      datasetReviewId: datasetReviewId ?? uuid(),
    })
    .map(data => new Events.AnsweredIfTheDatasetHasEnoughMetadata(data))

export const answeredIfTheDatasetHasTrackedChanges = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.AnsweredIfTheDatasetHasTrackedChanges['datasetReviewId']>
} = {}): fc.Arbitrary<Events.AnsweredIfTheDatasetHasTrackedChanges> =>
  fc
    .record({
      answer: constantFrom('yes', 'partly', 'no', 'unsure'),
      detail: maybe(nonEmptyString()),
      datasetReviewId: datasetReviewId ?? uuid(),
    })
    .map(data => new Events.AnsweredIfTheDatasetHasTrackedChanges(data))

export const answeredIfTheDatasetHasDataCensoredOrDeleted = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.AnsweredIfTheDatasetHasDataCensoredOrDeleted['datasetReviewId']>
} = {}): fc.Arbitrary<Events.AnsweredIfTheDatasetHasDataCensoredOrDeleted> =>
  fc
    .record({
      answer: constantFrom('yes', 'partly', 'no', 'unsure'),
      detail: maybe(nonEmptyString()),
      datasetReviewId: datasetReviewId ?? uuid(),
    })
    .map(data => new Events.AnsweredIfTheDatasetHasDataCensoredOrDeleted(data))

export const answeredIfTheDatasetIsAppropriateForThisKindOfResearch = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.AnsweredIfTheDatasetIsAppropriateForThisKindOfResearch['datasetReviewId']>
} = {}): fc.Arbitrary<Events.AnsweredIfTheDatasetIsAppropriateForThisKindOfResearch> =>
  fc
    .record({
      answer: constantFrom('yes', 'partly', 'no', 'unsure'),
      detail: maybe(nonEmptyString()),
      datasetReviewId: datasetReviewId ?? uuid(),
    })
    .map(data => new Events.AnsweredIfTheDatasetIsAppropriateForThisKindOfResearch(data))

export const answeredIfTheDatasetSupportsRelatedConclusions = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.AnsweredIfTheDatasetSupportsRelatedConclusions['datasetReviewId']>
} = {}): fc.Arbitrary<Events.AnsweredIfTheDatasetSupportsRelatedConclusions> =>
  fc
    .record({
      answer: constantFrom('yes', 'partly', 'no', 'unsure'),
      detail: maybe(nonEmptyString()),
      datasetReviewId: datasetReviewId ?? uuid(),
    })
    .map(data => new Events.AnsweredIfTheDatasetSupportsRelatedConclusions(data))

export const answeredIfTheDatasetIsDetailedEnough = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.AnsweredIfTheDatasetIsDetailedEnough['datasetReviewId']>
} = {}): fc.Arbitrary<Events.AnsweredIfTheDatasetIsDetailedEnough> =>
  fc
    .record({
      answer: constantFrom('yes', 'partly', 'no', 'unsure'),
      detail: maybe(nonEmptyString()),
      datasetReviewId: datasetReviewId ?? uuid(),
    })
    .map(data => new Events.AnsweredIfTheDatasetIsDetailedEnough(data))

export const answeredIfTheDatasetIsErrorFree = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.AnsweredIfTheDatasetIsErrorFree['datasetReviewId']>
} = {}): fc.Arbitrary<Events.AnsweredIfTheDatasetIsErrorFree> =>
  fc
    .record({
      answer: constantFrom('yes', 'partly', 'no', 'unsure'),
      detail: maybe(nonEmptyString()),
      datasetReviewId: datasetReviewId ?? uuid(),
    })
    .map(data => new Events.AnsweredIfTheDatasetIsErrorFree(data))

export const answeredIfTheDatasetMattersToItsAudience = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.AnsweredIfTheDatasetMattersToItsAudience['datasetReviewId']>
} = {}): fc.Arbitrary<Events.AnsweredIfTheDatasetMattersToItsAudience> =>
  fc
    .record({
      answer: constantFrom('very-consequential', 'somewhat-consequential', 'not-consequential', 'unsure'),
      detail: maybe(nonEmptyString()),
      datasetReviewId: datasetReviewId ?? uuid(),
    })
    .map(data => new Events.AnsweredIfTheDatasetMattersToItsAudience(data))

export const answeredIfTheDatasetIsReadyToBeShared = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.AnsweredIfTheDatasetIsReadyToBeShared['datasetReviewId']>
} = {}): fc.Arbitrary<Events.AnsweredIfTheDatasetIsReadyToBeShared> =>
  fc
    .record({
      answer: constantFrom('yes', 'no', 'unsure'),
      detail: maybe(nonEmptyString()),
      datasetReviewId: datasetReviewId ?? uuid(),
    })
    .map(data => new Events.AnsweredIfTheDatasetIsReadyToBeShared(data))

export const answeredIfTheDatasetIsMissingAnything = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.AnsweredIfTheDatasetIsMissingAnything['datasetReviewId']>
} = {}): fc.Arbitrary<Events.AnsweredIfTheDatasetIsMissingAnything> =>
  fc
    .record({
      answer: maybe(nonEmptyString()),
      datasetReviewId: datasetReviewId ?? uuid(),
    })
    .map(data => new Events.AnsweredIfTheDatasetIsMissingAnything(data))

export const declaredThatTheCodeOfConductWasFollowedForADatasetReview = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.DeclaredThatTheCodeOfConductWasFollowedForADatasetReview['datasetReviewId']>
} = {}): fc.Arbitrary<Events.DeclaredThatTheCodeOfConductWasFollowedForADatasetReview> =>
  fc
    .record({
      datasetReviewId: datasetReviewId ?? uuid(),
      timestamp: instant(),
    })
    .map(data => new Events.DeclaredThatTheCodeOfConductWasFollowedForADatasetReview(data))

export const personaForDatasetReviewWasChosen = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.PersonaForDatasetReviewWasChosen['datasetReviewId']>
} = {}): fc.Arbitrary<Events.PersonaForDatasetReviewWasChosen> =>
  fc
    .record({
      datasetReviewId: datasetReviewId ?? uuid(),
      persona: constantFrom('public', 'pseudonym'),
    })
    .map(data => new Events.PersonaForDatasetReviewWasChosen(data))

export const answeredIfOthersNeedToBeListedOnTheReview = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.AnsweredIfOthersNeedToBeListedOnTheReview['datasetReviewId']>
} = {}): fc.Arbitrary<Events.AnsweredIfOthersNeedToBeListedOnTheReview> =>
  fc
    .record({
      datasetReviewId: datasetReviewId ?? uuid(),
      answer: constantFrom('no', 'yes'),
    })
    .map(data => new Events.AnsweredIfOthersNeedToBeListedOnTheReview(data))

export const invitationToAppearOnADatasetReviewAddedToTheList = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.InvitationToAppearOnADatasetReviewAddedToTheList['datasetReviewId']>
} = {}): fc.Arbitrary<Events.InvitationToAppearOnADatasetReviewAddedToTheList> =>
  fc
    .record({
      datasetReviewId: datasetReviewId ?? uuid(),
      invitationId: uuid(),
      contactDetails: maybe(fc.record({ name: name(), emailAddress: emailAddress() })),
    })
    .map(data => new Events.InvitationToAppearOnADatasetReviewAddedToTheList(data))

export const invitationToAppearOnADatasetReviewRemovedFromTheList = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.InvitationToAppearOnADatasetReviewRemovedFromTheList['datasetReviewId']>
} = {}): fc.Arbitrary<Events.InvitationToAppearOnADatasetReviewRemovedFromTheList> =>
  fc
    .record({
      datasetReviewId: datasetReviewId ?? uuid(),
      invitationId: uuid(),
    })
    .map(data => new Events.InvitationToAppearOnADatasetReviewRemovedFromTheList(data))

export const declaredIfAiWasUsedToGenerateNewIdeasForADatasetReview = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.DeclaredIfAiWasUsedToGenerateNewIdeasForADatasetReview['datasetReviewId']>
} = {}): fc.Arbitrary<Events.DeclaredIfAiWasUsedToGenerateNewIdeasForADatasetReview> =>
  fc
    .record({
      datasetReviewId: datasetReviewId ?? uuid(),
      generativeAiIdeas: fc.oneof(
        fc.record({ answer: constant('yes'), detail: maybe(nonEmptyString()) }),
        fc.record({ answer: constant('no') }),
      ),
    })
    .map(data => new Events.DeclaredIfAiWasUsedToGenerateNewIdeasForADatasetReview(data))

export const competingInterestsForADatasetReviewWereDeclared = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.CompetingInterestsForADatasetReviewWereDeclared['datasetReviewId']>
} = {}): fc.Arbitrary<Events.CompetingInterestsForADatasetReviewWereDeclared> =>
  fc
    .record({
      datasetReviewId: datasetReviewId ?? uuid(),
      competingInterests: maybe(nonEmptyString()),
    })
    .map(data => new Events.CompetingInterestsForADatasetReviewWereDeclared(data))

export const publicationOfDatasetReviewWasRequested = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.PublicationOfDatasetReviewWasRequested['datasetReviewId']>
} = {}): fc.Arbitrary<Events.PublicationOfDatasetReviewWasRequested> =>
  fc
    .record(
      { datasetReviewId: datasetReviewId ?? uuid(), requestedAt: instant() },
      { requiredKeys: ['datasetReviewId'] },
    )
    .map(data => new Events.PublicationOfDatasetReviewWasRequested(data))

export const zenodoRecordForDatasetReviewWasCreated = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.ZenodoRecordForDatasetReviewWasCreated['datasetReviewId']>
} = {}): fc.Arbitrary<Events.ZenodoRecordForDatasetReviewWasCreated> =>
  fc
    .record({
      recordId: fc.integer(),
      datasetReviewId: datasetReviewId ?? uuid(),
    })
    .map(data => new Events.ZenodoRecordForDatasetReviewWasCreated(data))

export const datasetReviewWasAssignedADoi = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.DatasetReviewWasAssignedADoi['datasetReviewId']>
} = {}): fc.Arbitrary<Events.DatasetReviewWasAssignedADoi> =>
  fc
    .record({
      doi: doi(),
      datasetReviewId: datasetReviewId ?? uuid(),
    })
    .map(data => new Events.DatasetReviewWasAssignedADoi(data))

export const datasetReviewWasPublished = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.DatasetReviewWasPublished['datasetReviewId']>
} = {}): fc.Arbitrary<Events.DatasetReviewWasPublished> =>
  fc
    .record({ datasetReviewId: datasetReviewId ?? uuid(), publicationDate: fc.oneof(instant(), plainDate()) })
    .map(data => new Events.DatasetReviewWasPublished(data))

export const zenodoRecordForDatasetReviewWasPublished = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.ZenodoRecordForDatasetReviewWasPublished['datasetReviewId']>
} = {}): fc.Arbitrary<Events.ZenodoRecordForDatasetReviewWasPublished> =>
  fc
    .record({ datasetReviewId: datasetReviewId ?? uuid() })
    .map(data => new Events.ZenodoRecordForDatasetReviewWasPublished(data))

export const datasetReviewDoiWasActivated = ({
  datasetReviewId,
}: {
  datasetReviewId?: fc.Arbitrary<Events.DatasetReviewDoiWasActivated['datasetReviewId']>
} = {}): fc.Arbitrary<Events.DatasetReviewDoiWasActivated> =>
  fc.record({ datasetReviewId: datasetReviewId ?? uuid() }).map(data => new Events.DatasetReviewDoiWasActivated(data))

export const datasetReviewEvent = (
  args: {
    datasetReviewId?: fc.Arbitrary<Events.DatasetReviewEvent['datasetReviewId']>
  } = {},
): fc.Arbitrary<Events.DatasetReviewEvent> =>
  fc.oneof(
    datasetReviewWasStarted(args),
    ratedTheQualityOfTheDataset(args),
    answeredIfTheDatasetFollowsFairAndCarePrinciples(args),
    answeredIfTheDatasetHasEnoughMetadata(args),
    answeredIfTheDatasetHasTrackedChanges(args),
    answeredIfTheDatasetHasDataCensoredOrDeleted(args),
    answeredIfTheDatasetIsAppropriateForThisKindOfResearch(args),
    answeredIfTheDatasetSupportsRelatedConclusions(args),
    answeredIfTheDatasetIsDetailedEnough(args),
    answeredIfTheDatasetIsErrorFree(args),
    answeredIfTheDatasetMattersToItsAudience(args),
    answeredIfTheDatasetIsReadyToBeShared(args),
    answeredIfTheDatasetIsMissingAnything(args),
    declaredThatTheCodeOfConductWasFollowedForADatasetReview(args),
    personaForDatasetReviewWasChosen(args),
    answeredIfOthersNeedToBeListedOnTheReview(args),
    invitationToAppearOnADatasetReviewAddedToTheList(args),
    invitationToAppearOnADatasetReviewRemovedFromTheList(args),
    declaredIfAiWasUsedToGenerateNewIdeasForADatasetReview(args),
    competingInterestsForADatasetReviewWereDeclared(args),
    publicationOfDatasetReviewWasRequested(args),
    zenodoRecordForDatasetReviewWasCreated(args),
    datasetReviewWasAssignedADoi(args),
    datasetReviewWasPublished(args),
    zenodoRecordForDatasetReviewWasPublished(args),
    datasetReviewDoiWasActivated(args),
  )

export const datasetReviewNextExpectedCommand = (): fc.Arbitrary<DatasetReviews.NextExpectedCommand> =>
  fc.constantFrom(
    'RateTheQuality',
    'AnswerIfTheDatasetFollowsFairAndCarePrinciples',
    'AnswerIfTheDatasetHasEnoughMetadata',
    'AnswerIfTheDatasetHasTrackedChanges',
    'AnswerIfTheDatasetHasDataCensoredOrDeleted',
    'AnswerIfTheDatasetIsAppropriateForThisKindOfResearch',
    'AnswerIfTheDatasetSupportsRelatedConclusions',
    'AnswerIfTheDatasetIsDetailedEnough',
    'AnswerIfTheDatasetIsErrorFree',
    'AnswerIfTheDatasetIsReadyToBeShared',
    'DeclareIfAiWasUsedToGenerateNewIdeas',
    'DeclareFollowingCodeOfConduct',
    'PublishDatasetReview',
  )

export const reviewRequestNextExpectedCommand = (): fc.Arbitrary<ReviewRequests.NextExpectedCommand> =>
  fc.constantFrom('ChoosePersona', 'PublishReviewRequest')

export const reviewRequestForAPreprintWasStarted = ({
  reviewRequestId,
}: {
  reviewRequestId?: fc.Arbitrary<Events.ReviewRequestForAPreprintWasStarted['reviewRequestId']>
} = {}): fc.Arbitrary<Events.ReviewRequestForAPreprintWasStarted> =>
  fc
    .record({
      startedAt: instant(),
      preprintId: indeterminatePreprintId(),
      reviewRequestId: reviewRequestId ?? uuid(),
      requesterId: orcidId(),
    })
    .map(data => new Events.ReviewRequestForAPreprintWasStarted(data))

export const reviewRequestForADatasetWasStarted = ({
  reviewRequestId,
}: {
  reviewRequestId?: fc.Arbitrary<Events.ReviewRequestForADatasetWasStarted['reviewRequestId']>
} = {}): fc.Arbitrary<Events.ReviewRequestForADatasetWasStarted> =>
  fc
    .record({
      startedAt: instant(),
      datasetId: datasetId(),
      reviewRequestId: reviewRequestId ?? uuid(),
      requesterId: orcidId(),
    })
    .map(data => new Events.ReviewRequestForADatasetWasStarted(data))

export const personaForAReviewRequestWasChosen = ({
  reviewRequestId,
}: {
  reviewRequestId?: fc.Arbitrary<Events.PersonaForAReviewRequestWasChosen['reviewRequestId']>
} = {}): fc.Arbitrary<Events.PersonaForAReviewRequestWasChosen> =>
  fc
    .record({
      reviewRequestId: reviewRequestId ?? uuid(),
      persona: constantFrom('public', 'pseudonym'),
    })
    .map(data => new Events.PersonaForAReviewRequestWasChosen(data))

export const reviewRequestWasPublished = ({
  reviewRequestId,
}: {
  reviewRequestId?: fc.Arbitrary<Events.ReviewRequestWasPublished['reviewRequestId']>
} = {}): fc.Arbitrary<Events.ReviewRequestWasPublished> =>
  fc
    .record({
      publishedAt: instant(),
      reviewRequestId: reviewRequestId ?? uuid(),
    })
    .map(data => new Events.ReviewRequestWasPublished(data))

export const reviewRequestForAPreprintWasReceived = ({
  preprintId,
  reviewRequestId,
  requester,
}: {
  preprintId?: fc.Arbitrary<Events.ReviewRequestForAPreprintWasReceived['preprintId']>
  reviewRequestId?: fc.Arbitrary<Events.ReviewRequestForAPreprintWasReceived['reviewRequestId']>
  requester?: fc.Arbitrary<Events.ReviewRequestForAPreprintWasReceived['requester']>
} = {}): fc.Arbitrary<Events.ReviewRequestForAPreprintWasReceived> =>
  fc
    .record({
      receivedAt: instant(),
      receivedFrom: url(),
      preprintId: preprintId ?? indeterminatePreprintIdWithDoi(),
      reviewRequestId: reviewRequestId ?? uuid(),
      requester:
        requester ??
        maybe(
          fc.record({
            name: name(),
            orcidId: fc.option(orcidId(), { nil: undefined }),
            sciProfilesId: fc.option(sciProfilesId(), { nil: undefined }),
            emailAddress: fc.option(emailAddress(), { nil: undefined }),
          }),
        ),
    })
    .map(data => new Events.ReviewRequestForAPreprintWasReceived(data))

export const reviewRequestWasReceived = ({
  reviewRequestId,
  requester,
}: {
  reviewRequestId?: fc.Arbitrary<Events.ReviewRequestWasReceived['reviewRequestId']>
  requester?: fc.Arbitrary<Events.ReviewRequestWasReceived['requester']>
} = {}): fc.Arbitrary<Events.ReviewRequestWasReceived> =>
  fc
    .record({
      receivedAt: instant(),
      receivedFrom: url(),
      subject: fc.oneof(doi(), handle()),
      reviewRequestId: reviewRequestId ?? uuid(),
      requester:
        requester ??
        maybe(
          fc.record({
            name: name(),
            orcidId: fc.option(orcidId(), { nil: undefined }),
            sciProfilesId: fc.option(sciProfilesId(), { nil: undefined }),
            emailAddress: fc.option(emailAddress(), { nil: undefined }),
          }),
        ),
    })
    .map(data => new Events.ReviewRequestWasReceived(data))

export const reviewRequestSubjectWasRecognized = ({
  reviewRequestId,
}: {
  reviewRequestId?: fc.Arbitrary<Events.ReviewRequestSubjectWasRecognized['reviewRequestId']>
} = {}): fc.Arbitrary<Events.ReviewRequestSubjectWasRecognized> =>
  fc
    .record({
      reviewRequestId: reviewRequestId ?? uuid(),
      subject: fc.oneof(
        fc.record({ type: fc.constant('preprint' as const), id: indeterminatePreprintId() }),
        fc.record({ type: fc.constant('dataset' as const), id: datasetId() }),
      ),
    })
    .map(data => new Events.ReviewRequestSubjectWasRecognized(data))

export const reviewRequestWasAccepted = ({
  reviewRequestId,
}: {
  reviewRequestId?: fc.Arbitrary<Events.ReviewRequestWasAccepted['reviewRequestId']>
} = {}): fc.Arbitrary<Events.ReviewRequestWasAccepted> =>
  fc
    .record({
      acceptedAt: instant(),
      reviewRequestId: reviewRequestId ?? uuid(),
    })
    .map(data => new Events.ReviewRequestWasAccepted(data))

export const reviewRequestWasRejected = ({
  reviewRequestId,
}: {
  reviewRequestId?: fc.Arbitrary<Events.ReviewRequestWasRejected['reviewRequestId']>
} = {}): fc.Arbitrary<Events.ReviewRequestWasRejected> =>
  fc
    .record({
      rejectedAt: instant(),
      reviewRequestId: reviewRequestId ?? uuid(),
      reason: constantFrom('unknown-work', 'unsupported-work'),
    })
    .map(data => new Events.ReviewRequestWasRejected(data))

export const reviewRequestWasWithdrawn = ({
  reviewRequestId,
}: {
  reviewRequestId?: fc.Arbitrary<Events.ReviewRequestWasWithdrawn['reviewRequestId']>
} = {}): fc.Arbitrary<Events.ReviewRequestWasWithdrawn> =>
  fc
    .record({
      withdrawnAt: instant(),
      reviewRequestId: reviewRequestId ?? uuid(),
      reason: constantFrom(
        'preprint-withdrawn-from-preprint-server',
        'mistakenly-requested',
        'requester-changed-their-mind',
      ),
    })
    .map(data => new Events.ReviewRequestWasWithdrawn(data))

export const reviewRequestFromAPreprintServerWasImported = ({
  reviewRequestId,
}: {
  reviewRequestId?: fc.Arbitrary<Events.ReviewRequestFromAPreprintServerWasImported['reviewRequestId']>
} = {}): fc.Arbitrary<Events.ReviewRequestFromAPreprintServerWasImported> =>
  fc
    .record({
      publishedAt: instant(),
      receivedFrom: url(),
      preprintId: indeterminatePreprintId(),
      reviewRequestId: reviewRequestId ?? uuid(),
      requester: maybe(
        fc.record({
          name: name(),
          orcidId: fc.option(orcidId(), { nil: undefined }),
          sciProfilesId: fc.option(sciProfilesId(), { nil: undefined }),
          emailAddress: fc.option(emailAddress(), { nil: undefined }),
        }),
      ),
    })
    .map(data => new Events.ReviewRequestFromAPreprintServerWasImported(data))

export const reviewRequestByAPrereviewerWasImported = ({
  reviewRequestId,
}: {
  reviewRequestId?: fc.Arbitrary<Events.ReviewRequestByAPrereviewerWasImported['reviewRequestId']>
} = {}): fc.Arbitrary<Events.ReviewRequestByAPrereviewerWasImported> =>
  fc
    .record({
      publishedAt: instant(),
      preprintId: indeterminatePreprintId(),
      reviewRequestId: reviewRequestId ?? uuid(),
      requester: fc.record({
        orcidId: orcidId(),
        persona: constantFrom('public', 'pseudonym'),
      }),
    })
    .map(data => new Events.ReviewRequestByAPrereviewerWasImported(data))

export const reviewRequestWasCategorized = ({
  reviewRequestId,
}: {
  reviewRequestId?: fc.Arbitrary<Events.ReviewRequestWasCategorized['reviewRequestId']>
} = {}): fc.Arbitrary<Events.ReviewRequestWasCategorized> =>
  fc
    .record({
      reviewRequestId: reviewRequestId ?? uuid(),
      language: languageCode(),
      topics: fc.array(topicId()),
    })
    .map(data => new Events.ReviewRequestWasCategorized(data))

export const reviewRequestWasRecategorized = ({
  reviewRequestId,
}: {
  reviewRequestId?: fc.Arbitrary<Events.ReviewRequestWasRecategorized['reviewRequestId']>
} = {}): fc.Arbitrary<Events.ReviewRequestWasRecategorized> =>
  fc
    .record(
      {
        reviewRequestId: reviewRequestId ?? uuid(),
        language: languageCode(),
        topics: fc.array(topicId()),
      },
      { requiredKeys: ['reviewRequestId'] },
    )
    .map(data => new Events.ReviewRequestWasRecategorized(data))

export const failedToCategorizeAReviewRequest = ({
  reviewRequestId,
}: {
  reviewRequestId?: fc.Arbitrary<Events.FailedToCategorizeAReviewRequest['reviewRequestId']>
} = {}): fc.Arbitrary<Events.FailedToCategorizeAReviewRequest> =>
  fc
    .record({
      failedAt: instant(),
      reviewRequestId: reviewRequestId ?? uuid(),
      failureMessage: fc.string(),
    })
    .map(data => new Events.FailedToCategorizeAReviewRequest(data))

export const emailToAcknowledgeAReviewRequestWasSent = ({
  reviewRequestId,
}: {
  reviewRequestId?: fc.Arbitrary<Events.EmailToAcknowledgeAReviewRequestWasSent['reviewRequestId']>
} = {}): fc.Arbitrary<Events.EmailToAcknowledgeAReviewRequestWasSent> =>
  fc
    .record({
      sentAt: instant(),
      reviewRequestId: reviewRequestId ?? uuid(),
    })
    .map(data => new Events.EmailToAcknowledgeAReviewRequestWasSent(data))

export const reviewRequestWasSharedOnTheCommunitySlack = ({
  reviewRequestId,
}: {
  reviewRequestId?: fc.Arbitrary<Events.ReviewRequestWasSharedOnTheCommunitySlack['reviewRequestId']>
} = {}): fc.Arbitrary<Events.ReviewRequestWasSharedOnTheCommunitySlack> =>
  fc
    .record({
      channelId: slackChannelId(),
      messageTimestamp: slackTimestamp(),
      reviewRequestId: reviewRequestId ?? uuid(),
    })
    .map(data => new Events.ReviewRequestWasSharedOnTheCommunitySlack(data))

export const reviewRequestEvent = (
  args: {
    reviewRequestId?: fc.Arbitrary<Events.ReviewRequestEvent['reviewRequestId']>
  } = {},
): fc.Arbitrary<Events.ReviewRequestEvent> =>
  fc.oneof(
    reviewRequestForAPreprintWasStarted(args),
    reviewRequestForADatasetWasStarted(args),
    personaForAReviewRequestWasChosen(args),
    reviewRequestForAPreprintWasReceived(args),
    reviewRequestWasReceived(args),
    reviewRequestSubjectWasRecognized(args),
    reviewRequestWasAccepted(args),
    reviewRequestWasRejected(args),
    reviewRequestWasWithdrawn(args),
    reviewRequestFromAPreprintServerWasImported(args),
    reviewRequestByAPrereviewerWasImported(args),
    reviewRequestWasCategorized(args),
    reviewRequestWasRecategorized(args),
    failedToCategorizeAReviewRequest(args),
    emailToAcknowledgeAReviewRequestWasSent(args),
    reviewRequestWasSharedOnTheCommunitySlack(args),
  )

export const emailToInviteAuthorSent = (): fc.Arbitrary<Events.EmailToInviteAuthorSent> =>
  fc
    .record({
      invitationId: uuid(),
      sentAt: instant(),
    })
    .map(args => new Events.EmailToInviteAuthorSent(args))

export const authorInviteAccepted = (): fc.Arbitrary<Events.AuthorInviteAccepted> =>
  fc
    .record({
      invitationId: uuid(),
      reviewId: fc.oneof(uuid(), fc.integer({ min: 1 })),
      orcidId: orcidId(),
      acceptedAt: instant(),
    })
    .map(args => new Events.AuthorInviteAccepted(args))

export const authorInviteDeclined = (): fc.Arbitrary<Events.AuthorInviteDeclined> =>
  fc
    .record({
      invitationId: uuid(),
      declinedAt: instant(),
    })
    .map(args => new Events.AuthorInviteDeclined(args))

export const AuthorChoicesForAReviewConfirmed = (): fc.Arbitrary<Events.AuthorChoicesForAReviewConfirmed> =>
  fc
    .record({
      reviewId: fc.oneof(uuid(), fc.integer({ min: 1 })),
      orcidId: orcidId(),
      confirmedAt: instant(),
    })
    .map(args => new Events.AuthorChoicesForAReviewConfirmed(args))

export const AuthorChoicesForAReviewImported = (): fc.Arbitrary<Events.AuthorChoicesForAReviewImported> =>
  fc
    .record({
      reviewId: fc.integer(),
      orcidId: orcidId(),
      persona: constantFrom('public', 'pseudonym'),
      confirmedAt: instant(),
    })
    .map(args => new Events.AuthorChoicesForAReviewImported(args))

export const authorInviteForAPreprintReviewImported = (): fc.Arbitrary<Events.AuthorInviteForAPreprintReviewImported> =>
  fc
    .record({
      invitationId: uuid(),
      preprintReviewId: fc.integer({ min: 1 }),
      status: fc.oneof(
        fc.record({ _tag: constant('Open'), emailAddress: some(emailAddress()) }),
        fc.record({ _tag: constant('Declined') }),
        fc.record(
          {
            _tag: constant('Assigned'),
            emailAddress: some(emailAddress()),
            orcidId: orcidId(),
            persona: constantFrom('public', 'pseudonym'),
          },
          { requiredKeys: ['_tag', 'emailAddress', 'orcidId'] },
        ),
        fc.record({ _tag: constant('Completed'), orcidId: orcidId() }),
      ),
    })
    .map(args => new Events.AuthorInviteForAPreprintReviewImported(args))

export const event = (): fc.Arbitrary<Events.Event> =>
  fc.oneof(
    emailToInviteAuthorSent(),
    authorInviteAccepted(),
    authorInviteDeclined(),
    AuthorChoicesForAReviewConfirmed(),
    authorInviteForAPreprintReviewImported(),
    commentEvent(),
    datasetReviewEvent(),
    reviewRequestEvent(),
    rapidPrereviewImported(),
    preprintReviewWasWithdrawn(),
    preprintReviewWithdrawalImported(),
    emailToNotifyPrereviewerOfAPrereviewWasSent(),
    registeredPrereviewerImported(),
    prereviewerRegistered(),
    prereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests(),
    prereviewerOptedOutOfNotificationsForReviewsPublishedInResponseToTheirRequests(),
    legacyPseudonymReplaced(),
  )

export const rapidPrereviewImported = (): fc.Arbitrary<Events.RapidPrereviewImported> =>
  fc
    .record({
      author: fc.record({
        persona: constantFrom('public', 'pseudonym'),
        orcidId: orcidId(),
      }),
      publishedAt: instant(),
      preprintId: indeterminatePreprintIdWithDoi(),
      rapidPrereviewId: uuid(),
      questions: fc.record({
        availableCode: constantFrom('yes', 'unsure', 'not applicable', 'no'),
        availableData: constantFrom('yes', 'unsure', 'not applicable', 'no'),
        coherent: constantFrom('yes', 'unsure', 'not applicable', 'no'),
        dataLink: maybe(nonEmptyString()),
        ethics: constantFrom('yes', 'unsure', 'not applicable', 'no'),
        future: constantFrom('yes', 'unsure', 'not applicable', 'no'),
        limitations: constantFrom('yes', 'unsure', 'not applicable', 'no'),
        methods: constantFrom('yes', 'unsure', 'not applicable', 'no'),
        newData: constantFrom('yes', 'unsure', 'not applicable', 'no'),
        novel: constantFrom('yes', 'unsure', 'not applicable', 'no'),
        peerReview: constantFrom('yes', 'unsure', 'not applicable', 'no'),
        recommend: constantFrom('yes', 'unsure', 'not applicable', 'no'),
        reproducibility: constantFrom('yes', 'unsure', 'not applicable', 'no'),
        technicalComments: maybe(nonEmptyString()),
        editorialComments: maybe(nonEmptyString()),
      }),
    })
    .map(args => new Events.RapidPrereviewImported(args))

export const preprintReviewWasWithdrawn = (): fc.Arbitrary<Events.PreprintReviewWasWithdrawn> =>
  fc
    .record({
      preprintReviewId: fc.integer({ min: 1 }),
      withdrawnAt: instant(),
      reason: constant('requested-by-author'),
    })
    .map(args => new Events.PreprintReviewWasWithdrawn(args))

export const preprintReviewWithdrawalImported = (): fc.Arbitrary<Events.PreprintReviewWithdrawalImported> =>
  fc
    .record({
      preprintReviewId: fc.integer({ min: 1 }),
      withdrawnAt: fc.oneof(instant(), constant('not available from import source')),
      reason: fc.oneof(
        fc.record({ _tag: constant('Duplicate'), of: fc.integer({ min: 1 }) }),
        fc.record({ _tag: constantFrom('CodeOfConductViolation', 'RequestedByAuthor', 'TestRecord') }),
      ),
    })
    .map(args => new Events.PreprintReviewWithdrawalImported(args))

export const emailToNotifyPrereviewerOfAPrereviewWasSent =
  (): fc.Arbitrary<Events.EmailToNotifyPrereviewerOfAPrereviewWasSent> =>
    fc
      .record({
        sentAt: instant(),
        orcidId: orcidId(),
        prereviewId: fc.integer({ min: 1 }),
      })
      .map(args => new Events.EmailToNotifyPrereviewerOfAPrereviewWasSent(args))

export const registeredPrereviewerImported = (): fc.Arbitrary<Events.RegisteredPrereviewerImported> =>
  fc
    .record({
      orcidId: orcidId(),
      registeredAt: fc.oneof(instant(), constant('not available from import source')),
      pseudonym: pseudonym(),
    })
    .map(args => new Events.RegisteredPrereviewerImported(args))

export const prereviewerRegistered = (): fc.Arbitrary<Events.PrereviewerRegistered> =>
  fc
    .record({
      orcidId: orcidId(),
      registeredAt: instant(),
      pseudonym: pseudonym(),
    })
    .map(args => new Events.PrereviewerRegistered(args))

export const prereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests =
  (): fc.Arbitrary<Events.PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests> =>
    fc
      .record({
        orcidId: orcidId(),
        optedInAt: instant(),
      })
      .map(args => new Events.PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests(args))

export const prereviewerOptedOutOfNotificationsForReviewsPublishedInResponseToTheirRequests =
  (): fc.Arbitrary<Events.PrereviewerOptedOutOfNotificationsForReviewsPublishedInResponseToTheirRequests> =>
    fc
      .record({
        orcidId: orcidId(),
        optedOutAt: instant(),
      })
      .map(args => new Events.PrereviewerOptedOutOfNotificationsForReviewsPublishedInResponseToTheirRequests(args))

export const legacyPseudonymReplaced = (): fc.Arbitrary<Events.LegacyPseudonymReplaced> =>
  fc
    .record({
      orcidId: orcidId(),
      replacedAt: instant(),
      pseudonym: pseudonym(),
    })
    .map(args => new Events.LegacyPseudonymReplaced(args))

export const commentWasAlreadyStarted = (): fc.Arbitrary<Comments.CommentWasAlreadyStarted> =>
  fc.constant(new Comments.CommentWasAlreadyStarted())

export const commentHasNotBeenStarted = (): fc.Arbitrary<Comments.CommentHasNotBeenStarted> =>
  fc.constant(new Comments.CommentHasNotBeenStarted())

export const commentIsIncomplete = (): fc.Arbitrary<Comments.CommentIsIncomplete> =>
  fc.constant(new Comments.CommentIsIncomplete())

export const commentIsBeingPublished = (): fc.Arbitrary<Comments.CommentIsBeingPublished> =>
  fc.constant(new Comments.CommentIsBeingPublished())

export const commentWasAlreadyPublished = (): fc.Arbitrary<Comments.CommentWasAlreadyPublished> =>
  fc.constant(new Comments.CommentWasAlreadyPublished())

export const commentError = (): fc.Arbitrary<Comments.CommentError> =>
  fc.oneof(
    commentWasAlreadyStarted(),
    commentHasNotBeenStarted(),
    commentIsIncomplete(),
    commentIsBeingPublished(),
    commentWasAlreadyPublished(),
  )

export const commentNotStarted = (): fc.Arbitrary<Comments.CommentNotStarted> =>
  constant(new Comments.CommentNotStarted())

export const commentInProgress = ({
  codeOfConductAgreed,
  competingInterests,
  comment,
  persona,
  verifiedEmailAddressExists,
}: {
  codeOfConductAgreed?: fc.Arbitrary<Comments.CommentInProgress['codeOfConductAgreed']>
  competingInterests?: fc.Arbitrary<Comments.CommentInProgress['competingInterests']>
  comment?: fc.Arbitrary<Comments.CommentInProgress['comment']>
  persona?: fc.Arbitrary<Comments.CommentInProgress['persona']>
  verifiedEmailAddressExists?: fc.Arbitrary<Comments.CommentInProgress['verifiedEmailAddressExists']>
} = {}): fc.Arbitrary<Comments.CommentInProgress> =>
  fc
    .record({
      authorId: orcidId(),
      prereviewId: fc.integer(),
      comment: comment ?? fc.option(html(), { nil: undefined }),
      competingInterests: competingInterests ?? fc.option(maybe(nonEmptyString()), { nil: undefined }),
      codeOfConductAgreed: codeOfConductAgreed ?? constantFrom(true, undefined),
      persona: persona ?? fc.option(constantFrom('public', 'pseudonym'), { nil: undefined }),
      verifiedEmailAddressExists: verifiedEmailAddressExists ?? constantFrom(true, undefined),
    })
    .map(data => new Comments.CommentInProgress(data))

export const commentReadyForPublishing = (): fc.Arbitrary<Comments.CommentReadyForPublishing> =>
  fc
    .record({
      authorId: orcidId(),
      competingInterests: maybe(nonEmptyString()),
      comment: html(),
      persona: constantFrom('public', 'pseudonym'),
      prereviewId: fc.integer(),
    })
    .map(data => new Comments.CommentReadyForPublishing(data))

export const commentBeingPublished = ({
  doi: _doi,
  id: _id,
}: {
  doi?: fc.Arbitrary<Comments.CommentBeingPublished['doi']>
  id?: fc.Arbitrary<Comments.CommentBeingPublished['id']>
} = {}): fc.Arbitrary<Comments.CommentBeingPublished> =>
  fc
    .record({
      authorId: orcidId(),
      competingInterests: maybe(nonEmptyString()),
      doi: _doi ?? option(doi(), { nil: undefined }),
      comment: html(),
      id: _id ?? option(fc.integer(), { nil: undefined }),
      persona: constantFrom('public', 'pseudonym'),
      prereviewId: fc.integer(),
    })
    .map(data => new Comments.CommentBeingPublished(data))

export const commentPublished = (): fc.Arbitrary<Comments.CommentPublished> =>
  fc
    .record({
      authorId: orcidId(),
      competingInterests: maybe(nonEmptyString()),
      doi: doi(),
      comment: html(),
      id: fc.integer(),
      persona: constantFrom('public', 'pseudonym'),
      prereviewId: fc.integer(),
    })
    .map(data => new Comments.CommentPublished(data))

export const commentState = (): fc.Arbitrary<Comments.CommentState> =>
  fc.oneof(
    commentNotStarted(),
    commentInProgress(),
    commentReadyForPublishing(),
    commentBeingPublished(),
    commentPublished(),
  )

export const expectedToStartAComment = (): fc.Arbitrary<Comments.ExpectedToStartAComment> =>
  fc.constant(new Comments.ExpectedToStartAComment())

export const expectedToEnterAComment = (): fc.Arbitrary<Comments.ExpectedToEnterAComment> =>
  fc.record({ commentId: uuid() }).map(data => new Comments.ExpectedToEnterAComment(data))

export const expectedToChooseAPersona = (): fc.Arbitrary<Comments.ExpectedToChooseAPersona> =>
  fc.record({ commentId: uuid() }).map(data => new Comments.ExpectedToChooseAPersona(data))

export const expectedToDeclareCompetingInterests = (): fc.Arbitrary<Comments.ExpectedToDeclareCompetingInterests> =>
  fc.record({ commentId: uuid() }).map(data => new Comments.ExpectedToDeclareCompetingInterests(data))

export const expectedToAgreeToCodeOfConduct = (): fc.Arbitrary<Comments.ExpectedToAgreeToCodeOfConduct> =>
  fc.record({ commentId: uuid() }).map(data => new Comments.ExpectedToAgreeToCodeOfConduct(data))

export const expectedToConfirmExistenceOfVerifiedEmailAddress =
  (): fc.Arbitrary<Comments.ExpectedToVerifyEmailAddress> =>
    fc.record({ commentId: uuid() }).map(data => new Comments.ExpectedToVerifyEmailAddress(data))

export const expectedToPublishComment = (): fc.Arbitrary<Comments.ExpectedToPublishComment> =>
  fc.record({ commentId: uuid() }).map(data => new Comments.ExpectedToPublishComment(data))

export const expectedCommandForUser = (): fc.Arbitrary<Comments.ExpectedCommandForUser> =>
  fc.oneof(
    expectedToStartAComment(),
    expectedToEnterAComment(),
    expectedToChooseAPersona(),
    expectedToDeclareCompetingInterests(),
    expectedToAgreeToCodeOfConduct(),
    expectedToConfirmExistenceOfVerifiedEmailAddress(),
    expectedToPublishComment(),
  )

// https://github.com/gcanti/fp-ts/issues/1680
type EndsWith<Full extends string, End extends string> = string extends Full
  ? string extends End
    ? string
    : Extract<`${string}${End}`, string>
  : Extract<Full, `${string}${End}`>
