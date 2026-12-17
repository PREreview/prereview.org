import { Array, Cause, Effect, flow, Match, pipe, Record, Schema, SchemaTransformation, Struct } from 'effect'
import { type HttpMethod, HttpRouter, HttpServerError, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { Prereviews } from '../../Domain/Prereviews/index.ts'
import * as FeatureFlags from '../../FeatureFlags.ts'
import * as HttpMiddleware from '../../HttpMiddleware/index.ts'
import * as Routes from '../../routes.ts'
import { LoggedInUser } from '../../user.ts'
import * as AuthorInviteFlow from '../AuthorInviteFlow/index.ts'
import { BlogPage } from '../BlogPage/index.ts'
import { ChooseLocalePage } from '../ChooseLocalePage/index.ts'
import { ClubProfilePage } from '../ClubProfilePage/index.ts'
import { ClubsData } from '../clubs-data/index.ts'
import { CmsBlogPostPage } from '../CmsBlogPost.ts'
import { CmsPage } from '../CmsPage.ts'
import { DatasetReviewPage } from '../DatasetReviewPage/index.ts'
import { DatasetReviewsPage } from '../DatasetReviewsPage/index.ts'
import { HavingProblemsPage } from '../HavingProblemsPage/index.ts'
import { HealthCheck } from '../HealthCheck.ts'
import { HomePage } from '../HomePage/index.ts'
import { Inbox } from '../Inbox/index.ts'
import { authenticate, AuthenticateError, logIn, LogOut } from '../log-in/index.ts'
import { LogInDemoUser } from '../LogInDemoUser.ts'
import { MatchmakingPage, MatchmakingSubmission } from '../MatchmakingPage/index.ts'
import { MenuPage } from '../MenuPage/index.ts'
import * as MyDetails from '../MyDetails/index.ts'
import { MyReviewRequestsPage } from '../MyReviewRequestsPage/index.ts'
import { NewsletterPage } from '../NewsletterPage/index.ts'
import type { Page } from '../page.ts'
import { PageNotFound } from '../PageNotFound/index.ts'
import { PartnersPage } from '../PartnersPage/index.ts'
import { PreprintReviewPage } from '../PreprintReviewPage/index.ts'
import { PreprintReviewsPage } from '../PreprintReviewsPage/index.ts'
import * as RequestAReviewFlow from '../RequestAReviewFlow/index.ts'
import { RequestsData } from '../RequestsData.ts'
import * as Response from '../Response/index.ts'
import * as ReviewADatasetFlow from '../ReviewADatasetFlow/index.ts'
import * as ReviewAPreprintFlow from '../ReviewAPreprintFlow/index.ts'
import { ReviewRequestsPage } from '../ReviewRequestsPage/index.ts'
import { RobotsTxt } from '../RobotsTxt.ts'
import { TagPage } from '../TagPage/index.ts'
import { VerifyEmailAddress } from '../VerifyEmailAddress/index.ts'
import { WeeknotesPage } from '../WeeknotesPage/index.ts'
import * as WriteCommentFlow from '../WriteCommentFlow/index.ts'
import { LegacyRouter } from './LegacyRouter.ts'
import { nonEffectRouter } from './NonEffectRouter/index.ts'

const BooleanFromStringSchema = Schema.Literals(['true', 'false']).pipe(
  Schema.decodeTo(
    Schema.Boolean,
    SchemaTransformation.transform({
      decode: literal => literal === 'true',
      encode: boolean => (boolean ? 'true' : 'false'),
    }),
  ),
)

const useMiddleware = <Routes extends ReadonlyArray<HttpRouter.Route<unknown, unknown>>, E, R>(
  routes: Routes,
  middleware: (
    handler: Effect.Effect<
      HttpServerResponse.HttpServerResponse,
      HttpRouter.Route.Error<Routes[number]>,
      HttpRouter.Route.Context<Routes[number]>
    >,
  ) => Effect.Effect<HttpServerResponse.HttpServerResponse, E, R>,
) =>
  Array.map(routes, route =>
    HttpRouter.route(
      route.method,
      route.path,
      middleware(
        route.handler as Effect.Effect<
          HttpServerResponse.HttpServerResponse,
          HttpRouter.Route.Error<Routes[number]>,
          HttpRouter.Route.Context<Routes[number]>
        >,
      ),
      { uninterruptible: route.uninterruptible },
    ),
  )

type RouteError = HttpServerError.HttpServerError | HttpServerError.RequestError

const MakeRoute = <A, E extends RouteError, R>(
  method: HttpMethod.HttpMethod,
  route: Routes.Route<A>,
  handler: (a: A) => Effect.Effect<Response.Response, E, R>,
) =>
  HttpRouter.route(
    method,
    route.path,
    pipe(
      HttpRouter.schemaParams(route.schema),
      Effect.catchTag('SchemaError', () =>
        HttpServerRequest.HttpServerRequest.use(request => new HttpServerError.RouteNotFound({ request })),
      ),
      Effect.andThen(handler),
      Effect.andThen(Response.toHttpServerResponse),
    ),
  )

const MakeQueryRoute = <
  A extends { readonly [K in keyof A]: unknown },
  I extends { readonly [K in keyof I]: string | ReadonlyArray<string> },
  E extends RouteError,
  R,
>(
  method: HttpMethod.HttpMethod,
  route: Routes.QueryRoute<A, I>,
  handler: (a: A) => Effect.Effect<Response.Response | HttpServerResponse.HttpServerResponse, E, R>,
) =>
  HttpRouter.route(
    method,
    route.path,
    pipe(
      HttpServerRequest.schemaSearchParams(route.schema),
      Effect.catchTag('SchemaError', () =>
        HttpServerRequest.HttpServerRequest.use(request => new HttpServerError.RouteNotFound({ request })),
      ),
      Effect.andThen(handler),
      Effect.andThen(response =>
        HttpServerResponse.isHttpServerResponse(response)
          ? Effect.succeed(response)
          : Response.toHttpServerResponse(response),
      ),
    ),
  )

const MakeStaticRoute = <E extends RouteError, R>(
  method: HttpMethod.HttpMethod,
  path: `/${string}`,
  handler: Effect.Effect<Response.Response, E, R>,
) => HttpRouter.route(method, path, Effect.andThen(handler, Response.toHttpServerResponse))

const MakeCmsPageRoute = (path: `/${string}`, current: Page['current'] | undefined) =>
  MakeStaticRoute(
    'GET',
    path,
    pipe(
      Effect.flatMap(FeatureFlags.canPreviewContentFromContentful, condition =>
        condition
          ? pipe(
              HttpServerRequest.schemaSearchParams(Schema.Struct({ preview: BooleanFromStringSchema })),
              Effect.map(Struct.get('preview')),
              Effect.orElseSucceed(() => false),
            )
          : Effect.succeed(false),
      ),
      Effect.andThen(preview => CmsPage({ canonical: path, current, preview })),
    ),
  )

const RequestAReviewFlowRouter = [
  MakeStaticRoute('GET', Routes.RequestAReview, RequestAReviewFlow.RequestAReviewPage()),
  MakeStaticRoute(
    'POST',
    Routes.RequestAReview,
    pipe(
      Effect.Do,
      Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
      Effect.andThen(RequestAReviewFlow.RequestAReviewSubmission),
    ),
  ),
  MakeRoute('GET', Routes.RequestAReviewOfThisPreprint, RequestAReviewFlow.RequestAReviewOfThisPreprintPage),
  MakeRoute('GET', Routes.RequestAReviewOfThisDataset, RequestAReviewFlow.RequestAReviewOfThisDatasetPage),
  MakeRoute('GET', Routes.RequestAReviewStartNow, RequestAReviewFlow.StartNow),
  MakeRoute('GET', Routes.RequestAReviewStartNowForADataset, RequestAReviewFlow.StartNowForADataset),
  MakeRoute('GET', Routes.RequestAReviewChooseYourPersona, RequestAReviewFlow.ChooseYourPersonaPage),
  MakeRoute(
    'POST',
    Routes.RequestAReviewChooseYourPersona,
    flow(
      Effect.succeed,
      Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
      Effect.andThen(RequestAReviewFlow.ChooseYourPersonaSubmission),
    ),
  ),
  MakeRoute('GET', Routes.RequestAReviewEnterEmailAddress, RequestAReviewFlow.EnterEmailAddressPage),
  MakeRoute(
    'POST',
    Routes.RequestAReviewEnterEmailAddress,
    flow(
      Effect.succeed,
      Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
      Effect.andThen(RequestAReviewFlow.EnterEmailAddressSubmission),
    ),
  ),
  MakeRoute('GET', Routes.RequestAReviewReceiveNotifications, RequestAReviewFlow.ReceiveNotificationsPage),
  MakeRoute(
    'POST',
    Routes.RequestAReviewReceiveNotifications,
    flow(
      Effect.succeed,
      Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
      Effect.andThen(RequestAReviewFlow.ReceiveNotificationsSubmission),
    ),
  ),
  MakeRoute('GET', Routes.RequestAReviewNeedToVerifyEmailAddress, RequestAReviewFlow.NeedToVerifyEmailAddressPage),
  MakeRoute('GET', Routes.RequestAReviewCheckYourRequest, RequestAReviewFlow.CheckYourRequestPage),
  MakeRoute('POST', Routes.RequestAReviewCheckYourRequest, RequestAReviewFlow.CheckYourRequestSubmission),
  MakeRoute('GET', Routes.RequestAReviewPublished, RequestAReviewFlow.PublishedPage),
]

const ReviewAPreprintFlowRouter = useMiddleware(
  [
    MakeRoute('GET', Routes.ReviewAPreprintAddToAClub, ReviewAPreprintFlow.AddToAClubPage),
    MakeRoute(
      'POST',
      Routes.ReviewAPreprintAddToAClub,
      flow(
        Effect.succeed,
        Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
        Effect.andThen(ReviewAPreprintFlow.AddToAClubSubmission),
      ),
    ),
    MakeRoute('GET', Routes.ReviewAPreprintUseOfAi, ReviewAPreprintFlow.UseOfAiPage),
    MakeRoute(
      'POST',
      Routes.ReviewAPreprintUseOfAi,
      flow(
        Effect.succeed,
        Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
        Effect.andThen(ReviewAPreprintFlow.UseOfAiSubmission),
      ),
    ),
    MakeRoute('GET', Routes.ReviewAPreprintReviewBeingPublished, ReviewAPreprintFlow.ReviewBeingPublishedPage),
    MakeRoute('GET', Routes.ReviewAPreprintReviewPublished, ReviewAPreprintFlow.ReviewPublishedPage),
  ],
  HttpMiddleware.ensureUserIsLoggedIn,
)

const ReviewADatasetFlowRouter = [
  ...useMiddleware(
    [
      MakeRoute('GET', Routes.ReviewThisDatasetStartNow, ReviewADatasetFlow.StartNow),
      MakeRoute(
        'GET',
        Routes.ReviewADatasetFollowsFairAndCarePrinciples,
        ReviewADatasetFlow.FollowsFairAndCarePrinciplesQuestion,
      ),
      MakeRoute('GET', Routes.ReviewADatasetRateTheQuality, ReviewADatasetFlow.RateTheQualityQuestion),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetRateTheQuality,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.RateTheQualitySubmission),
        ),
      ),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetFollowsFairAndCarePrinciples,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.FollowsFairAndCarePrinciplesSubmission),
        ),
      ),
      MakeRoute('GET', Routes.ReviewADatasetHasEnoughMetadata, ReviewADatasetFlow.HasEnoughMetadataQuestion),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetHasEnoughMetadata,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.HasEnoughMetadataSubmission),
        ),
      ),
      MakeRoute('GET', Routes.ReviewADatasetHasTrackedChanges, ReviewADatasetFlow.HasTrackedChangesQuestion),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetHasTrackedChanges,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.HasTrackedChangesSubmission),
        ),
      ),
      MakeRoute(
        'GET',
        Routes.ReviewADatasetHasDataCensoredOrDeleted,
        ReviewADatasetFlow.HasDataCensoredOrDeletedQuestion,
      ),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetHasDataCensoredOrDeleted,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.HasDataCensoredOrDeletedSubmission),
        ),
      ),
      MakeRoute(
        'GET',
        Routes.ReviewADatasetIsAppropriateForThisKindOfResearch,
        ReviewADatasetFlow.IsAppropriateForThisKindOfResearchQuestion,
      ),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetIsAppropriateForThisKindOfResearch,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.IsAppropriateForThisKindOfResearchSubmission),
        ),
      ),
      MakeRoute(
        'GET',
        Routes.ReviewADatasetSupportsRelatedConclusions,
        ReviewADatasetFlow.SupportsRelatedConclusionsQuestion,
      ),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetSupportsRelatedConclusions,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.SupportsRelatedConclusionsSubmission),
        ),
      ),
      MakeRoute('GET', Routes.ReviewADatasetIsDetailedEnough, ReviewADatasetFlow.IsDetailedEnoughQuestion),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetIsDetailedEnough,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.IsDetailedEnoughSubmission),
        ),
      ),
      MakeRoute('GET', Routes.ReviewADatasetIsErrorFree, ReviewADatasetFlow.IsErrorFreeQuestion),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetIsErrorFree,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.IsErrorFreeSubmission),
        ),
      ),
      MakeRoute('GET', Routes.ReviewADatasetMattersToItsAudience, ReviewADatasetFlow.MattersToItsAudienceQuestion),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetMattersToItsAudience,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.MattersToItsAudienceSubmission),
        ),
      ),
      MakeRoute('GET', Routes.ReviewADatasetIsReadyToBeShared, ReviewADatasetFlow.IsReadyToBeSharedQuestion),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetIsReadyToBeShared,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.IsReadyToBeSharedSubmission),
        ),
      ),
      MakeRoute('GET', Routes.ReviewADatasetIsMissingAnything, ReviewADatasetFlow.IsMissingAnythingQuestion),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetIsMissingAnything,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.IsMissingAnythingSubmission),
        ),
      ),
      MakeRoute('GET', Routes.ReviewADatasetChooseYourPersona, ReviewADatasetFlow.ChooseYourPersonaPage),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetChooseYourPersona,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.ChooseYourPersonaSubmission),
        ),
      ),
      MakeRoute(
        'GET',
        Routes.ReviewADatasetOthersNeedToBeListedOnTheReview,
        ReviewADatasetFlow.OthersNeedToBeListedOnTheReviewPage,
      ),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetOthersNeedToBeListedOnTheReview,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.OthersNeedToBeListedOnTheReviewSubmission),
        ),
      ),
      MakeRoute('GET', Routes.ReviewADatasetAddInvitationToAppear, ReviewADatasetFlow.AddInvitationToAppearPage),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetAddInvitationToAppear,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.AddInvitationToAppearSubmission),
        ),
      ),
      MakeRoute('GET', Routes.ReviewADatasetRemoveInvitationToAppear, ReviewADatasetFlow.RemoveInvitationToAppearPage),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetRemoveInvitationToAppear,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.RemoveInvitationToAppearSubmission),
        ),
      ),
      MakeRoute('GET', Routes.ReviewADatasetCheckInvitationsToAppear, ReviewADatasetFlow.CheckInvitationsToAppearPage),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetCheckInvitationsToAppear,
        ReviewADatasetFlow.CheckInvitationsToAppearSubmission,
      ),
      MakeRoute('GET', Routes.ReviewADatasetUseOfAi, ReviewADatasetFlow.UseOfAiPage),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetUseOfAi,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.UseOfAiSubmission),
        ),
      ),
      MakeRoute(
        'GET',
        Routes.ReviewADatasetDeclareCompetingInterests,
        ReviewADatasetFlow.DeclareCompetingInterestsPage,
      ),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetDeclareCompetingInterests,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.DeclareCompetingInterestsSubmission),
        ),
      ),
      MakeRoute(
        'GET',
        Routes.ReviewADatasetDeclareFollowingCodeOfConduct,
        ReviewADatasetFlow.DeclareFollowingCodeOfConductPage,
      ),
      MakeRoute(
        'POST',
        Routes.ReviewADatasetDeclareFollowingCodeOfConduct,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(ReviewADatasetFlow.DeclareFollowingCodeOfConductSubmission),
        ),
      ),
      MakeRoute('GET', Routes.ReviewADatasetCheckYourReview, ReviewADatasetFlow.CheckYourReviewPage),
      MakeRoute('POST', Routes.ReviewADatasetCheckYourReview, ReviewADatasetFlow.CheckYourReviewSubmission),
      MakeRoute('GET', Routes.ReviewADatasetReviewBeingPublished, ReviewADatasetFlow.ReviewBeingPublishedPage),
      MakeRoute('GET', Routes.ReviewADatasetReviewPublished, ReviewADatasetFlow.ReviewPublishedPage),
    ],
    HttpMiddleware.ensureUserIsLoggedIn,
  ),
  MakeStaticRoute('GET', Routes.ReviewADataset, ReviewADatasetFlow.ReviewADatasetPage),
  MakeStaticRoute(
    'POST',
    Routes.ReviewADataset,
    pipe(
      Effect.Do,
      Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
      Effect.andThen(ReviewADatasetFlow.ReviewADatasetSubmission),
    ),
  ),
  MakeRoute('GET', Routes.ReviewThisDataset, ReviewADatasetFlow.ReviewThisDatasetPage),
]

