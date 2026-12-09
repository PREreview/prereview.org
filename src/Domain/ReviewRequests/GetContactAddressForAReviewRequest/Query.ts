import { Array, Data, Match, Option, Result, Schema, type Types } from 'effect'
import { type EmailAddress, OrcidId, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import * as Errors from '../Errors.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({ reviewRequestId: Uuid.UuidSchema, requesterId: OrcidId.OrcidIdSchema })

export type ContactAddress = VerifiedContactAddress | UnverifiedContactAddress | NoContactAddress

export class VerifiedContactAddress extends Data.TaggedClass('VerifiedContactAddress')<{
  value: EmailAddress.EmailAddress
}> {}

export class UnverifiedContactAddress extends Data.TaggedClass('UnverifiedContactAddress')<{
  value: EmailAddress.EmailAddress
}> {}

export class NoContactAddress extends Data.TaggedClass('NoContactAddress') {}

export type Result = Result.Result<ContactAddress, Errors.UnknownReviewRequest | Errors.ReviewRequestHasBeenPublished>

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
        'ContactAddressImported',
        'ContactAddressRecorded',
        'ContactAddressVerified',
        'AuthorInviteEmailAddressChosenAsContactAddress',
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

    return getContactAddress(filteredEvents)
  })

const getContactAddress = (events: ReadonlyArray<Events.Event>): ContactAddress => {
  const contactAddressEvents = Array.filter(
    events,
    hasTag(
      'ContactAddressImported',
      'ContactAddressRecorded',
      'ContactAddressVerified',
      'AuthorInviteEmailAddressChosenAsContactAddress',
    ),
  )

  const latest: Option.Option<{
    readonly status: 'verified' | 'unverified'
    readonly emailAddress: Option.Option<EmailAddress.EmailAddress>
  }> = Option.map(
    Array.last(contactAddressEvents),
    Match.valueTags({
      ContactAddressImported: event => ({ status: event.verificationStatus, emailAddress: event.emailAddress }),
      ContactAddressRecorded: event => ({ status: 'unverified' as const, emailAddress: event.emailAddress }),
      ContactAddressVerified: verified => ({
        status: 'verified' as const,
        emailAddress: Option.flatMap(
          Array.findLast(
            contactAddressEvents,
            (event): event is Events.ContactAddressRecorded | Events.ContactAddressImported =>
              (event._tag === 'ContactAddressRecorded' || event._tag === 'ContactAddressImported') &&
              event.contactAddressId === verified.contactAddressId,
          ),
          event => event.emailAddress,
        ),
      }),
      AuthorInviteEmailAddressChosenAsContactAddress: event => ({
        status: 'verified' as const,
        emailAddress: event.emailAddress,
      }),
    }),
  )

  return Option.match(
    Option.flatMap(latest, ({ status, emailAddress }) => Option.map(emailAddress, value => ({ status, value }))),
    {
      onNone: () => new NoContactAddress(),
      onSome: ({ status, value }) =>
        status === 'verified' ? new VerifiedContactAddress({ value }) : new UnverifiedContactAddress({ value }),
    },
  )
}

export const Query = Queries.OnDemandQuery({
  name: 'ReviewRequests.getContactAddressForAReviewRequest.Query',
  inputSchema: Input,
  createFilter,
  query,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
