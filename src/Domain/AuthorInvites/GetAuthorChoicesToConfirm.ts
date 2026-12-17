import { Array, Data, Option, Result, type Types } from 'effect'
import type { OrcidId } from '../../types/OrcidId.ts'
import type { Uuid } from '../../types/Uuid.ts'
import * as Events from '../Events/index.ts'
import { Queries } from '../Events/index.ts'

export interface Input {
  readonly reviewId: Uuid | number
  readonly orcidId: OrcidId
}

export type Result = Result.Result<{ persona: 'public' | 'pseudonym' }, Error>

export type Error = PrereviewerIsNotListedOnTheReview | ChoicesHaveBeenConfirmed | PersonaHasNotBeenChosen

export class PrereviewerIsNotListedOnTheReview extends Data.TaggedError('PrereviewerIsNotListedOnTheReview') {}

export class ChoicesHaveBeenConfirmed extends Data.TaggedError('ChoicesHaveBeenConfirmed') {}

export class PersonaHasNotBeenChosen extends Data.TaggedError('PersonaHasNotBeenChosen') {}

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

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result =>
  Result.gen(function* () {
    const filter = createFilter(input)

    const filteredEvents = Array.filter(
      Array.filter(events, Events.matches(filter)),
      event => event._tag !== 'AuthorInviteForAPreprintReviewImported' || isFor(event, input.orcidId),
    )

    if (Array.isArrayEmpty(filteredEvents)) {
      return yield* Result.fail(new PrereviewerIsNotListedOnTheReview())
    }

    if (Array.some(filteredEvents, hasTag('DatasetReviewWasStarted', 'UnpublishedPreprintReviewImported'))) {
      return yield* Result.fail(new ChoicesHaveBeenConfirmed())
    }

    if (Array.some(filteredEvents, hasTag('AuthorChoicesForAReviewConfirmed', 'AuthorChoicesForAReviewImported'))) {
      return yield* Result.fail(new ChoicesHaveBeenConfirmed())
    }

    if (Array.some(filteredEvents, isImportedAsCompleted)) {
      return yield* Result.fail(new ChoicesHaveBeenConfirmed())
    }

    return yield* Option.match(
      Option.flatMap(
        Array.findLast(filteredEvents, hasTag('PersonaForAReviewChosen', 'AuthorInviteForAPreprintReviewImported')),
        getPersona,
      ),
      {
        onNone: () => Result.fail(new PersonaHasNotBeenChosen()),
        onSome: persona => Result.succeed({ persona }),
      },
    )
  })

export const GetAuthorChoicesToConfirm: Queries.OnDemandQuery<
  [Input],
  Result.Result.Success<Result>,
  Result.Result.Failure<Result>
> = Queries.OnDemandQuery({
  name: 'AuthorInvites.getAuthorChoicesToConfirm',
  createFilter,
  query,
})

const isFor = (event: Events.AuthorInviteForAPreprintReviewImported, orcidId: OrcidId) =>
  (event.status._tag === 'Assigned' || event.status._tag === 'Completed') && event.status.orcidId === orcidId

const isImportedAsCompleted = (event: Events.Event) =>
  event._tag === 'AuthorInviteForAPreprintReviewImported' && event.status._tag === 'Completed'

const getPersona = (
  event: Events.PersonaForAReviewChosen | Events.AuthorInviteForAPreprintReviewImported,
): Option.Option<'public' | 'pseudonym'> => {
  if (event._tag === 'PersonaForAReviewChosen') {
    return Option.some(event.persona)
  }

  if (event.status._tag === 'Assigned') {
    return Option.fromUndefinedOr(event.status.persona)
  }

  return Option.none()
}

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
