import type { Temporal } from '@js-temporal/polyfill'
import { Array, Context, Data, Effect, flow, Layer, pipe, Scope, Tuple } from 'effect'
import type { LanguageCode } from 'iso-639-1'
import type { Html } from '../../html.ts'
import type { Registrant } from '../../types/Doi.ts'
import type { FieldId } from '../../types/field.ts'
import type { OrcidId } from '../../types/index.ts'
import type { SubfieldId } from '../../types/subfield.ts'
import { getTopicField, getTopicSubfield } from '../../types/Topic.ts'
import type { PreprintId } from '../Preprints/index.ts'
import * as Preprints from '../Preprints/index.ts'
import * as Commands from './Commands/index.ts'
import { DoesADatasetHaveAReviewRequest } from './DoesADatasetHaveAReviewRequest/index.ts'
import { ReviewRequestsAreUnavailable } from './Errors.ts'
import { GetReviewRequestToAcknowledge } from './GetReviewRequestToAcknowledge/index.ts'
import { GetReviewRequestToCategorize } from './GetReviewRequestToCategorize/index.ts'
import { GetReviewRequestToShareOnTheCommunitySlack } from './GetReviewRequestToShareOnTheCommunitySlack/index.ts'
import * as Queries from './Queries/index.ts'

export interface ReviewRequest {
  readonly published: Temporal.PlainDate
  readonly fields: ReadonlyArray<FieldId>
  readonly subfields: ReadonlyArray<SubfieldId>
  readonly preprint: {
    readonly id: PreprintId
    readonly language: LanguageCode
    readonly title: Html
  }
}

export interface PageOfReviewRequests {
  readonly currentPage: number
  readonly totalPages: number
  readonly field?: FieldId
  readonly language?: LanguageCode
  readonly reviewRequests: Array.NonEmptyReadonlyArray<ReviewRequest>
}

export interface ReviewRequestForPrereviewer {
  readonly published: Temporal.PlainDate
  readonly subfields: ReadonlyArray<SubfieldId>
  readonly preprint: {
    readonly id: PreprintId
    readonly language: LanguageCode
    readonly title: Html
  }
}

export class ReviewRequestsNotFound extends Data.TaggedError('ReviewRequestsNotFound')<{ cause?: unknown }> {}

export class ReviewRequests extends Context.Service<
  ReviewRequests,
  {
    doesADatasetHaveAReviewRequest: DoesADatasetHaveAReviewRequest
    getFiveMostRecent: Effect.Effect<ReadonlyArray<ReviewRequest>>
    getReviewRequestToAcknowledge: GetReviewRequestToAcknowledge
    getReviewRequestToCategorize: GetReviewRequestToCategorize
    getReviewRequestToShareOnTheCommunitySlack: GetReviewRequestToShareOnTheCommunitySlack
    listForPrereviewer: (
      requesterId: OrcidId.OrcidId,
    ) => Effect.Effect<ReadonlyArray<ReviewRequestForPrereviewer>, ReviewRequestsAreUnavailable>
    search: (query: {
      field?: FieldId
      language?: LanguageCode
      page: number
      doiRegistrants?: Array.NonEmptyReadonlyArray<Registrant<Preprints.IndeterminatePreprintIdWithDoi['value']>>
    }) => Effect.Effect<PageOfReviewRequests, ReviewRequestsNotFound | ReviewRequestsAreUnavailable>
  }
>()('ReviewRequests') {
  static readonly doesADatasetHaveAReviewRequest = (
    ...args: Parameters<(typeof ReviewRequests.Service)['doesADatasetHaveAReviewRequest']>
  ) => ReviewRequests.use(service => service.doesADatasetHaveAReviewRequest(...args))

  static readonly getReviewRequestToAcknowledge = (
    ...args: Parameters<(typeof ReviewRequests.Service)['getReviewRequestToAcknowledge']>
  ) => ReviewRequests.use(service => service.getReviewRequestToAcknowledge(...args))

  static readonly getReviewRequestToCategorize = (
    ...args: Parameters<(typeof ReviewRequests.Service)['getReviewRequestToCategorize']>
  ) => ReviewRequests.use(service => service.getReviewRequestToCategorize(...args))

  static readonly getReviewRequestToShareOnTheCommunitySlack = (
    ...args: Parameters<(typeof ReviewRequests.Service)['getReviewRequestToShareOnTheCommunitySlack']>
  ) => ReviewRequests.use(service => service.getReviewRequestToShareOnTheCommunitySlack(...args))
}

export const getFiveMostRecent = ReviewRequests.use(service => service.getFiveMostRecent)

