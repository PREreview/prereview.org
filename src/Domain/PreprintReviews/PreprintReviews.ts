import { Array, Context, Effect, flow, Layer, pipe, Struct, type Result } from 'effect'
import type { Uuid } from '../../types/index.ts'
import { Clubs } from '../Clubs/index.ts'
import { Commands, Queries } from '../Events/index.ts'
import type { IndeterminatePreprintId } from '../Preprints/index.ts'
import * as Prereviewers from '../Prereviewers/index.ts'
import { AddInvitationToAppearOnAPreprintReview } from './AddInvitationToAppearOnAPreprintReview/index.ts'
import { AddPublishedReviewToAClub } from './AddPublishedReviewToAClub.ts'
import { AddReviewToAClub } from './AddReviewToAClub.ts'
import { CategorizePreprintReview } from './CategorizePreprintReview/index.ts'
import * as CheckIfUserCanAddToAClub from './CheckIfUserCanAddToAClub.ts'
import { DeclareUseOfAi } from './DeclareUseOfAi.ts'
import type * as Errors from './Errors.ts'
import * as FormStore from './FormStore.ts'
import { fromPublishedPreprintReview, toPreprintPrereview } from './FromPublishedPreprintReview.ts'
import {
  GetAllPublishedPreprintReviewsForReviewsData,
  type PublishedPreprintReviewForReviewsData,
} from './GetAllPublishedPreprintReviewsForReviewsData/index.ts'
import {
  GetAllPublishedPreprintReviewsForSciety,
  type PublishedPreprintReviewForSciety,
} from './GetAllPublishedPreprintReviewsForSciety/index.ts'
import { GetDataForZenodoRecord } from './GetDataForZenodoRecord/index.ts'
import { GetListOfInvitationsToAppearOnAPreprintReview } from './GetListOfInvitationsToAppearOnAPreprintReview/index.ts'
import * as GetNextExpectedCommand from './GetNextExpectedCommand.ts'
import { GetPreprintReviewIdForADoi } from './GetPreprintReviewIdForADoi/index.ts'
import { GetPreprintReviewToCategorize } from './GetPreprintReviewToCategorize/index.ts'
import { GetPublicationStatusOfAPreprintReview } from './GetPublicationStatusOfAPreprintReview/index.ts'
import {
  GetPublishedPreprintReview,
  PrereviewIsNotFound,
  type PrereviewIsUnavailable,
  type PrereviewWasRemoved,
} from './GetPublishedPreprintReview/index.ts'
import { GetPublishedPreprintReviewsForAPreprint } from './GetPublishedPreprintReviewsForAPreprint/index.ts'
import { GetRapidPrereviewsForAPreprint, type RapidPrereviewForAPreprint } from './GetRapidPrereviewsForAPreprint.ts'
import * as GetUseOfAiDetails from './GetUseOfAiDetails.ts'
import { GetZenodoRecordIdForAPreprintReview } from './GetZenodoRecordIdForAPreprintReview/index.ts'
import { HasAPrereviewerBeenNotifiedOfAReview } from './HasAPrereviewerBeenNotifiedOfAReview.ts'
import { ImportPreprintReview } from './ImportPreprintReview.ts'
import { ImportPreprintReviewWithdrawal } from './ImportPreprintReviewWithdrawal.ts'
import { ImportUnpublishedPreprintReview } from './ImportUnpublishedPreprintReview/index.ts'
import { MarkDoiAsActivated } from './MarkDoiAsActivated/index.ts'
import { MarkDoiAsAssigned } from './MarkDoiAsAssigned/index.ts'
import { MarkPreprintReviewAsPublished } from './MarkPreprintReviewAsPublished/index.ts'
import { MarkRecordAsPublishedOnZenodo } from './MarkRecordAsPublishedOnZenodo/index.ts'
import { MarkRecordCreatedOnZenodo } from './MarkRecordCreatedOnZenodo/index.ts'
import { MarkReviewAsNotInAClub } from './MarkReviewAsNotInAClub.ts'
import type { PreprintPrereview, Prereview } from './Prereview.ts'
import { RecordEmailSentToNotifyPrereviewerOfAPrereview } from './RecordEmailSentToNotifyPrereviewerOfAPrereview.ts'
import { RequestPublicationOfPreprintReview } from './RequestPublicationOfPreprintReview/index.ts'
import { WithdrawPreprintReview } from './WithdrawPreprintReview.ts'