const AuthorInviteFlowRouter = [
  ...useMiddleware(
    [
      MakeRoute('GET', Routes.AuthorInviteAcceptInvite, AuthorInviteFlow.AcceptInvite),
      MakeRoute('GET', Routes.AuthorInviteChooseYourPersona, AuthorInviteFlow.ChooseYourPersonaPage),
      MakeRoute(
        'POST',
        Routes.AuthorInviteChooseYourPersona,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(AuthorInviteFlow.ChooseYourPersonaSubmission),
        ),
      ),
      MakeRoute('GET', Routes.AuthorInviteEnterEmailAddress, AuthorInviteFlow.EnterEmailAddressPage),
      MakeRoute(
        'POST',
        Routes.AuthorInviteEnterEmailAddress,
        flow(
          Effect.succeed,
          Effect.bind('body', () => HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody'))),
          Effect.andThen(AuthorInviteFlow.EnterEmailAddressSubmission),
        ),
      ),
      MakeRoute('GET', Routes.AuthorInviteNeedToVerifyEmailAddress, AuthorInviteFlow.NeedToVerifyEmailAddressPage),
      MakeRoute('GET', Routes.AuthorInviteConfirmAuthorChoices, AuthorInviteFlow.ConfirmAuthorChoicesPage),
      MakeRoute('POST', Routes.AuthorInviteConfirmAuthorChoices, AuthorInviteFlow.ConfirmAuthorChoicesSubmission),
      MakeRoute('GET', Routes.AuthorInvitePublished, AuthorInviteFlow.PublishedPage),
    ],
    HttpMiddleware.ensureUserIsLoggedIn,
  ),
  MakeRoute('GET', Routes.AuthorInviteStartNow, AuthorInviteFlow.StartNowPage),
  MakeRoute('GET', Routes.AuthorInviteDecline, AuthorInviteFlow.DeclinePage),
  MakeRoute('POST', Routes.AuthorInviteDecline, AuthorInviteFlow.DeclineSubmission),
]