export const search = (...args: Parameters<(typeof ReviewRequests.Service)['search']>) =>
  ReviewRequests.use(service => service.search(...args))

export const listForPrereviewer = (...args: Parameters<(typeof ReviewRequests.Service)['listForPrereviewer']>) =>
  ReviewRequests.use(service => service.listForPrereviewer(...args))

export const layer = pipe(
  Layer.effect(
    ReviewRequests,
    Effect.gen(function* () {
      const context = yield* Effect.map(
        Effect.context<Preprints.Preprints | Queries.ReviewRequestQueries>(),
        Context.omit(Scope.Scope),
      )

      return {
        doesADatasetHaveAReviewRequest: yield* DoesADatasetHaveAReviewRequest,
        getReviewRequestToAcknowledge: yield* GetReviewRequestToAcknowledge,
        getReviewRequestToCategorize: yield* GetReviewRequestToCategorize,
        getReviewRequestToShareOnTheCommunitySlack: yield* GetReviewRequestToShareOnTheCommunitySlack,
        getFiveMostRecent: pipe(
          Queries.getFiveMostRecentReviewRequests(),
          Effect.andThen(
            Effect.partition(
              Effect.fnUntraced(function* (reviewRequest) {
                return {
                  ...reviewRequest,
                  published: reviewRequest.published.toZonedDateTimeISO('UTC').toPlainDate(),
                  preprint: yield* Preprints.getPreprintTitle(reviewRequest.preprintId),
                  fields: Array.dedupe(Array.map(reviewRequest.topics, getTopicField)),
                  subfields: Array.dedupe(Array.map(reviewRequest.topics, getTopicSubfield)),
                }
              }),
              { concurrency: 'unbounded' },
            ),
          ),
          Effect.map(Tuple.get(0)),
          Effect.orElseSucceed(Array.empty),
          Effect.provide(context),
          Effect.withSpan('ReviewRequests.getFiveMostRecent'),
        ),
        listForPrereviewer: flow(
          requesterId => Queries.listAllPublishedReviewRequestsByAPrereviewer({ requesterId }),
          Effect.andThen(
            Effect.forEach(
              Effect.fnUntraced(function* (reviewRequest) {
                return {
                  ...reviewRequest,
                  published: reviewRequest.published.toZonedDateTimeISO('UTC').toPlainDate(),
                  preprint: yield* Preprints.getPreprintTitle(reviewRequest.preprintId),
                  subfields: reviewRequest.subfields,
                }
              }),
              { concurrency: 'unbounded' },
            ),
          ),
          Effect.catchTags({
            PreprintIsNotFound: error => new ReviewRequestsAreUnavailable({ cause: error }),
            PreprintIsUnavailable: error => new ReviewRequestsAreUnavailable({ cause: error }),
            UnableToQuery: error => new ReviewRequestsAreUnavailable({ cause: error }),
          }),
          Effect.provide(context),
          Effect.withSpan('ReviewRequests.listForPrereviewer'),
        ),
        search: flow(
          Queries.searchForPublishedReviewRequests,
          Effect.andThen(pageOfReviewRequests =>
            pipe(
              pageOfReviewRequests.reviewRequests,
              Effect.partition(
                Effect.fnUntraced(function* (reviewRequest) {
                  return {
                    ...reviewRequest,
                    published: reviewRequest.published.toZonedDateTimeISO('UTC').toPlainDate(),
                    preprint: yield* Preprints.getPreprintTitle(reviewRequest.preprintId),
                    fields: Array.dedupe(Array.map(reviewRequest.topics, getTopicField)),
                    subfields: Array.dedupe(Array.map(reviewRequest.topics, getTopicSubfield)),
                  }
                }),
                { concurrency: 'unbounded' },
              ),
              Effect.map(Tuple.get(0)),
              Effect.andThen(
                Array.match({
                  onNonEmpty: reviewRequests => Effect.succeed({ ...pageOfReviewRequests, reviewRequests }),
                  onEmpty: () => new ReviewRequestsAreUnavailable({ cause: 'no results remain after hiding failures' }),
                }),
              ),
            ),
          ),
          Effect.catchTags({
            NoReviewRequestsFound: error => new ReviewRequestsNotFound({ cause: error }),
            UnableToQuery: error => new ReviewRequestsAreUnavailable({ cause: error }),
          }),
          Effect.provide(context),
          Effect.withSpan('ReviewRequests.search'),
        ),
      }
    }),
  ),
  Layer.provideMerge(Layer.mergeAll(Commands.commandsLayer, Queries.queriesLayer)),
)
