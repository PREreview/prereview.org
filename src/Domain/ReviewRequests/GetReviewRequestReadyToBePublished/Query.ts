import { Array, Match, Option, Result, Schema, type Types } from 'effect'
import { OrcidId, Uuid } from '../../../types/index.ts'
import type * as Datasets from '../../Datasets/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import type * as Preprints from '../../Preprints/index.ts'
import * as Errors from '../Errors.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({ reviewRequestId: Uuid.UuidSchema, requesterId: OrcidId.OrcidIdSchema })

export interface ReviewRequestReadyToBePublished {
  readonly subject: Preprints.IndeterminatePreprintId | Datasets.DatasetId
  readonly persona: 'public' | 'pseudonym'
}

export type Result = Result.Result<
  ReviewRequestReadyToBePublished,
  Errors.UnknownReviewRequest | Errors.ReviewRequestHasBeenPublished | Errors.ReviewRequestNotReadyToBePublished
>

const createFilter = (input: Input) =>
  Events.EventFilter([
    {
      types: [
        'ReviewRequestForAPreprintWasStarted',
        'ReviewRequestForADatasetWasStarted',
        'PersonaForAReviewRequestWasChosen',
        'ReviewRequestWasPublished',
        'ReviewRequestWasWithdrawn',
      ],
      predicates: { reviewRequestId: input.reviewRequestId },
    },
    {
      types: [
        'ContactAddressImported',
        'ContactAddressRecorded',
        'ContactAddressVerified',
        'AuthorInviteEmailAddressChosenAsContactAddress',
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

    const subject = Match.valueTags(started, {
      ReviewRequestForAPreprintWasStarted: ({ preprintId }) => preprintId,
      ReviewRequestForADatasetWasStarted: ({ datasetId }) => datasetId,
    })

    if (Array.some(filteredEvents, hasTag('ReviewRequestWasPublished'))) {
      return yield* Result.fail(new Errors.ReviewRequestHasBeenPublished({ subject }))
    }

    const persona = Option.map(
      Array.findLast(filteredEvents, hasTag('PersonaForAReviewRequestWasChosen')),
      chosen => chosen.persona,
    )

    const missingAfterPersona = Array.getSomes([
      hasAVerifiedContactAddress(filteredEvents) ? Option.none() : Option.some('ContactAddressVerified' as const),
      hasMadeADecisionOnNotifications(filteredEvents)
        ? Option.none()
        : Option.some('DecisionOnReviewNotifications' as const),
    ])

    return yield* Option.match(persona, {
      onNone: () =>
        Result.fail(
          new Errors.ReviewRequestNotReadyToBePublished({
            missing: ['PersonaForAReviewRequestWasChosen', ...missingAfterPersona],
          }),
        ),
      onSome: persona =>
        Array.match(missingAfterPersona, {
          onEmpty: () => Result.succeed({ subject, persona }),
          onNonEmpty: missing => Result.fail(new Errors.ReviewRequestNotReadyToBePublished({ missing })),
        }),
    })
  })

const hasMadeADecisionOnNotifications = (events: ReadonlyArray<Events.Event>): boolean =>
  Array.some(
    events,
    hasTag(
      'PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests',
      'PrereviewerOptedOutOfNotificationsForReviewsPublishedInResponseToTheirRequests',
    ),
  )

const hasAVerifiedContactAddress = (events: ReadonlyArray<Events.Event>): boolean => {
  const contactAddressEvents = Array.filter(
    events,
    hasTag(
      'ContactAddressImported',
      'ContactAddressRecorded',
      'ContactAddressVerified',
      'AuthorInviteEmailAddressChosenAsContactAddress',
    ),
  )

  return Option.match(Array.last(contactAddressEvents), {
    onNone: () => false,
    onSome: Match.valueTags({
      ContactAddressImported: event => event.verificationStatus === 'verified' && Option.isSome(event.emailAddress),
      ContactAddressRecorded: () => false,
      ContactAddressVerified: verified =>
        Array.some(
          contactAddressEvents,
          event =>
            (event._tag === 'ContactAddressRecorded' || event._tag === 'ContactAddressImported') &&
            event.contactAddressId === verified.contactAddressId &&
            Option.isSome(event.emailAddress),
        ),
      AuthorInviteEmailAddressChosenAsContactAddress: event => Option.isSome(event.emailAddress),
    }),
  })
}

export const Query = Queries.OnDemandQuery({
  name: 'ReviewRequests.getReviewRequestReadyToBePublished.Query',
  inputSchema: Input,
  createFilter,
  query,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
