import {
  Array,
  Effect,
  Number as EffectNumber,
  Match,
  Option,
  Record,
  Schema,
  SchemaGetter,
  SchemaIssue,
  SchemaTransformation,
  String,
  Tuple,
  flow,
  identity,
  pipe,
} from 'effect'
import { UrlParams } from 'effect/http'
import * as P from 'fp-ts-routing'
import * as C from 'io-ts/lib/Codec.js'
import * as D from 'io-ts/lib/Decoder.js'
import iso6391 from 'iso-639-1'
import { match, P as p } from 'ts-pattern'
import * as Datasets from './Domain/Datasets/index.ts'
import * as Preprints from './Domain/Preprints/index.ts'
import { PhilsciPreprintId, PreprintDoiD, fromPreprintDoi } from './Domain/Preprints/index.ts'
import { FptsToEffect } from './RefactoringUtilities/index.ts'
import { isDoi } from './types/Doi.ts'
import { FieldIdSchema, isFieldId } from './types/field.ts'
import { Iso639, ProfileId, Uuid } from './types/index.ts'
import { OrcidC } from './types/OrcidId.ts'
import { PseudonymC } from './types/Pseudonym.ts'
import { SlugSchema } from './types/Slug.ts'
import { UuidC } from './types/Uuid.ts'

const NumberFromStringSchema = Schema.String.pipe(
  Schema.decodeTo(Schema.Number, {
    decode: SchemaGetter.transformEffect(string =>
      Option.match(EffectNumber.parse(string), {
        onNone: () => Effect.fail(new SchemaIssue.InvalidValue(undefined, string)),
        onSome: Effect.succeed,
      }),
    ),
    encode: SchemaGetter.String(),
  }),
)

export interface Route<A extends { readonly [K in keyof A]: unknown }> {
  path: `/${string}`
  href: (a: A) => `/${string}`
  schema: Schema.Codec<A, { readonly [K in keyof A]: string }>
}

export interface QueryRoute<
  A extends { readonly [K in keyof A]: unknown },
  I extends { readonly [K in keyof I]: string | ReadonlyArray<string> | undefined },
> {
  path: `/${string}`
  href: (a: A) => `/${string}`
  schema: Schema.Codec<A, I>
}

const Route: <A extends { readonly [K in keyof A]: unknown }>(route: Route<A>) => Route<A> = identity

const QueryRoute = <
  A extends { readonly [K in keyof A]: unknown },
  I extends { readonly [K in keyof I]: string | ReadonlyArray<string> | undefined },
>({
  path,
  schema,
}: {
  path: `/${string}`
  schema: Schema.Codec<A, I>
}): QueryRoute<A, I> => ({
  path,
  href: flow(
    Record.filter(value => value !== undefined) as never,
    Schema.encodeSync(Schema.RecordFromUrlParams.pipe(Schema.decodeTo(schema))),
    urlParams =>
      Array.isReadonlyArrayEmpty(urlParams.params)
        ? path
        : (`${path}?${UrlParams.toString(urlParams)}` satisfies `/${string}`),
  ),
  schema,
})

export const HomePage = '/'
export const Inbox = '/inbox'
export const AboutUs = '/about'
export const ChooseLocale = '/choose-language'
export const Menu = '/menu'
export const PrivacyPolicy = '/privacy-policy'
export const Trainings = '/trainings'
export const ChampionsProgram = '/champions-program'
export const People = '/people'
export const HowToUse = '/how-to-use'
export const CodeOfConduct = '/code-of-conduct'
export const EdiaStatement = '/edia-statement'
export const Clubs = '/clubs'
export const Funding = '/funding'
export const Partners = '/partners'
export const LiveReviews = '/live-reviews'
export const Resources = '/resources'
export const LogIn = '/log-in'
export const LogInDemo = '/log-in-demo'
export const LogOut = '/log-out'
export const ClubsData = '/clubs-data'
export const MyReviewRequests = '/my-review-requests'
export const ChangeRequestedReviewNotifications = '/my-details/change-requested-review-notifications'
export const ChangeAvatar = '/my-details/change-avatar'
export const RemoveAvatar = '/my-details/remove-avatar'
export const ChangeLanguages = '/my-details/change-languages'
export const ChangeLocation = '/my-details/change-location'
export const ChangeResearchInterests = '/my-details/change-research-interests'
export const ChangeCareerStage = '/my-details/change-career-stage'
export const ChangeOpenForRequests = '/my-details/change-open-for-requests'
export const ChangeCareerStageVisibility = '/my-details/change-career-stage-visibility'
export const ChangeLanguagesVisibility = '/my-details/change-languages-visibility'
export const ChangeLocationVisibility = '/my-details/change-location-visibility'
export const ChangeResearchInterestsVisibility = '/my-details/change-research-interests-visibility'
export const ChangeOpenForRequestsVisibility = '/my-details/change-open-for-requests-visibility'
export const Matchmaking = '/matchmaking'

const stringStartsWith =
  <P extends string>(prefix: P) =>
  (s: string): s is `${P}${string}` =>
    s.startsWith(prefix)

const EmptyStringAsOptional = <A, R>(schema: Schema.Codec<A, string, R, R>) =>
  Schema.optionalKey(Schema.String).pipe(
    Schema.decodeTo(Schema.optionalKey(schema), {
      decode: SchemaGetter.transformOptional(Option.filter(value => value !== '')),
      encode: SchemaGetter.transformOptional(Option.filter(value => typeof value === 'string' && value !== '')),
    }),
  )

