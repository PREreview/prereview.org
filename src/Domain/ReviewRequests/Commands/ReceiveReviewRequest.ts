import type { Temporal } from '@js-temporal/polyfill'
import { Array, Data, Function, Match, Option } from 'effect'
import type { EmailAddress, Name, OrcidId, SciProfilesId, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import type * as Preprints from '../../Preprints/index.ts'

export interface Command {
  readonly receivedAt: Temporal.Instant
  readonly receivedFrom: URL
  readonly preprintId: Preprints.IndeterminatePreprintIdWithDoi
  readonly reviewRequestId: Uuid.Uuid
  readonly requester: {
    readonly name: Name.Name
    readonly orcidId?: OrcidId.OrcidId
    readonly sciProfilesId?: SciProfilesId.SciProfilesId
    readonly emailAddress?: EmailAddress.EmailAddress
  }
}

export type State = NotReceived | HasBeenReceived

export class NotReceived extends Data.TaggedClass('NotReceived') {}

export class HasBeenReceived extends Data.TaggedClass('HasBeenReceived') {}

export const createFilter = (reviewRequestId: Uuid.Uuid) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasReceived',
      'ReviewRequestForADatasetWasReceived',
      'ReviewRequestWasReceived',
      'ReviewRequestForAPreprintWasStarted',
      'ReviewRequestFromAPreprintServerWasImported',
      'ReviewRequestByAPrereviewerWasImported',
    ],
    predicates: { reviewRequestId },
  })

export const foldState = (events: ReadonlyArray<Events.ReviewRequestEvent>, reviewRequestId: Uuid.Uuid): State => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(reviewRequestId)))

  return Array.match(filteredEvents, {
    onEmpty: () => new NotReceived(),
    onNonEmpty: () => new HasBeenReceived(),
  })
}

export const decide: {
  (state: State, command: Command): Option.Option<Events.ReviewRequestEvent>
  (command: Command): (state: State) => Option.Option<Events.ReviewRequestEvent>
} = Function.dual(2, (state: State, command: Command): Option.Option<Events.ReviewRequestEvent> =>
  Match.valueTags(state, {
    HasBeenReceived: () => Option.none(),
    NotReceived: () =>
      Option.some(
        new Events.ReviewRequestForAPreprintWasReceived({
          receivedAt: command.receivedAt,
          receivedFrom: command.receivedFrom,
          preprintId: command.preprintId,
          reviewRequestId: command.reviewRequestId,
          requester: Option.some(command.requester),
        }),
      ),
  }),
)