const ReviewPages = [
  MakeRoute('GET', Routes.PreprintReviews, PreprintReviewsPage),
  MakeRoute('GET', Routes.DatasetReviews, DatasetReviewsPage),
  MakeRoute(
    'GET',
    Routes.Review,
    Effect.fnUntraced(
      function* ({ id }) {
        const prereviewType = yield* Prereviews.getPrereviewType(id)

        return yield* Match.valueTags(prereviewType, {
          PreprintReview: ({ id }) => PreprintReviewPage({ id }),
          DatasetReview: ({ id }) => DatasetReviewPage({ datasetReviewId: id }),
        })
      },
      Effect.catchTags({
        PrereviewIsNotFound: () => PageNotFound,
        PrereviewIsUnavailable: () => HavingProblemsPage,
      }),
    ),
  ),
]

const WriteCommentFlowRouter = [
  MakeRoute('GET', Routes.WriteComment, WriteCommentFlow.WriteCommentPage),
  MakeRoute('GET', Routes.WriteCommentStartNow, WriteCommentFlow.StartNow),
  MakeRoute('GET', Routes.WriteCommentEnterComment, WriteCommentFlow.EnterCommentPage),
  MakeRoute(
    'POST',
    Routes.WriteCommentEnterComment,
    flow(
      Effect.succeed,
      Effect.bind(
        'body',
        Effect.fnUntraced(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          const form = yield* request.urlParamsBody

          return Record.fromEntries(form)
        }),
      ),
      Effect.andThen(WriteCommentFlow.EnterCommentSubmission),
    ),
  ),
  MakeRoute('GET', Routes.WriteCommentChoosePersona, WriteCommentFlow.ChoosePersonaPage),
  MakeRoute(
    'POST',
    Routes.WriteCommentChoosePersona,
    flow(
      Effect.succeed,
      Effect.bind(
        'body',
        Effect.fnUntraced(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          const form = yield* request.urlParamsBody

          return Record.fromEntries(form)
        }),
      ),
      Effect.andThen(WriteCommentFlow.ChoosePersonaSubmission),
    ),
  ),
  MakeRoute('GET', Routes.WriteCommentCompetingInterests, WriteCommentFlow.CompetingInterestsPage),
  MakeRoute(
    'POST',
    Routes.WriteCommentCompetingInterests,
    flow(
      Effect.succeed,
      Effect.bind(
        'body',
        Effect.fnUntraced(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          const form = yield* request.urlParamsBody

          return Record.fromEntries(form)
        }),
      ),
      Effect.andThen(WriteCommentFlow.CompetingInterestsSubmission),
    ),
  ),
  MakeRoute('GET', Routes.WriteCommentCodeOfConduct, WriteCommentFlow.CodeOfConductPage),
  MakeRoute(
    'POST',
    Routes.WriteCommentCodeOfConduct,
    flow(
      Effect.succeed,
      Effect.bind(
        'body',
        Effect.fnUntraced(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          const form = yield* request.urlParamsBody

          return Record.fromEntries(form)
        }),
      ),
      Effect.andThen(WriteCommentFlow.CodeOfConductSubmission),
    ),
  ),
  MakeRoute('GET', Routes.WriteCommentEnterEmailAddress, WriteCommentFlow.EnterEmailAddressPage),
  MakeRoute(
    'POST',
    Routes.WriteCommentEnterEmailAddress,
    flow(
      Effect.succeed,
      Effect.bind(
        'body',
        Effect.fnUntraced(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          const form = yield* request.urlParamsBody

          return Record.fromEntries(form)
        }),
      ),
      Effect.andThen(WriteCommentFlow.EnterEmailAddressSubmission),
    ),
  ),
  MakeRoute('GET', Routes.WriteCommentNeedToVerifyEmailAddress, WriteCommentFlow.NeedToVerifyEmailAddressPage),
  MakeRoute('GET', Routes.WriteCommentCheck, WriteCommentFlow.CheckPage),
  MakeRoute('POST', Routes.WriteCommentCheck, WriteCommentFlow.CheckPageSubmission),
  MakeRoute('GET', Routes.WriteCommentPublishing, WriteCommentFlow.PublishingPage),
  MakeRoute('GET', Routes.WriteCommentPublished, WriteCommentFlow.PublishedPage),
]