export interface RapidPrereview {
  readonly author: Prereviewers.Persona
  readonly questions: Omit<
    RapidPrereviewForAPreprint['questions'],
    'dataLink' | 'technicalComments' | 'editorialComments'
  >
}

export class PreprintReviews extends Context.Service<
  PreprintReviews,
  {
    getAllPublishedPreprintReviewsForReviewsData: Effect.Effect<
      ReadonlyArray<PublishedPreprintReviewForReviewsData>,
      Errors.PrereviewsAreUnavailable
    >
    getAllPublishedPreprintReviewsForSciety: Effect.Effect<
      ReadonlyArray<PublishedPreprintReviewForSciety>,
      Errors.PrereviewsAreUnavailable
    >
    getForPreprint: (
      id: IndeterminatePreprintId,
    ) => Effect.Effect<ReadonlyArray<PreprintPrereview>, Errors.PrereviewsAreUnavailable>
    getPreprintReview: (
      id: Uuid.Uuid | number,
    ) => Effect.Effect<Prereview, PrereviewIsNotFound | PrereviewIsUnavailable | PrereviewWasRemoved>
    getPreprintReviewIdForADoi: GetPreprintReviewIdForADoi
    getPublishedPreprintReview: GetPublishedPreprintReview
    getPublicationStatusOfAPreprintReview: GetPublicationStatusOfAPreprintReview
    getRapidPrereviewsForAPreprint: (
      preprintId: IndeterminatePreprintId,
    ) => Effect.Effect<ReadonlyArray<RapidPrereview>, Queries.UnableToQuery>
    getZenodoRecordIdForAPreprintReview: GetZenodoRecordIdForAPreprintReview
    getPreprintReviewToCategorize: GetPreprintReviewToCategorize
    categorizePreprintReview: CategorizePreprintReview
    getDataForZenodoRecord: GetDataForZenodoRecord
    getListOfInvitationsToAppearOnAPreprintReview: GetListOfInvitationsToAppearOnAPreprintReview
    markRecordCreatedOnZenodo: MarkRecordCreatedOnZenodo
    importUnpublishedPreprintReview: ImportUnpublishedPreprintReview
    addInvitationToAppearOnAPreprintReview: AddInvitationToAppearOnAPreprintReview
    requestPublicationOfPreprintReview: RequestPublicationOfPreprintReview
    markDoiAsAssigned: MarkDoiAsAssigned
    markPreprintReviewAsPublished: MarkPreprintReviewAsPublished
    markRecordAsPublishedOnZenodo: MarkRecordAsPublishedOnZenodo
    markDoiAsActivated: MarkDoiAsActivated
    recordEmailSentToNotifyPrereviewerOfAPrereview: Commands.FromStatelessCommand<
      typeof RecordEmailSentToNotifyPrereviewerOfAPrereview
    >
    hasAPrereviewerBeenNotifiedOfAReview: Queries.FromOnDemandQuery<typeof HasAPrereviewerBeenNotifiedOfAReview>
    checkIfUserCanAddToAClub: (
      input: CheckIfUserCanAddToAClub.Input,
    ) => Effect.Effect<
      Result.Result.Success<CheckIfUserCanAddToAClub.Result>,
      Result.Result.Failure<CheckIfUserCanAddToAClub.Result> | Queries.UnableToQuery
    >
    getNextExpectedCommand: (
      input: GetNextExpectedCommand.Input,
    ) => Effect.Effect<
      Result.Result.Success<GetNextExpectedCommand.Result>,
      Result.Result.Failure<GetNextExpectedCommand.Result> | Queries.UnableToQuery
    >
    getUseOfAiDetails: (
      input: GetUseOfAiDetails.Input,
    ) => Effect.Effect<
      Result.Result.Success<GetUseOfAiDetails.Result>,
      Result.Result.Failure<GetUseOfAiDetails.Result> | Queries.UnableToQuery
    >
    addReviewToAClub: ReturnType<typeof AddReviewToAClub>
    addPublishedReviewToAClub: Commands.FromCommand<ReturnType<typeof AddPublishedReviewToAClub>>
    markReviewAsNotInAClub: ReturnType<typeof MarkReviewAsNotInAClub>
    declareUseOfAi: ReturnType<typeof DeclareUseOfAi>
    importPreprintReview: Commands.FromCommand<typeof ImportPreprintReview>
    importPreprintReviewWithdrawal: Commands.FromCommand<typeof ImportPreprintReviewWithdrawal>
    withdrawPreprintReview: Commands.FromCommand<typeof WithdrawPreprintReview>
  }
