import { Array, Data, Match, Option, Result } from 'effect'
import type { EmailAddress, Name, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export interface Input {
  readonly preprintReviewId: Uuid.Uuid
  readonly invitationId: Uuid.Uuid
  readonly name: Name.Name
  readonly emailAddress: EmailAddress.EmailAddress
}

export class PreprintReviewHasNotBeenImported extends Data.TaggedError('PreprintReviewHasNotBeenImported') {}

export class PreprintReviewIsBeingPublished extends Data.TaggedError('PreprintReviewIsBeingPublished') {}

export class PreprintReviewHasBeenPublished extends Data.TaggedError('PreprintReviewHasBeenPublished') {}

export type Error = PreprintReviewHasNotBeenImported | PreprintReviewIsBeingPublished | PreprintReviewHasBeenPublished

type State = NotImported | HasNotBeenAdded | HasBeenAdded | IsBeingPublished | HasBeenPublished

class NotImported extends Data.TaggedClass('NotImported') {}

class HasNotBeenAdded extends Data.TaggedClass('HasNotBeenAdded') {}

class HasBeenAdded extends Data.TaggedClass('HasBeenAdded') {}

class IsBeingPublished extends Data.TaggedClass('IsBeingPublished') {}

class HasBeenPublished extends Data.TaggedClass('HasBeenPublished') {}

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: [
      'UnpublishedPreprintReviewImported',
      'InvitationToAppearOnAPreprintReviewAddedToTheList',
      'PublicationOfPreprintReviewWasRequested',
      'PreprintReviewWasPublished',
    ],
    predicates: { preprintReviewId: input.preprintReviewId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))
  const tags = Array.map(filteredEvents, event => event._tag)

  if (!Array.contains(tags, 'UnpublishedPreprintReviewImported')) {
    return new NotImported()
  }

  if (Array.contains(tags, 'PreprintReviewWasPublished')) {
    return new HasBeenPublished()
  }

  if (Array.contains(tags, 'PublicationOfPreprintReviewWasRequested')) {
    return new IsBeingPublished()
  }

  if (
    Array.some(
      filteredEvents,
      event =>
        event._tag === 'InvitationToAppearOnAPreprintReviewAddedToTheList' && event.invitationId === input.invitationId,
    )
  ) {
    return new HasBeenAdded()
  }

  return new HasNotBeenAdded()
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Match.valueTags(state, {
    NotImported: () => Result.fail(new PreprintReviewHasNotBeenImported()),
    IsBeingPublished: () => Result.fail(new PreprintReviewIsBeingPublished()),
    HasBeenPublished: () => Result.fail(new PreprintReviewHasBeenPublished()),
    HasBeenAdded: () => Result.succeedNone,
    HasNotBeenAdded: () =>
      Result.succeedSome(
        new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
          preprintReviewId: input.preprintReviewId,
          invitationId: input.invitationId,
          contactDetails: Option.some({ name: input.name, emailAddress: input.emailAddress }),
        }),
      ),
  })

export const Command = Commands.Command({
  name: 'PreprintReviews.addInvitationToAppearOnAPreprintReview',
  createFilter,
  foldState,
  decide,
})