const MyDetailsRouter = useMiddleware(
  [
    MakeStaticRoute('GET', Routes.ChangeAvatar, MyDetails.AvatarPage),
    MakeStaticRoute(
      'POST',
      Routes.ChangeAvatar,
      pipe(
        HttpServerRequest.HttpServerRequest.use(request => Effect.result(request.multipart)),
        Effect.andThen(MyDetails.AvatarSubmission),
      ),
    ),
    MakeStaticRoute('GET', Routes.RemoveAvatar, MyDetails.RemoveAvatarPage),
    MakeStaticRoute('POST', Routes.RemoveAvatar, MyDetails.RemoveAvatarSubmission),
    MakeStaticRoute('GET', Routes.ChangeLanguages, MyDetails.LanguagesPage),
    MakeStaticRoute(
      'POST',
      Routes.ChangeLanguages,
      pipe(
        HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody')),
        Effect.andThen(MyDetails.LanguagesSubmission),
      ),
    ),
    MakeStaticRoute('GET', Routes.ChangeLocation, MyDetails.LocationPage),
    MakeStaticRoute(
      'POST',
      Routes.ChangeLocation,
      pipe(
        HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody')),
        Effect.andThen(MyDetails.LocationSubmission),
      ),
    ),
    MakeStaticRoute('GET', Routes.ChangeResearchInterests, MyDetails.ResearchInterestsPage),
    MakeStaticRoute(
      'POST',
      Routes.ChangeResearchInterests,
      pipe(
        HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody')),
        Effect.andThen(MyDetails.ResearchInterestsSubmission),
      ),
    ),
    MakeStaticRoute('GET', Routes.ChangeCareerStage, MyDetails.CareerStagePage),
    MakeStaticRoute(
      'POST',
      Routes.ChangeCareerStage,
      pipe(
        HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody')),
        Effect.andThen(MyDetails.CareerStageSubmission),
      ),
    ),
    MakeStaticRoute('GET', Routes.ChangeOpenForRequests, MyDetails.OpenForRequestsPage),
    MakeStaticRoute(
      'POST',
      Routes.ChangeOpenForRequests,
      pipe(
        HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody')),
        Effect.andThen(MyDetails.OpenForRequestsSubmission),
      ),
    ),
    MakeStaticRoute('GET', Routes.ChangeCareerStageVisibility, MyDetails.CareerStageVisibilityPage),
    MakeStaticRoute(
      'POST',
      Routes.ChangeCareerStageVisibility,
      pipe(
        HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody')),
        Effect.andThen(MyDetails.CareerStageVisibilitySubmission),
      ),
    ),
    MakeStaticRoute('GET', Routes.ChangeLanguagesVisibility, MyDetails.LanguagesVisibilityPage),
    MakeStaticRoute(
      'POST',
      Routes.ChangeLanguagesVisibility,
      pipe(
        HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody')),
        Effect.andThen(MyDetails.LanguagesVisibilitySubmission),
      ),
    ),
    MakeStaticRoute('GET', Routes.ChangeLocationVisibility, MyDetails.LocationVisibilityPage),
    MakeStaticRoute(
      'POST',
      Routes.ChangeLocationVisibility,
      pipe(
        HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody')),
        Effect.andThen(MyDetails.LocationVisibilitySubmission),
      ),
    ),
    MakeStaticRoute('GET', Routes.ChangeResearchInterestsVisibility, MyDetails.ResearchInterestsVisibilityPage),
    MakeStaticRoute(
      'POST',
      Routes.ChangeResearchInterestsVisibility,
      pipe(
        HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody')),
        Effect.andThen(MyDetails.ResearchInterestsVisibilitySubmission),
      ),
    ),
    MakeStaticRoute('GET', Routes.ChangeOpenForRequestsVisibility, MyDetails.OpenForRequestsVisibilityPage),
    MakeStaticRoute(
      'POST',
      Routes.ChangeOpenForRequestsVisibility,
      pipe(
        HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody')),
        Effect.andThen(MyDetails.OpenForRequestsVisibilitySubmission),
      ),
    ),
    MakeStaticRoute('GET', Routes.ChangeRequestedReviewNotifications, MyDetails.RequestedReviewNotificationsPage),
    MakeStaticRoute(
      'POST',
      Routes.ChangeRequestedReviewNotifications,
      pipe(
        HttpServerRequest.HttpServerRequest.use(Struct.get('urlParamsBody')),
        Effect.andThen(MyDetails.RequestedReviewNotificationsSubmission),
      ),
    ),
  ],
  HttpMiddleware.ensureUserIsLoggedIn,
)