const PartialSchema = Schema.optionalKey(Schema.String).pipe(
  Schema.decodeTo(Schema.optionalKey(Schema.Boolean), {
    decode: SchemaGetter.transformOptional(Option.as(true)),
    encode: SchemaGetter.transformOptional(
      flow(
        Option.filter(partial => partial),
        Option.as(''),
      ),
    ),
  }),
)

const PositiveInt = Schema.Number.check(Schema.isGreaterThan(0))
  .pipe(Schema.check(Schema.isInt()))
  .annotate({ identifier: 'PositiveInt' })

const PageNumberSchema = Schema.optionalKey(NumberFromStringSchema).pipe(
  Schema.decodeTo(PositiveInt, {
    decode: SchemaGetter.transformOptional(Option.orElseSome(() => 1)),
    encode: SchemaGetter.transformOptional(Option.filter(page => page !== 1)),
  }),
)

const PreprintIdSchema = Schema.String.pipe(
  Schema.decodeTo(
    Schema.Union([
      Schema.TemplateLiteralParser(['doi-', pipe(Schema.NonEmptyString, Schema.check(Schema.isLowercased()))]),
      Schema.TemplateLiteralParser(['hdl-', Schema.NonEmptyString]),
      Schema.TemplateLiteralParser(['philsci-', Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))]),
    ]),
  ),
).pipe(
  Schema.decodeTo(
    Preprints.IndeterminatePreprintIdFromStringSchema,
    SchemaTransformation.transform({
      decode: parts => {
        switch (parts[0]) {
          case 'doi-':
            return `doi:${parts[1].replaceAll('-', '/').replaceAll('+', '-')}` as const
          case 'hdl-':
            return `hdl:${parts[1].replaceAll('-', '/').replaceAll('+', '-')}` as const
          case 'philsci-':
            return `https://philsci-archive.pitt.edu/${parts[1]}/` as const
        }
      },
      encode: flow(
        Match.value,
        Match.when(
          stringStartsWith('doi:'),
          id => ['doi-', id.slice(4).toLowerCase().replaceAll('-', '+').replaceAll('/', '-')] as const,
        ),
        Match.when(
          stringStartsWith('hdl:'),
          id => ['hdl-', id.slice(4).replaceAll('-', '+').replaceAll('/', '-')] as const,
        ),
        Match.when(
          stringStartsWith('https://philsci-archive.pitt.edu/'),
          id => ['philsci-', Number.parseInt(id.slice(33, -1), 10)] as const,
        ),
        Match.exhaustive,
      ),
    }),
  ),
)

const DatasetIdSchema = Schema.String.pipe(
  Schema.decodeTo(
    Schema.TemplateLiteralParser(['doi-', pipe(Schema.NonEmptyString, Schema.check(Schema.isLowercased()))]),
  ),
).pipe(
  Schema.decodeTo(
    Datasets.DatasetIdFromString,
    SchemaTransformation.transform({
      decode: ([, match]) => `doi:${match.replaceAll('-', '/').replaceAll('+', '-')}` as const,
      encode: value => ['doi-', value.slice(4).toLowerCase().replaceAll('-', '+').replaceAll('/', '-')] as const,
    }),
  ),
)

export const OrcidAuth = QueryRoute({
  path: '/orcid',
  schema: Schema.Union([
    Schema.Struct({
      code: Schema.String,
      state: Schema.String.pipe(Schema.withDecodingDefaultType(Effect.succeed(''))),
    }),
    Schema.Struct({
      error: Schema.String,
      state: Schema.String.pipe(Schema.withDecodingDefaultType(Effect.succeed(''))),
    }),
  ]),
})

export const VerifyEmailAddress = QueryRoute({
  path: '/verify-email-address',
  schema: Schema.Struct({
    verificationToken: Uuid.UuidSchema,
    redirectTo: Schema.optional(Schema.TemplateLiteral(['/', Schema.String])),
  }),
})

export const RequestsData = QueryRoute({
  path: '/requests-data',
  schema: Schema.Struct({
    cursor: Schema.optionalKey(Uuid.UuidSchema),
  }),
})

export const Blog = QueryRoute({
  path: '/blog',
  schema: Schema.Struct({
    page: PageNumberSchema,
  }),
})

export const BlogPost = Route({
  path: '/blog/:slug',
  href: params => `/blog/${params.slug}`,
  schema: Schema.Struct({ slug: SlugSchema }),
})

export const Tag = QueryRoute({
  path: '/blog/tags/champions-program',
  schema: Schema.Struct({
    page: PageNumberSchema,
  }),
})

export const Newsletter = QueryRoute({
  path: '/newsletter',
  schema: Schema.Struct({
    page: PageNumberSchema,
  }),
})

export const Weeknotes = QueryRoute({
  path: '/weeknotes',
  schema: Schema.Struct({
    page: PageNumberSchema,
  }),
})

export const ClubProfile = Route({
  path: '/clubs/:slug',
  href: params => `/clubs/${params.slug}`,
  schema: Schema.Struct({ slug: SlugSchema }),
})

