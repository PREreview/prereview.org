import { Array, Match, Result, Schema, type Types } from 'effect'
import { OrcidId, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import * as Errors from '../Errors.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({ reviewRequestId: Uuid.UuidSchema, requesterId: OrcidId.OrcidIdSchema })

export interface DecisionOnReviewNotifications {
  readonly subjectType: 'preprint' | 'dataset'
  readonly needsADecision: boolean
}

export type Result = Result.Result<
  DecisionOnReviewNotifications,
  Errors.UnknownReviewRequest | Errors.ReviewRequestHasBeenPublished
>

const createFilter = (input: Input) =>
  Events.EventFilter([
    {
      types: [
        'ReviewRequestForAPreprintWasStarted',
        'ReviewRequestForADatasetWasStarted',
        'ReviewRequestWasPublished',
        'ReviewRequestWasWithdrawn',
      ],
      predicates: { reviewRequestId: input.reviewRequestId },
    },
    {
      types: [
        'PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests',
        'PrereviewerOptedOutOfNotificationsForReviewsPublishedInResponseToTheirRequests',
      ],
      predicates: { orcidId: input.requesterId },
    },
  ])

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result =>
  Result.gen(function* () {
    const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

    const started = yield* Result.fromOption(
      Array.findLast(
        filteredEvents,
        hasTag('ReviewRequestForAPreprintWasStarted', 'ReviewRequestForADatasetWasStarted'),
      ),
      () => new Errors.UnknownReviewRequest({}),
    )

    if (
      !OrcidId.OrcidIdEquivalence(started.requesterId, input.requesterId) ||
      Array.some(filteredEvents, hasTag('ReviewRequestWasWithdrawn'))
    ) {
      return yield* Result.fail(new Errors.UnknownReviewRequest({}))
    }

    if (Array.some(filteredEvents, hasTag('ReviewRequestWasPublished'))) {
      return yield* Result.fail(new Errors.ReviewRequestHasBeenPublished({}))
    }

    return {
      subjectType: Match.valueTags(started, {
        ReviewRequestForAPreprintWasStarted: () => 'preprint' as const,
        ReviewRequestForADatasetWasStarted: () => 'dataset' as const,
      }),
      needsADecision: !Array.some(
        filteredEvents,
        hasTag(
          'PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests',
          'PrereviewerOptedOutOfNotificationsForReviewsPublishedInResponseToTheirRequests',
        ),
      ),
    }
  })

export const Query = Queries.OnDemandQuery({
  name: 'ReviewRequests.doesAReviewRequestNeedADecisionOnReviewNotifications.Query',
  inputSchema: Input,
  createFilter,
  query,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