const AuthRouter = [
  MakeStaticRoute('GET', Routes.LogIn, Effect.succeed(logIn)),
  HttpRouter.route(
    'GET',
    Routes.LogInDemo,
    Effect.andThen(
      LogInDemoUser,
      flow(
        Match.value,
        Match.tag('ForceLogInResponse', Response.handleForceLogInResponse),
        Match.orElse(Response.toHttpServerResponse),
      ),
    ),
  ),
  HttpRouter.route('GET', Routes.LogOut, LogOut),
  MakeQueryRoute(
    'GET',
    Routes.OrcidAuth,
    flow(
      Match.value,
      Match.when({ code: Match.string }, ({ code, state }) => authenticate(code, state)),
      Match.when({ error: Match.string }, AuthenticateError),
      Match.exhaustive,
    ),
  ),
]

const DataRouter = useMiddleware(
  [HttpRouter.route('GET', Routes.ClubsData, ClubsData), MakeQueryRoute('GET', Routes.RequestsData, RequestsData)],
  HttpMiddleware.requireScietyListToken,
)

const BlogRouter = useMiddleware(
  [
    MakeQueryRoute('GET', Routes.Blog, BlogPage),
    MakeRoute(
      'GET',
      Routes.BlogPost,
      flow(
        Effect.succeed,
        Effect.bind('preview', () =>
          Effect.flatMap(FeatureFlags.canPreviewContentFromContentful, condition =>
            condition
              ? pipe(
                  HttpServerRequest.schemaSearchParams(Schema.Struct({ preview: BooleanFromStringSchema })),
                  Effect.map(Struct.get('preview')),
                  Effect.orElseSucceed(() => false),
                )
              : Effect.succeed(false),
          ),
        ),
        Effect.andThen(CmsBlogPostPage),
      ),
    ),
    MakeQueryRoute(
      'GET',
      Routes.Tag,
      flow(
        Effect.succeed,
        Effect.let('tag', () => 'champions-program' as const),
        Effect.andThen(TagPage),
      ),
    ),
    MakeQueryRoute('GET', Routes.Newsletter, NewsletterPage),
    MakeQueryRoute('GET', Routes.Weeknotes, WeeknotesPage),
  ],
  app =>
    Effect.gen(function* () {
      if (yield* FeatureFlags.loadBlogFromContentful) {
        return yield* app
      }

      return yield* Response.toHttpServerResponse(
        Response.RedirectResponse({ location: 'https://content.prereview.org' }),
      )
    }),
)