export const PreprintReviews = Route({
  path: '/preprints/:id',
  href: params => `/preprints/${encodeURIComponent(Schema.encodeSync(PreprintIdSchema)(params.id))}`,
  schema: Schema.Struct({ id: PreprintIdSchema }),
})

export const DatasetReviews = Route({
  path: '/datasets/:datasetId',
  href: params => `/datasets/${Schema.encodeSync(DatasetIdSchema)(params.datasetId)}`,
  schema: Schema.Struct({ datasetId: DatasetIdSchema }),
})

/** @deprecated */
export const DatasetReview = Route({
  path: '/reviews/:datasetReviewId',
  href: params => `/reviews/${params.datasetReviewId}`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const Review = Route({
  path: '/reviews/:id',
  href: params => `/reviews/${params.id}`,
  schema: Schema.Struct({ id: Schema.Union([Uuid.UuidSchema, NumberFromStringSchema.check(Schema.isInt())]) }),
})

export const ReviewRequests = QueryRoute({
  path: '/review-requests',
  schema: Schema.Struct({
    field: EmptyStringAsOptional(FieldIdSchema),
    language: EmptyStringAsOptional(Iso639.Iso6391Schema),
    page: PageNumberSchema,
    server: EmptyStringAsOptional(Schema.NonEmptyString),
  }),
})

export const RequestAReview = '/request-a-prereview'

export const RequestAReviewOfThisPreprint = Route({
  path: '/preprints/:preprintId/request-a-prereview',
  href: params =>
    `/preprints/${encodeURIComponent(Schema.encodeSync(PreprintIdSchema)(params.preprintId))}/request-a-prereview`,
  schema: Schema.Struct({ preprintId: PreprintIdSchema }),
})

export const RequestAReviewStartNow = Route({
  path: '/preprints/:preprintId/request-a-prereview/start-now',
  href: params =>
    `/preprints/${encodeURIComponent(Schema.encodeSync(PreprintIdSchema)(params.preprintId))}/request-a-prereview/start-now`,
  schema: Schema.Struct({ preprintId: PreprintIdSchema }),
})

export const RequestAReviewOfThisDataset = Route({
  path: '/datasets/:datasetId/request-a-prereview',
  href: params => `/datasets/${Schema.encodeSync(DatasetIdSchema)(params.datasetId)}/request-a-prereview`,
  schema: Schema.Struct({ datasetId: DatasetIdSchema }),
})

export const RequestAReviewStartNowForADataset = Route({
  path: '/datasets/:datasetId/request-a-prereview/start-now',
  href: params => `/datasets/${Schema.encodeSync(DatasetIdSchema)(params.datasetId)}/request-a-prereview/start-now`,
  schema: Schema.Struct({ datasetId: DatasetIdSchema }),
})

export const RequestAReviewChooseYourPersona = Route({
  path: '/request-a-review/:reviewRequestId/choose-name',
  href: params => `/request-a-review/${params.reviewRequestId}/choose-name`,
  schema: Schema.Struct({ reviewRequestId: Uuid.UuidSchema }),
})

export const RequestAReviewEnterEmailAddress = Route({
  path: '/request-a-review/:reviewRequestId/enter-email-address',
  href: params => `/request-a-review/${params.reviewRequestId}/enter-email-address`,
  schema: Schema.Struct({ reviewRequestId: Uuid.UuidSchema }),
})

export const RequestAReviewNeedToVerifyEmailAddress = Route({
  path: '/request-a-review/:reviewRequestId/need-to-verify-email-address',
  href: params => `/request-a-review/${params.reviewRequestId}/need-to-verify-email-address`,
  schema: Schema.Struct({ reviewRequestId: Uuid.UuidSchema }),
})

export const RequestAReviewReceiveNotifications = Route({
  path: '/request-a-review/:reviewRequestId/receive-notifications',
  href: params => `/request-a-review/${params.reviewRequestId}/receive-notifications`,
  schema: Schema.Struct({ reviewRequestId: Uuid.UuidSchema }),
})

export const RequestAReviewCheckYourRequest = Route({
  path: '/request-a-review/:reviewRequestId/check-your-request',
  href: params => `/request-a-review/${params.reviewRequestId}/check-your-request`,
  schema: Schema.Struct({ reviewRequestId: Uuid.UuidSchema }),
})

export const RequestAReviewPublished = Route({
  path: '/request-a-review/:reviewRequestId/request-published',
  href: params => `/request-a-review/${params.reviewRequestId}/request-published`,
  schema: Schema.Struct({ reviewRequestId: Uuid.UuidSchema }),
})

export const ReviewAPreprintAddToAClub = Route({
  path: '/preprints/:preprintId/write-a-prereview/add-to-club',
  href: params =>
    `/preprints/${encodeURIComponent(Schema.encodeSync(PreprintIdSchema)(params.preprintId))}/write-a-prereview/add-to-club`,
  schema: Schema.Struct({ preprintId: PreprintIdSchema }),
})

export const ReviewAPreprintUseOfAi = Route({
  path: '/preprints/:preprintId/write-a-prereview/use-of-ai',
  href: params =>
    `/preprints/${encodeURIComponent(Schema.encodeSync(PreprintIdSchema)(params.preprintId))}/write-a-prereview/use-of-ai`,
  schema: Schema.Struct({ preprintId: PreprintIdSchema }),
})

export const ReviewAPreprintReviewBeingPublished = Route({
  path: '/review-a-preprint/:preprintReviewId/review-being-published',
  href: params => `/review-a-preprint/${params.preprintReviewId}/review-being-published`,
  schema: Schema.Struct({ preprintReviewId: Uuid.UuidSchema, partial: PartialSchema }),
})

export const ReviewAPreprintReviewPublished = Route({
  path: '/review-a-preprint/:preprintReviewId/review-published',
  href: params => `/review-a-preprint/${params.preprintReviewId}/review-published`,
  schema: Schema.Struct({ preprintReviewId: Uuid.UuidSchema }),
})

export const ReviewADataset = '/review-a-dataset'

export const ReviewThisDataset = Route({
  path: '/datasets/:datasetId/review-this-dataset',
  href: params => `/datasets/${Schema.encodeSync(DatasetIdSchema)(params.datasetId)}/review-this-dataset`,
  schema: Schema.Struct({ datasetId: DatasetIdSchema }),
})

export const ReviewThisDatasetStartNow = Route({
  path: '/datasets/:datasetId/start-now',
  href: params => `/datasets/${Schema.encodeSync(DatasetIdSchema)(params.datasetId)}/start-now`,
  schema: Schema.Struct({ datasetId: DatasetIdSchema }),
})

export const ReviewADatasetRateTheQuality = Route({
  path: '/review-a-dataset/:datasetReviewId/rate-the-quality',
  href: params => `/review-a-dataset/${params.datasetReviewId}/rate-the-quality`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetFollowsFairAndCarePrinciples = Route({
  path: '/review-a-dataset/:datasetReviewId/follows-fair-and-care-principles',
  href: params => `/review-a-dataset/${params.datasetReviewId}/follows-fair-and-care-principles`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetHasEnoughMetadata = Route({
  path: '/review-a-dataset/:datasetReviewId/has-enough-metadata',
  href: params => `/review-a-dataset/${params.datasetReviewId}/has-enough-metadata`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetHasTrackedChanges = Route({
  path: '/review-a-dataset/:datasetReviewId/has-tracked-changes',
  href: params => `/review-a-dataset/${params.datasetReviewId}/has-tracked-changes`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetHasDataCensoredOrDeleted = Route({
  path: '/review-a-dataset/:datasetReviewId/has-data-censored-or-deleted',
  href: params => `/review-a-dataset/${params.datasetReviewId}/has-data-censored-or-deleted`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetIsAppropriateForThisKindOfResearch = Route({
  path: '/review-a-dataset/:datasetReviewId/is-appropriate-for-this-kind-of-research',
  href: params => `/review-a-dataset/${params.datasetReviewId}/is-appropriate-for-this-kind-of-research`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetSupportsRelatedConclusions = Route({
  path: '/review-a-dataset/:datasetReviewId/supports-related-conclusions',
  href: params => `/review-a-dataset/${params.datasetReviewId}/supports-related-conclusions`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetIsDetailedEnough = Route({
  path: '/review-a-dataset/:datasetReviewId/is-detailed-enough',
  href: params => `/review-a-dataset/${params.datasetReviewId}/is-detailed-enough`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetIsErrorFree = Route({
  path: '/review-a-dataset/:datasetReviewId/is-error-free',
  href: params => `/review-a-dataset/${params.datasetReviewId}/is-error-free`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetMattersToItsAudience = Route({
  path: '/review-a-dataset/:datasetReviewId/matters-to-its-audience',
  href: params => `/review-a-dataset/${params.datasetReviewId}/matters-to-its-audience`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetIsReadyToBeShared = Route({
  path: '/review-a-dataset/:datasetReviewId/is-ready-to-be-shared',
  href: params => `/review-a-dataset/${params.datasetReviewId}/is-ready-to-be-shared`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetIsMissingAnything = Route({
  path: '/review-a-dataset/:datasetReviewId/is-missing-anything',
  href: params => `/review-a-dataset/${params.datasetReviewId}/is-missing-anything`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetChooseYourPersona = Route({
  path: '/review-a-dataset/:datasetReviewId/choose-name',
  href: params => `/review-a-dataset/${params.datasetReviewId}/choose-name`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetOthersNeedToBeListedOnTheReview = Route({
  path: '/review-a-dataset/:datasetReviewId/others-need-to-be-listed',
  href: params => `/review-a-dataset/${params.datasetReviewId}/others-need-to-be-listed`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetAddInvitationToAppear = Route({
  path: '/review-a-dataset/:datasetReviewId/add-author',
  href: params => `/review-a-dataset/${params.datasetReviewId}/add-author`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetRemoveInvitationToAppear = Route({
  path: '/review-a-dataset/:datasetReviewId/remove-author/:invitationId',
  href: params => `/review-a-dataset/${params.datasetReviewId}/remove-author/${params.invitationId}`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema, invitationId: Uuid.UuidSchema }),
})

export const ReviewADatasetCheckInvitationsToAppear = Route({
  path: '/review-a-dataset/:datasetReviewId/add-more-authors',
  href: params => `/review-a-dataset/${params.datasetReviewId}/add-more-authors`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetUseOfAi = Route({
  path: '/review-a-dataset/:datasetReviewId/use-of-ai',
  href: params => `/review-a-dataset/${params.datasetReviewId}/use-of-ai`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetDeclareCompetingInterests = Route({
  path: '/review-a-dataset/:datasetReviewId/declare-competing-interests',
  href: params => `/review-a-dataset/${params.datasetReviewId}/declare-competing-interests`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetDeclareFollowingCodeOfConduct = Route({
  path: '/review-a-dataset/:datasetReviewId/declare-following-code-of-conduct',
  href: params => `/review-a-dataset/${params.datasetReviewId}/declare-following-code-of-conduct`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetCheckYourReview = Route({
  path: '/review-a-dataset/:datasetReviewId/check-your-review',
  href: params => `/review-a-dataset/${params.datasetReviewId}/check-your-review`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetReviewBeingPublished = Route({
  path: '/review-a-dataset/:datasetReviewId/review-being-published',
  href: params => `/review-a-dataset/${params.datasetReviewId}/review-being-published`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const ReviewADatasetReviewPublished = Route({
  path: '/review-a-dataset/:datasetReviewId/review-published',
  href: params => `/review-a-dataset/${params.datasetReviewId}/review-published`,
  schema: Schema.Struct({ datasetReviewId: Uuid.UuidSchema }),
})

export const AuthorInviteStartNow = Route({
  path: '/author-invites/:invitationId/start-now',
  href: params => `/author-invites/${params.invitationId}/start-now`,
  schema: Schema.Struct({ invitationId: Uuid.UuidSchema }),
})

export const AuthorInviteAcceptInvite = Route({
  path: '/author-invites/:invitationId/accept-invite',
  href: params => `/author-invites/${params.invitationId}/accept-invite`,
  schema: Schema.Struct({ invitationId: Uuid.UuidSchema }),
})

export const AuthorInviteDecline = Route({
  path: '/author-invites/:invitationId/decline',
  href: params => `/author-invites/${params.invitationId}/decline`,
  schema: Schema.Struct({ invitationId: Uuid.UuidSchema }),
})

export const AuthorInviteChooseYourPersona = Route({
  path: '/author-invites/:reviewId/choose-name',
  href: params => `/author-invites/${params.reviewId}/choose-name`,
  schema: Schema.Struct({ reviewId: Schema.Union([Uuid.UuidSchema, NumberFromStringSchema.check(Schema.isInt())]) }),
})

export const AuthorInviteEnterEmailAddress = Route({
  path: '/author-invites/:reviewId/enter-email-address',
  href: params => `/author-invites/${params.reviewId}/enter-email-address`,
  schema: Schema.Struct({ reviewId: Schema.Union([Uuid.UuidSchema, NumberFromStringSchema.check(Schema.isInt())]) }),
})

export const AuthorInviteNeedToVerifyEmailAddress = Route({
  path: '/author-invites/:reviewId/verify-email-address',
  href: params => `/author-invites/${params.reviewId}/verify-email-address`,
  schema: Schema.Struct({ reviewId: Schema.Union([Uuid.UuidSchema, NumberFromStringSchema.check(Schema.isInt())]) }),
})

export const AuthorInviteConfirmAuthorChoices = Route({
  path: '/author-invites/:reviewId/check-your-prereview',
  href: params => `/author-invites/${params.reviewId}/check-your-prereview`,
  schema: Schema.Struct({ reviewId: Schema.Union([Uuid.UuidSchema, NumberFromStringSchema.check(Schema.isInt())]) }),
})

export const AuthorInvitePublished = Route({
  path: '/author-invites/:reviewId/name-published',
  href: params => `/author-invites/${params.reviewId}/name-published`,
  schema: Schema.Struct({ reviewId: Schema.Union([Uuid.UuidSchema, NumberFromStringSchema.check(Schema.isInt())]) }),
})

export const WriteComment = Route({
  path: '/reviews/:id/write-a-comment',
  href: params => `/reviews/${params.id}/write-a-comment`,
  schema: Schema.Struct({ id: Schema.Union([Uuid.UuidSchema, NumberFromStringSchema.check(Schema.isInt())]) }),
})

export const WriteCommentStartNow = Route({
  path: '/reviews/:id/write-a-comment/start-now',
  href: params => `/reviews/${params.id}/write-a-comment/start-now`,
  schema: Schema.Struct({ id: Schema.Union([Uuid.UuidSchema, NumberFromStringSchema.check(Schema.isInt())]) }),
})

export const WriteCommentEnterComment = Route({
  path: '/write-a-comment/:commentId/write-your-comment',
  href: params => `/write-a-comment/${params.commentId}/write-your-comment`,
  schema: Schema.Struct({ commentId: Uuid.UuidSchema }),
})

export const WriteCommentChoosePersona = Route({
  path: '/write-a-comment/:commentId/choose-name',
  href: params => `/write-a-comment/${params.commentId}/choose-name`,
  schema: Schema.Struct({ commentId: Uuid.UuidSchema }),
})

export const WriteCommentCompetingInterests = Route({
  path: '/write-a-comment/:commentId/competing-interests',
  href: params => `/write-a-comment/${params.commentId}/competing-interests`,
  schema: Schema.Struct({ commentId: Uuid.UuidSchema }),
})

export const WriteCommentCodeOfConduct = Route({
  path: '/write-a-comment/:commentId/code-of-conduct',
  href: params => `/write-a-comment/${params.commentId}/code-of-conduct`,
  schema: Schema.Struct({ commentId: Uuid.UuidSchema }),
})

export const WriteCommentEnterEmailAddress = Route({
  path: '/write-a-comment/:commentId/enter-email-address',
  href: params => `/write-a-comment/${params.commentId}/enter-email-address`,
  schema: Schema.Struct({ commentId: Uuid.UuidSchema }),
})

export const WriteCommentNeedToVerifyEmailAddress = Route({
  path: '/write-a-comment/:commentId/need-to-verify-email-address',
  href: params => `/write-a-comment/${params.commentId}/need-to-verify-email-address`,
  schema: Schema.Struct({ commentId: Uuid.UuidSchema }),
})

export const WriteCommentCheck = Route({
  path: '/write-a-comment/:commentId/check-your-comment',
  href: params => `/write-a-comment/${params.commentId}/check-your-comment`,
  schema: Schema.Struct({ commentId: Uuid.UuidSchema }),
})

export const WriteCommentPublishing = Route({
  path: '/write-a-comment/:commentId/comment-being-published',
  href: params => `/write-a-comment/${params.commentId}/comment-being-published`,
  schema: Schema.Struct({ commentId: Uuid.UuidSchema }),
})

export const WriteCommentPublished = Route({
  path: '/write-a-comment/:commentId/comment-published',
  href: params => `/write-a-comment/${params.commentId}/comment-published`,
  schema: Schema.Struct({ commentId: Uuid.UuidSchema }),
})

const IntegerFromStringC = C.make(
  pipe(
    D.string,
    D.parse(s => {
      const n = +s
      return isNaN(n) || !Number.isInteger(n) || n.toString() !== s ? D.failure(s, 'integer') : D.success(n)
    }),
  ),
  {
    encode: value => value.toString(),
  },
)

// Unfortunately, there's no way to describe a union encoder, so we must implement it ourselves.
// Refs https://github.com/gcanti/io-ts/issues/625#issuecomment-1007478009
const EmptyAsUndefinedC = <I, O, A>(codec: C.Codec<I, O, A>) =>
  C.make(
    D.union(
      codec,
      pipe(
        D.literal(''),
        D.map(() => undefined),
      ),
    ),
    { encode: value => (value === undefined ? '' : codec.encode(value)) },
  ) satisfies C.Codec<I, O | '', A | undefined>

const FieldIdC = pipe(C.string, C.refine(isFieldId, 'FieldId'))

const LanguageC = pipe(C.string, C.refine(iso6391.validate, 'LanguageCode'))

const OrcidProfileIdC = pipe(
  OrcidC,
  C.imap(ProfileId.forOrcid, profile => profile.orcid),
)

const SlugC = C.make(
  pipe(
    D.string,
    D.parse(s => (s.toLowerCase() === s ? D.success(s.replaceAll('-', ' ')) : D.failure(s, 'Slug'))),
  ),
  {
    encode: string => string.toLowerCase().replaceAll(' ', '-'),
  },
)

const capitalCase = (string: string) => string.replaceAll(/\b[a-z]/g, String.toUpperCase)

const PseudonymSlugC = pipe(SlugC, C.imap(capitalCase, identity), C.compose(PseudonymC))

const PseudonymProfileIdC = pipe(
  PseudonymSlugC,
  C.imap(ProfileId.forPseudonym, profile => profile.pseudonym),
)

// Unfortunately, there's no way to describe a union encoder, so we must implement it ourselves.
// Refs https://github.com/gcanti/io-ts/issues/625#issuecomment-1007478009
const ProfileIdC = C.make(D.union(OrcidProfileIdC, PseudonymProfileIdC), {
  encode: ProfileId.match({ onOrcid: OrcidProfileIdC.encode, onPseudonym: PseudonymProfileIdC.encode }),
})

const PreprintDoiC = C.make(
  pipe(
    D.string,
    D.parse(s => {
      const [, match] = /^doi-(.+)$/.exec(s) ?? []

      if (typeof match === 'string' && match.toLowerCase() === match) {
        return pipe(PreprintDoiD, D.map(fromPreprintDoi)).decode(match.replaceAll('-', '/').replaceAll('+', '-'))
      }

      return D.failure(s, 'DOI')
    }),
  ),
  {
    encode: id => `doi-${id.value.toLowerCase().replaceAll('-', '+').replaceAll('/', '-')}`,
  },
)

const PreprintPhilsciC = C.make(
  pipe(
    D.string,
    D.parse(s => {
      const [, match] = /^philsci-([1-9][0-9]*)$/.exec(s) ?? []

      if (typeof match === 'string') {
        return D.success(new PhilsciPreprintId({ value: parseInt(match, 10) }))
      }

      return D.failure(s, 'ID')
    }),
  ),
  {
    encode: id => `philsci-${id.value}`,
  },
)

const PreprintKtisisC = C.make(
  pipe(
    D.string,
    D.parse(s => {
      const [, match] = /^hdl-(.+)$/.exec(s) ?? []

      if (typeof match === 'string') {
        return Option.match(
          Schema.decodeUnknownOption(Preprints.KtisisPreprintIdFromStringSchema)(
            `hdl:${match.replaceAll('-', '/').replaceAll('+', '-')}`,
          ),
          { onNone: () => D.failure(s, 'ID'), onSome: D.success },
        )
      }

      return D.failure(s, 'ID')
    }),
  ),
  {
    encode: id => `hdl-${id.value.replaceAll('-', '+').replaceAll('/', '-')}`,
  },
)

// Unfortunately, there's no way to describe a union encoder, so we must implement it ourselves.
// Refs https://github.com/gcanti/io-ts/issues/625#issuecomment-1007478009
const PreprintIdC = C.make(D.union(PreprintDoiC, PreprintKtisisC, PreprintPhilsciC), {
  encode: id =>
    match(id)
      .with({ _tag: 'KtisisPreprintId' }, PreprintKtisisC.encode)
      .with({ _tag: 'PhilsciPreprintId' }, PreprintPhilsciC.encode)
      .with({ value: p.when(isDoi) }, PreprintDoiC.encode)
      .exhaustive(),
})

export const connectOrcidMatch = pipe(P.lit('connect-orcid'), P.andThen(P.end))

export const connectOrcidStartMatch = pipe(P.lit('connect-orcid'), P.andThen(P.lit('start-now')), P.andThen(P.end))

export const connectOrcidCodeMatch = pipe(
  P.lit('connect-orcid'),
  P.andThen(query(C.struct({ code: C.string }))),
  P.andThen(P.end),
)

export const connectOrcidErrorMatch = pipe(
  P.lit('connect-orcid'),
  P.andThen(query(C.struct({ error: C.string }))),
  P.andThen(P.end),
)

export const disconnectOrcidMatch = pipe(P.lit('disconnect-orcid'), P.andThen(P.end))

export const connectSlackMatch = pipe(P.lit('connect-slack'), P.andThen(P.end))

export const connectSlackStartMatch = pipe(P.lit('connect-slack'), P.andThen(P.lit('start-now')), P.andThen(P.end))

export const connectSlackCodeMatch = pipe(
  P.lit('connect-slack'),
  P.andThen(query(C.struct({ code: C.string, state: C.string }))),
  P.andThen(P.end),
)

export const connectSlackErrorMatch = pipe(
  P.lit('connect-slack'),
  P.andThen(query(C.struct({ error: C.string }))),
  P.andThen(P.end),
)

export const disconnectSlackMatch = pipe(P.lit('disconnect-slack'), P.andThen(P.end))

export const myPrereviewsMatch = pipe(P.lit('my-prereviews'), P.andThen(P.end))

export const myDetailsMatch = pipe(P.lit('my-details'), P.andThen(P.end))

export const changeContactEmailAddressMatch = pipe(
  P.lit('my-details'),
  P.andThen(P.lit('change-email-address')),
  P.andThen(P.end),
)

export const profileMatch = pipe(P.lit('profiles'), P.andThen(type('profile', ProfileIdC)), P.andThen(P.end))

export const reviewsMatch = pipe(
  P.lit('reviews'),
  P.andThen(
    query(
      C.partial({
        field: EmptyAsUndefinedC(FieldIdC),
        language: EmptyAsUndefinedC(LanguageC),
        page: IntegerFromStringC,
      }),
    ),
  ),
  P.andThen(P.end),
)

const writeReviewBaseMatch = pipe(
  P.lit('preprints'),
  P.andThen(type('id', PreprintIdC)),
  P.andThen(P.lit('write-a-prereview')),
)

export const reviewAPreprintMatch = pipe(P.lit('review-a-preprint'), P.andThen(P.end))

export const writeReviewMatch = pipe(writeReviewBaseMatch, P.andThen(P.end))

export const writeReviewStartMatch = pipe(writeReviewBaseMatch, P.andThen(P.lit('start-now')), P.andThen(P.end))

export const writeReviewReviewTypeMatch = pipe(writeReviewBaseMatch, P.andThen(P.lit('review-type')), P.andThen(P.end))

export const writeReviewReviewMatch = pipe(
  writeReviewBaseMatch,
  P.andThen(P.lit('write-your-prereview')),
  P.andThen(P.end),
)

export const writeReviewIntroductionMatchesMatch = pipe(
  writeReviewBaseMatch,
  P.andThen(P.lit('introduction-matches')),
  P.andThen(P.end),
)

export const writeReviewMethodsAppropriateMatch = pipe(
  writeReviewBaseMatch,
  P.andThen(P.lit('methods-appropriate')),
  P.andThen(P.end),
)

export const writeReviewResultsSupportedMatch = pipe(
  writeReviewBaseMatch,
  P.andThen(P.lit('results-supported')),
  P.andThen(P.end),
)

export const writeReviewDataPresentationMatch = pipe(
  writeReviewBaseMatch,
  P.andThen(P.lit('data-presentation')),
  P.andThen(P.end),
)

export const writeReviewFindingsNextStepsMatch = pipe(
  writeReviewBaseMatch,
  P.andThen(P.lit('findings-next-steps')),
  P.andThen(P.end),
)

export const writeReviewNovelMatch = pipe(writeReviewBaseMatch, P.andThen(P.lit('novel')), P.andThen(P.end))

export const writeReviewLanguageEditingMatch = pipe(
  writeReviewBaseMatch,
  P.andThen(P.lit('language-editing')),
  P.andThen(P.end),
)

export const writeReviewShouldReadMatch = pipe(writeReviewBaseMatch, P.andThen(P.lit('should-read')), P.andThen(P.end))

export const writeReviewReadyFullReviewMatch = pipe(
  writeReviewBaseMatch,
  P.andThen(P.lit('ready-full-review')),
  P.andThen(P.end),
)

export const writeReviewPersonaMatch = pipe(writeReviewBaseMatch, P.andThen(P.lit('choose-name')), P.andThen(P.end))

export const writeReviewAuthorsMatch = pipe(writeReviewBaseMatch, P.andThen(P.lit('more-authors')), P.andThen(P.end))

export const writeReviewAddAuthorMatch = pipe(writeReviewBaseMatch, P.andThen(P.lit('add-author')), P.andThen(P.end))

export const writeReviewChangeAuthorMatch = pipe(
  writeReviewBaseMatch,
  P.andThen(P.lit('change-author')),
  P.andThen(query(C.struct({ number: IntegerFromStringC }))),
  P.andThen(P.end),
)

export const writeReviewRemoveAuthorMatch = pipe(
  writeReviewBaseMatch,
  P.andThen(P.lit('remove-author')),
  P.andThen(query(C.struct({ number: IntegerFromStringC }))),
  P.andThen(P.end),
)

export const writeReviewAddAuthorsMatch = pipe(
  writeReviewBaseMatch,
  P.andThen(P.lit('add-more-authors')),
  P.andThen(P.end),
)

export const writeReviewCompetingInterestsMatch = pipe(
  writeReviewBaseMatch,
  P.andThen(P.lit('competing-interests')),
  P.andThen(P.end),
)

export const writeReviewConductMatch = pipe(writeReviewBaseMatch, P.andThen(P.lit('code-of-conduct')), P.andThen(P.end))

export const writeReviewEnterEmailAddressMatch = pipe(
  writeReviewBaseMatch,
  P.andThen(P.lit('enter-email-address')),
  P.andThen(P.end),
)

export const writeReviewNeedToVerifyEmailAddressMatch = pipe(
  writeReviewBaseMatch,
  P.andThen(P.lit('verify-email-address')),
  P.andThen(P.end),
)

export const writeReviewPublishMatch = pipe(
  writeReviewBaseMatch,
  P.andThen(P.lit('check-your-prereview')),
  P.andThen(P.end),
)

export const authorInviteMatch = pipe(P.lit('author-invite'), P.andThen(type('id', UuidC)), P.andThen(P.end))

export const authorInviteDeclineMatch = pipe(
  P.lit('author-invite'),
  P.andThen(type('id', UuidC)),
  P.andThen(P.lit('decline')),
  P.andThen(P.end),
)

export const authorInviteStartMatch = pipe(
  P.lit('author-invite'),
  P.andThen(type('id', UuidC)),
  P.andThen(P.lit('start-now')),
  P.andThen(P.end),
)

export const authorInvitePersonaMatch = pipe(
  P.lit('author-invite'),
  P.andThen(type('id', UuidC)),
  P.andThen(P.lit('choose-name')),
  P.andThen(P.end),
)

export const authorInviteEnterEmailAddressMatch = pipe(
  P.lit('author-invite'),
  P.andThen(type('id', UuidC)),
  P.andThen(P.lit('enter-email-address')),
  P.andThen(P.end),
)

export const authorInviteNeedToVerifyEmailAddressMatch = pipe(
  P.lit('author-invite'),
  P.andThen(type('id', UuidC)),
  P.andThen(P.lit('verify-email-address')),
  P.andThen(P.end),
)

export const authorInviteCheckMatch = pipe(
  P.lit('author-invite'),
  P.andThen(type('id', UuidC)),
  P.andThen(P.lit('check-your-prereview')),
  P.andThen(P.end),
)

export const authorInvitePublishedMatch = pipe(
  P.lit('author-invite'),
  P.andThen(type('id', UuidC)),
  P.andThen(P.lit('name-published')),
  P.andThen(P.end),
)

export const usersDataMatch = pipe(P.lit('users-data'), P.andThen(P.end))

export const reviewsDataMatch = pipe(P.lit('reviews-data'), P.andThen(P.end))

export const scietyListMatch = pipe(P.lit('sciety-list'), P.andThen(P.end))

// https://github.com/gcanti/fp-ts-routing/pull/64
function query<A>(codec: C.Codec<unknown, Record<string, P.QueryValues>, A>): P.Match<A> {
  return new P.Match(
    new P.Parser(r =>
      Option.map(Option.getSuccess(FptsToEffect.either(codec.decode(r.query))), query =>
        Tuple.make(query, new P.Route(r.parts, {})),
      ),
    ),
    new P.Formatter((r, query) => new P.Route(r.parts, codec.encode(query))),
  )
}

function type<K extends string, A>(k: K, type: C.Codec<string, string, A>): P.Match<Record<K, A>> {
  return new P.Match(
    new P.Parser(r => {
      if (typeof r.parts[0] !== 'string') {
        return Option.none()
      }

      const head = r.parts[0]
      const tail = r.parts.slice(1)
      return Option.map(Option.getSuccess(FptsToEffect.either(type.decode(head))), a =>
        Tuple.make(singleton(k, a), new P.Route(tail, r.query)),
      )
    }),
    new P.Formatter((r, o) => new P.Route(r.parts.concat(type.encode(o[k])), r.query)),
  )
}

// oxlint-disable-next-line typescript/no-explicit-any, @typescript-eslint/no-unsafe-return
const singleton = <K extends string, V>(k: K, v: V): Record<K, V> => ({ [k as any]: v }) as any
