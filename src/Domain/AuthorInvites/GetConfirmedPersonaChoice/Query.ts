import { Array, Data, Option, Result, type Types } from 'effect'
import type { OrcidId } from '../../../types/OrcidId.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'

export interface Input {
  readonly reviewId: Uuid | number
  readonly orcidId: OrcidId
}

export type Result = Result.Result<'public' | 'pseudonym', Error>

export type Error = AuthorChoicesHaveNotBeenConfirmed | PersonaHasNotBeenChosen

export class AuthorChoicesHaveNotBeenConfirmed extends Data.TaggedError('AuthorChoicesHaveNotBeenConfirmed') {}

export class PersonaHasNotBeenChosen extends Data.TaggedError('PersonaHasNotBeenChosen') {}

const createFilter = (input: Input) => {
  if (typeof input.reviewId === 'number') {
    return Events.EventFilter([
      {
        types: ['AuthorInviteForAPreprintReviewImported'],
        predicates: { preprintReviewId: input.reviewId },
      },
      {
        types: ['PersonaForAReviewChosen', 'AuthorChoicesForAReviewConfirmed'],
        predicates: { reviewId: input.reviewId, orcidId: input.orcidId },
      },
    ])
  }

  return Events.EventFilter({
    types: ['PersonaForAReviewChosen', 'AuthorChoicesForAReviewConfirmed'],
    predicates: { reviewId: input.reviewId, orcidId: input.orcidId },
  })
}

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result =>
  Result.gen(function* () {
    const filteredEvents = Array.filter(
      Array.filter(events, Events.matches(createFilter(input))),
      event => event._tag !== 'AuthorInviteForAPreprintReviewImported' || isFor(event, input.orcidId),
    )

    if (!Array.some(filteredEvents, hasTag('AuthorChoicesForAReviewConfirmed'))) {
      return yield* Result.fail(new AuthorChoicesHaveNotBeenConfirmed())
    }

    return yield* findPersona(filteredEvents)
  })

const findPersona = (events: ReadonlyArray<Events.Event>): Result =>
  Result.fromOption(
    Option.flatMap(
      Array.findLast(events, hasTag('PersonaForAReviewChosen', 'AuthorInviteForAPreprintReviewImported')),
      getPersona,
    ),
    () => new PersonaHasNotBeenChosen(),
  )

export const Query = Queries.OnDemandQuery({
  name: 'AuthorInvites.getConfirmedPersonaChoice.Query',
  createFilter,
  query,
})

const isFor = (event: Events.AuthorInviteForAPreprintReviewImported, orcidId: OrcidId) =>
  event.status._tag === 'Assigned' && event.status.orcidId === orcidId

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