const MatchmakingRouter = useMiddleware(
  useMiddleware(
    [
      MakeStaticRoute('GET', Routes.Matchmaking, MatchmakingPage),
      MakeStaticRoute(
        'POST',
        Routes.Matchmaking,
        pipe(
          HttpServerRequest.HttpServerRequest,
          Effect.andThen(Struct.get('urlParamsBody')),
          Effect.andThen(MatchmakingSubmission),
        ),
      ),
    ],
    app =>
      Effect.gen(function* () {
        const featureFlags = yield* FeatureFlags.FeatureFlags
        const user = yield* LoggedInUser

        if (featureFlags.canUseMatchmaking(user)) {
          return yield* app
        }

        return yield* Effect.andThen(PageNotFound, Response.toHttpServerResponse)
      }),
  ),
  HttpMiddleware.ensureUserIsLoggedIn,
)

const routes = [
  ...useMiddleware(
    [
      MakeStaticRoute('GET', Routes.HomePage, HomePage),
      MakeCmsPageRoute(Routes.AboutUs, 'about-us'),
      MakeCmsPageRoute(Routes.ChampionsProgram, 'champions-program'),
      MakeStaticRoute('GET', Routes.ChooseLocale, ChooseLocalePage),
      MakeCmsPageRoute(Routes.Clubs, 'clubs'),
      MakeCmsPageRoute(Routes.CodeOfConduct, 'code-of-conduct'),
      MakeCmsPageRoute(Routes.EdiaStatement, 'edia-statement'),
      MakeCmsPageRoute(Routes.Funding, 'funding'),
      MakeCmsPageRoute(Routes.HowToUse, 'how-to-use'),
      MakeCmsPageRoute(Routes.LiveReviews, 'live-reviews'),
      MakeStaticRoute('GET', Routes.Menu, MenuPage),
      MakeStaticRoute('GET', Routes.Partners, PartnersPage),
      MakeCmsPageRoute(Routes.People, 'people'),
      MakeCmsPageRoute(Routes.PrivacyPolicy, 'privacy-policy'),
      MakeCmsPageRoute(Routes.Resources, 'resources'),
      MakeCmsPageRoute(Routes.Trainings, 'trainings'),
      MakeRoute('GET', Routes.ClubProfile, ClubProfilePage),
      MakeQueryRoute('GET', Routes.ReviewRequests, ReviewRequestsPage),
      ...useMiddleware(
        [
          MakeStaticRoute('GET', Routes.MyReviewRequests, MyReviewRequestsPage),
          MakeQueryRoute('GET', Routes.VerifyEmailAddress, VerifyEmailAddress),
        ],
        HttpMiddleware.ensureUserIsLoggedIn,
      ),
      ...MatchmakingRouter,
      ...AuthRouter,
      ...ReviewPages,
      ...MyDetailsRouter,
      ...RequestAReviewFlowRouter,
      ...ReviewAPreprintFlowRouter,
      ...ReviewADatasetFlowRouter,
      ...AuthorInviteFlowRouter,
      ...WriteCommentFlowRouter,
      ...BlogRouter,
    ],
    Effect.map(HttpServerResponse.setHeaders({ 'Cache-Control': 'no-cache, private', Vary: 'Cookie' })),
  ),
  ...DataRouter,
  HttpRouter.route('POST', Routes.Inbox, Inbox),
  HttpRouter.route('GET', '/health', HealthCheck),
  HttpRouter.route('GET', '/robots.txt', RobotsTxt),
  ...LegacyRouter,
]

const isRouteNotFound = (error: unknown) =>
  error instanceof HttpServerError.RouteNotFound ||
  (HttpServerError.isHttpServerError(error) && error.reason._tag === 'RouteNotFound')

export const Router = Effect.map(
  Effect.provideService(HttpRouter.toHttpEffect(HttpRouter.addAll(routes)), HttpRouter.RouterConfig, {
    maxParamLength: 256,
  }),
  flow(
    Effect.catchIf(isRouteNotFound, () => Effect.interruptible(nonEffectRouter)),
    Effect.catchIf(isRouteNotFound, () =>
      Effect.interruptible(Effect.andThen(PageNotFound, Response.toHttpServerResponse)),
    ),
    Effect.catchCause(cause =>
      pipe(
        Effect.logFatal('Failed to create response'),
        Effect.annotateLogs('cause', Cause.pretty(cause)),
        Effect.andThen(HavingProblemsPage),
        Effect.andThen(Response.toHttpServerResponse),
        Effect.interruptible,
      ),
    ),
  ),
)