>()('PreprintReviews') {
  static readonly getAllPublishedPreprintReviewsForReviewsData = Effect.suspend(() =>
    PreprintReviews.use(service => service.getAllPublishedPreprintReviewsForReviewsData),
  )

  static readonly getAllPublishedPreprintReviewsForSciety = Effect.suspend(() =>
    PreprintReviews.use(service => service.getAllPublishedPreprintReviewsForSciety),
  )

  static readonly getPublishedPreprintReview = (
    ...args: Parameters<(typeof PreprintReviews.Service)['getPublishedPreprintReview']>
  ) => PreprintReviews.use(service => service.getPublishedPreprintReview(...args))

  static readonly getPreprintReviewToCategorize = (
    ...args: Parameters<(typeof PreprintReviews.Service)['getPreprintReviewToCategorize']>
  ) => PreprintReviews.use(service => service.getPreprintReviewToCategorize(...args))

  static readonly categorizePreprintReview = (
    ...args: Parameters<(typeof PreprintReviews.Service)['categorizePreprintReview']>
  ) => PreprintReviews.use(service => service.categorizePreprintReview(...args))

  static readonly getPublicationStatusOfAPreprintReview = (
    ...args: Parameters<(typeof PreprintReviews.Service)['getPublicationStatusOfAPreprintReview']>
  ) => PreprintReviews.use(service => service.getPublicationStatusOfAPreprintReview(...args))

  static readonly getDataForZenodoRecord = (
    ...args: Parameters<(typeof PreprintReviews.Service)['getDataForZenodoRecord']>
  ) => PreprintReviews.use(service => service.getDataForZenodoRecord(...args))

  static readonly getListOfInvitationsToAppearOnAPreprintReview = (
    ...args: Parameters<(typeof PreprintReviews.Service)['getListOfInvitationsToAppearOnAPreprintReview']>
  ) => PreprintReviews.use(service => service.getListOfInvitationsToAppearOnAPreprintReview(...args))

  static readonly markRecordCreatedOnZenodo = (
    ...args: Parameters<(typeof PreprintReviews.Service)['markRecordCreatedOnZenodo']>
  ) => PreprintReviews.use(service => service.markRecordCreatedOnZenodo(...args))

  static readonly importUnpublishedPreprintReview = (
    ...args: Parameters<(typeof PreprintReviews.Service)['importUnpublishedPreprintReview']>
  ) => PreprintReviews.use(service => service.importUnpublishedPreprintReview(...args))

  static readonly addInvitationToAppearOnAPreprintReview = (
    ...args: Parameters<(typeof PreprintReviews.Service)['addInvitationToAppearOnAPreprintReview']>
  ) => PreprintReviews.use(service => service.addInvitationToAppearOnAPreprintReview(...args))

  static readonly requestPublicationOfPreprintReview = (
    ...args: Parameters<(typeof PreprintReviews.Service)['requestPublicationOfPreprintReview']>
  ) => PreprintReviews.use(service => service.requestPublicationOfPreprintReview(...args))

  static readonly markDoiAsAssigned = (...args: Parameters<(typeof PreprintReviews.Service)['markDoiAsAssigned']>) =>
    PreprintReviews.use(service => service.markDoiAsAssigned(...args))

  static readonly markPreprintReviewAsPublished = (
    ...args: Parameters<(typeof PreprintReviews.Service)['markPreprintReviewAsPublished']>
  ) => PreprintReviews.use(service => service.markPreprintReviewAsPublished(...args))

  static readonly markRecordAsPublishedOnZenodo = (
    ...args: Parameters<(typeof PreprintReviews.Service)['markRecordAsPublishedOnZenodo']>
  ) => PreprintReviews.use(service => service.markRecordAsPublishedOnZenodo(...args))

  static readonly markDoiAsActivated = (...args: Parameters<(typeof PreprintReviews.Service)['markDoiAsActivated']>) =>
    PreprintReviews.use(service => service.markDoiAsActivated(...args))

  static readonly getZenodoRecordIdForAPreprintReview = (
    ...args: Parameters<(typeof PreprintReviews.Service)['getZenodoRecordIdForAPreprintReview']>
  ) => PreprintReviews.use(service => service.getZenodoRecordIdForAPreprintReview(...args))

  static readonly importPreprintReviewWithdrawal = (
    ...args: Parameters<(typeof PreprintReviews.Service)['importPreprintReviewWithdrawal']>
  ) => PreprintReviews.use(service => service.importPreprintReviewWithdrawal(...args))

  static readonly withdrawPreprintReview = (
    ...args: Parameters<(typeof PreprintReviews.Service)['withdrawPreprintReview']>
  ) => PreprintReviews.use(service => service.withdrawPreprintReview(...args))
}

