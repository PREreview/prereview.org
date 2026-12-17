import { Array, Data, Match, Option, Result, type Types } from 'effect'
import type { OrcidId } from '../../types/OrcidId.ts'
import type { Uuid } from '../../types/Uuid.ts'
import type { Temporal } from '../../types/index.ts'
import * as Events from '../Events/index.ts'
import { Commands } from '../Events/index.ts'

export interface Input {
  readonly reviewId: Uuid | number
  readonly orcidId: OrcidId
  readonly confirmedAt: Temporal.Instant
}

export class ChoicesDoNotNeedToBeConfirmed extends Data.TaggedError('ChoicesDoNotNeedToBeConfirmed') {}

export class ChoicesCannotBeChanged extends Data.TaggedError('ChoicesCannotBeChanged') {}

export type Error = ChoicesDoNotNeedToBeConfirmed | ChoicesCannotBeChanged

type State = NoInvitationAccepted | StartedTheReview | ChoicesIncomplete | ChoicesComplete | HasBeenConfirmed

class NoInvitationAccepted extends Data.TaggedClass('NoInvitationAccepted') {}
class StartedTheReview extends Data.TaggedClass('StartedTheReview') {}
class ChoicesIncomplete extends Data.TaggedClass('ChoicesIncomplete') {}
class ChoicesComplete extends Data.TaggedClass('ChoicesComplete') {}
class HasBeenConfirmed extends Data.TaggedClass('HasBeenConfirmed') {}

const createFilter = (input: Input) => {
  if (typeof input.reviewId === 'number') {
    return Events.EventFilter([
      {
        types: ['AuthorInviteForAPreprintReviewImported'],
        predicates: { preprintReviewId: input.reviewId },
      },
      {
        types: ['AuthorInviteAccepted', 'PersonaForAReviewChosen', 'AuthorChoicesForAReviewConfirmed'],
        predicates: { reviewId: input.reviewId, orcidId: input.orcidId },
      },
      {
        types: ['AuthorChoicesForAReviewImported'],
        predicates: { reviewId: input.reviewId, orcidId: input.orcidId },
      },
    ])
  }

  return Events.EventFilter([
    {
      types: ['AuthorInviteAccepted', 'PersonaForAReviewChosen', 'AuthorChoicesForAReviewConfirmed'],
      predicates: { reviewId: input.reviewId, orcidId: input.orcidId },
    },
    {
      types: ['DatasetReviewWasStarted'],
      predicates: { datasetReviewId: input.reviewId, authorId: input.orcidId },
    },
    {
      types: ['UnpublishedPreprintReviewImported'],
      predicates: { preprintReviewId: input.reviewId, authorId: input.orcidId },
    },
  ])
}

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const filteredEvents = Array.filter(
    Array.filter(events, Events.matches(createFilter(input))),
    event => event._tag !== 'AuthorInviteForAPreprintReviewImported' || isFor(event, input.orcidId),
  )

  if (Array.some(filteredEvents, hasTag('DatasetReviewWasStarted', 'UnpublishedPreprintReviewImported'))) {
    return new StartedTheReview()
  }

  if (Array.some(filteredEvents, hasTag('AuthorChoicesForAReviewImported'))) {
    return new HasBeenConfirmed()
  }

  const eventWeAreInterestedIn = Array.findLast(
    filteredEvents,
    hasTag(
      'AuthorInviteForAPreprintReviewImported',
      'AuthorInviteAccepted',
      'PersonaForAReviewChosen',
      'AuthorChoicesForAReviewConfirmed',
    ),
  )

  if (Option.isNone(eventWeAreInterestedIn)) {
    return new NoInvitationAccepted()
  }

  return Match.valueTags(eventWeAreInterestedIn.value, {
    AuthorInviteForAPreprintReviewImported: ({ status }) =>
      Match.valueTags(status, {
        Open: () => new NoInvitationAccepted(),
        Declined: () => new NoInvitationAccepted(),
        Assigned: ({ persona }) => (persona === undefined ? new ChoicesIncomplete() : new ChoicesComplete()),
        Completed: () => new HasBeenConfirmed(),
      }),
    AuthorInviteAccepted: () => new ChoicesIncomplete(),
    PersonaForAReviewChosen: () => new ChoicesComplete(),
    AuthorChoicesForAReviewConfirmed: () => new HasBeenConfirmed(),
  })
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Match.valueTags(state, {
    NoInvitationAccepted: () => Result.fail(new ChoicesDoNotNeedToBeConfirmed()),
    StartedTheReview: () => Result.fail(new ChoicesCannotBeChanged()),
    ChoicesIncomplete: () => Result.fail(new ChoicesDoNotNeedToBeConfirmed()),
    ChoicesComplete: () => Result.succeed(Option.some(new Events.AuthorChoicesForAReviewConfirmed(input))),
    HasBeenConfirmed: () => Result.fail(new ChoicesCannotBeChanged()),
  })

export const ConfirmAuthorChoices = Commands.Command({
  name: 'AuthorInvites.confirmAuthorChoices',
  createFilter,
  foldState,
  decide,
})

const isFor = (event: Events.AuthorInviteForAPreprintReviewImported, orcidId: OrcidId) =>
  (event.status._tag === 'Assigned' || event.status._tag === 'Completed') && event.status.orcidId === orcidId

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
