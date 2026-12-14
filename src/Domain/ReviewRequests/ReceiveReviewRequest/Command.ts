import { Array, Data, Match, Option, Result } from 'effect'
import type { Doi, EmailAddress, Handle, Name, OrcidId, SciProfilesId, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export interface Input {
  readonly receivedAt: Temporal.Instant
  readonly receivedFrom: URL
  readonly subject: Doi.Doi | Handle.Handle
  readonly reviewRequestId: Uuid.Uuid
  readonly requester: {
    readonly name: Name.Name
    readonly orcidId?: OrcidId.OrcidId
    readonly sciProfilesId?: SciProfilesId.SciProfilesId
    readonly emailAddress?: EmailAddress.EmailAddress
  }
}

type State = NotReceived | HasBeenReceived

class NotReceived extends Data.TaggedClass('NotReceived') {}

class HasBeenReceived extends Data.TaggedClass('HasBeenReceived') {}

const createFilter = ({ reviewRequestId }: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasReceived',
      'ReviewRequestWasReceived',
      'ReviewRequestForAPreprintWasStarted',
      'ReviewRequestForADatasetWasStarted',
      'ReviewRequestFromAPreprintServerWasImported',
      'ReviewRequestByAPrereviewerWasImported',
    ],
    predicates: { reviewRequestId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  return Array.match(filteredEvents, {
    onEmpty: () => new NotReceived(),
    onNonEmpty: () => new HasBeenReceived(),
  })
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.ReviewRequestEvent>> =>
  Match.valueTags(state, {
    HasBeenReceived: () => Result.succeed(Option.none()),
    NotReceived: () =>
      Result.succeed(
        Option.some(
          new Events.ReviewRequestWasReceived({
            receivedAt: input.receivedAt,
            receivedFrom: input.receivedFrom,
            subject: input.subject,
            reviewRequestId: input.reviewRequestId,
            requester: Option.some(input.requester),
          }),
        ),
      ),
  })

export const Command = Commands.Command({
  name: 'ReviewRequests.receiveReviewRequest',
  createFilter,
  foldState,
  decide,
})