export const getForPreprint = (...args: Parameters<(typeof PreprintReviews.Service)['getForPreprint']>) =>
  PreprintReviews.use(service => service.getForPreprint(...args))

export const getPreprintReview = (...args: Parameters<(typeof PreprintReviews.Service)['getPreprintReview']>) =>
  PreprintReviews.use(service => service.getPreprintReview(...args))

export const getRapidPrereviewsForAPreprint = (
  ...args: Parameters<(typeof PreprintReviews.Service)['getRapidPrereviewsForAPreprint']>
) => PreprintReviews.use(service => service.getRapidPrereviewsForAPreprint(...args))

export const recordEmailSentToNotifyPrereviewerOfAPrereview = (
  ...args: Parameters<(typeof PreprintReviews.Service)['recordEmailSentToNotifyPrereviewerOfAPrereview']>
) => PreprintReviews.use(service => service.recordEmailSentToNotifyPrereviewerOfAPrereview(...args))

export const hasAPrereviewerBeenNotifiedOfAReview = (
  ...args: Parameters<(typeof PreprintReviews.Service)['hasAPrereviewerBeenNotifiedOfAReview']>
) => PreprintReviews.use(service => service.hasAPrereviewerBeenNotifiedOfAReview(...args))

export const checkIfUserCanAddToAClub = (
  ...args: Parameters<(typeof PreprintReviews.Service)['checkIfUserCanAddToAClub']>
) => PreprintReviews.use(service => service.checkIfUserCanAddToAClub(...args))

export const getNextExpectedCommand = (
  ...args: Parameters<(typeof PreprintReviews.Service)['getNextExpectedCommand']>
) => PreprintReviews.use(service => service.getNextExpectedCommand(...args))

export const getUseOfAiDetails = (...args: Parameters<(typeof PreprintReviews.Service)['getUseOfAiDetails']>) =>
  PreprintReviews.use(service => service.getUseOfAiDetails(...args))

export const layer = Layer.effect(
  PreprintReviews,
  Effect.gen(function* () {
    const clubs = yield* Clubs
    const personas = yield* Prereviewers.Prereviewers

    const formStore = yield* FormStore.Store

    const getRapidPrereviewsForAPreprint = yield* Queries.makeOnDemandQuery(GetRapidPrereviewsForAPreprint)

    const clubIds = yield* Effect.map(clubs.listClubs, Array.map(Struct.get('id')))

    const getPublishedPreprintReview = yield* GetPublishedPreprintReview

    const getPreprintReview = flow(
      getPublishedPreprintReview,
      Effect.flatMap(review => Effect.fromOption(fromPublishedPreprintReview(review), () => new PrereviewIsNotFound())),
    )

    const getForPreprint = flow(
      yield* GetPublishedPreprintReviewsForAPreprint(getPublishedPreprintReview),
      Effect.map(Array.map(toPreprintPrereview)),
    )

    const getAllPublishedPreprintReviewsForReviewsData = yield* GetAllPublishedPreprintReviewsForReviewsData

    const getAllPublishedPreprintReviewsForSciety = yield* GetAllPublishedPreprintReviewsForSciety

    return {
      getAllPublishedPreprintReviewsForReviewsData,
      getAllPublishedPreprintReviewsForSciety,
      getForPreprint,
      getPreprintReview,
      getPreprintReviewIdForADoi: yield* GetPreprintReviewIdForADoi,
      getPublishedPreprintReview,
      getRapidPrereviewsForAPreprint: id =>
        pipe(
          getRapidPrereviewsForAPreprint(id),
          Effect.map(
            Array.map(
              Effect.fnUntraced(
                function* (rapidPrereview) {
                  const persona = yield* Prereviewers.getPersona(rapidPrereview.author)

                  return { ...rapidPrereview, author: persona } satisfies RapidPrereview
                },
                Effect.provideService(Prereviewers.Prereviewers, personas),
              ),
            ),
          ),
          Effect.andThen(effects => Effect.all(effects, { concurrency: 'unbounded' })),
          Effect.catchTag('UnableToGetPersona', error => new Queries.UnableToQuery({ cause: error })),
          Effect.withSpan('PreprintReviews.getRapidPrereviewsForAPreprint', { attributes: { id } }),
        ),
      getZenodoRecordIdForAPreprintReview: yield* GetZenodoRecordIdForAPreprintReview,
      getPreprintReviewToCategorize: yield* GetPreprintReviewToCategorize,
      categorizePreprintReview: yield* CategorizePreprintReview,
      getDataForZenodoRecord: yield* GetDataForZenodoRecord,
      getPublicationStatusOfAPreprintReview: yield* GetPublicationStatusOfAPreprintReview,
      getListOfInvitationsToAppearOnAPreprintReview: yield* GetListOfInvitationsToAppearOnAPreprintReview,
      markRecordCreatedOnZenodo: yield* MarkRecordCreatedOnZenodo,
      importUnpublishedPreprintReview: yield* ImportUnpublishedPreprintReview,
      addInvitationToAppearOnAPreprintReview: yield* AddInvitationToAppearOnAPreprintReview,
      requestPublicationOfPreprintReview: yield* RequestPublicationOfPreprintReview,
      markDoiAsAssigned: yield* MarkDoiAsAssigned,
      markPreprintReviewAsPublished: yield* MarkPreprintReviewAsPublished,
      markRecordAsPublishedOnZenodo: yield* MarkRecordAsPublishedOnZenodo,
      markDoiAsActivated: yield* MarkDoiAsActivated,
      recordEmailSentToNotifyPrereviewerOfAPrereview: yield* Commands.makeStatelessCommand(
        RecordEmailSentToNotifyPrereviewerOfAPrereview,
      ),
      hasAPrereviewerBeenNotifiedOfAReview: yield* Queries.makeOnDemandQuery(HasAPrereviewerBeenNotifiedOfAReview),
      checkIfUserCanAddToAClub: CheckIfUserCanAddToAClub.CheckIfUserCanAddToAClub(formStore),
      getNextExpectedCommand: GetNextExpectedCommand.GetNextExpectedCommand(formStore),
      getUseOfAiDetails: GetUseOfAiDetails.GetUseOfAiDetails(formStore),
      addReviewToAClub: AddReviewToAClub(formStore, clubIds),
      addPublishedReviewToAClub: yield* Commands.makeCommand(AddPublishedReviewToAClub(clubIds)),
      markReviewAsNotInAClub: MarkReviewAsNotInAClub(formStore),
      declareUseOfAi: DeclareUseOfAi(formStore),
      importPreprintReview: yield* Commands.makeCommand(ImportPreprintReview),
      importPreprintReviewWithdrawal: yield* Commands.makeCommand(ImportPreprintReviewWithdrawal),
      withdrawPreprintReview: yield* Commands.makeCommand(WithdrawPreprintReview),
    }
  }),
)
