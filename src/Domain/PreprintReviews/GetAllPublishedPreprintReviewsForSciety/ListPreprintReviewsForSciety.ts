import { Array, Filter, flow, HashMap, Match, Option, Order, pipe, Result } from 'effect'
import type { Doi } from '../../../types/Doi.ts'
import type { OrcidId } from '../../../types/OrcidId.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { Temporal } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import type { IndeterminatePreprintId } from '../../Preprints/index.ts'

export interface PreprintReviewForSciety {
  readonly authors: ReadonlyArray<{ orcidId: OrcidId; persona: 'public' | 'pseudonym' }>
  readonly doi: Doi
  readonly id: Uuid | number
  readonly preprint: IndeterminatePreprintId
  readonly published: Temporal.Instant | Temporal.PlainDate
}

export type Result = ReadonlyArray<PreprintReviewForSciety>

const filter = Events.EventFilter({
  types: [
    'PreprintReviewImported',
    'UnpublishedPreprintReviewImported',
    'PreprintReviewWasAssignedADoi',
    'PreprintReviewWasPublished',
    'AuthorChoicesForAReviewImported',
    'AuthorInviteForAPreprintReviewImported',
    'PersonaForAReviewChosen',
    'AuthorChoicesForAReviewConfirmed',
    'PreprintReviewWasWithdrawn',
    'PreprintReviewWithdrawalImported',
  ],
})

interface UnpublishedReview {
  readonly authors: PreprintReviewForSciety['authors']
  readonly doi?: Doi
  readonly preprint: IndeterminatePreprintId
}

interface State {
  readonly reviews: HashMap.HashMap<Uuid | number, PreprintReviewForSciety>
  readonly unpublishedReviews: HashMap.HashMap<Uuid, UnpublishedReview>
  readonly authorChoices: HashMap.HashMap<Uuid | number, PreprintReviewForSciety['authors']>
  readonly personas: HashMap.HashMap<Uuid | number, HashMap.HashMap<OrcidId, 'public' | 'pseudonym'>>
}

const initialState: State = {
  reviews: HashMap.empty(),
  unpublishedReviews: HashMap.empty(),
  authorChoices: HashMap.empty(),
  personas: HashMap.empty(),
}

const isAPreprintReview = (state: State, reviewId: Uuid | number): boolean =>
  typeof reviewId === 'number' ? HashMap.has(state.reviews, reviewId) : HashMap.has(state.unpublishedReviews, reviewId)

const addAuthorChoice = (
  state: State,
  reviewId: Uuid | number,
  authorChoice: PreprintReviewForSciety['authors'][number],
): State => ({
  ...state,
  authorChoices: HashMap.set(
    state.authorChoices,
    reviewId,
    Array.append(Option.getOrElse(HashMap.get(state.authorChoices, reviewId), Array.empty), authorChoice),
  ),
})

const setPersona = (
  state: State,
  reviewId: Uuid | number,
  orcidId: OrcidId,
  persona: 'public' | 'pseudonym',
): State => ({
  ...state,
  personas: HashMap.set(
    state.personas,
    reviewId,
    HashMap.set(Option.getOrElse(HashMap.get(state.personas, reviewId), HashMap.empty), orcidId, persona),
  ),
})

const toNamedAuthor = Match.typeTags<
  Events.PreprintReviewImported['authors'][number],
  Option.Option<PreprintReviewForSciety['authors'][number]>
>()({
  PublicPersona: ({ orcidId }) => Option.some({ orcidId, persona: 'public' }),
  PseudonymPersona: ({ orcidId }) => Option.some({ orcidId, persona: 'pseudonym' }),
  Unknown: () => Option.none(),
})

const updateStateWithEvents = (state: State, events: Array.NonEmptyReadonlyArray<Events.Event>): State =>
  Array.reduce(events, state, (currentState, event) => {
    if (!Events.matches(event, filter)) {
      return currentState
    }

    return Match.valueTags(event, {
      PreprintReviewImported: imported => ({
        ...currentState,
        reviews: HashMap.set(currentState.reviews, imported.id, {
          authors: Array.filterMap(imported.authors, Filter.fromPredicateOption(toNamedAuthor)),
          doi: imported.doi,
          id: imported.id,
          preprint: imported.preprint,
          published: imported.published,
        }),
        authorChoices: HashMap.remove(currentState.authorChoices, imported.id),
      }),
      UnpublishedPreprintReviewImported: imported => ({
        ...currentState,
        unpublishedReviews: HashMap.set(currentState.unpublishedReviews, imported.preprintReviewId, {
          authors: [{ orcidId: imported.authorId, persona: imported.persona }],
          preprint: imported.preprintId,
        }),
      }),
      PreprintReviewWasAssignedADoi: ({ preprintReviewId, doi }) => ({
        ...currentState,
        unpublishedReviews: HashMap.modify(currentState.unpublishedReviews, preprintReviewId, review => ({
          ...review,
          doi,
        })),
      }),
      PreprintReviewWasPublished: ({ preprintReviewId, publicationDate }) =>
        Option.match(HashMap.get(currentState.unpublishedReviews, preprintReviewId), {
          onNone: () => currentState,
          onSome: ({ authors, doi, preprint }) =>
            doi === undefined
              ? currentState
              : {
                  ...currentState,
                  reviews: HashMap.set(currentState.reviews, preprintReviewId, {
                    authors,
                    doi,
                    id: preprintReviewId,
                    preprint,
                    published: publicationDate,
                  }),
                },
        }),
      AuthorChoicesForAReviewImported: authorChoice =>
        addAuthorChoice(currentState, authorChoice.reviewId, {
          orcidId: authorChoice.orcidId,
          persona: authorChoice.persona,
        }),
      AuthorInviteForAPreprintReviewImported: ({ preprintReviewId, status }) =>
        status._tag === 'Assigned' && status.persona !== undefined
          ? setPersona(currentState, preprintReviewId, status.orcidId, status.persona)
          : currentState,
      PersonaForAReviewChosen: ({ reviewId, orcidId, persona }) =>
        typeof reviewId === 'number' || HashMap.has(currentState.unpublishedReviews, reviewId)
          ? setPersona(currentState, reviewId, orcidId, persona)
          : currentState,
      AuthorChoicesForAReviewConfirmed: ({ reviewId, orcidId }) => {
        if (!isAPreprintReview(currentState, reviewId)) {
          return currentState
        }

        return Option.match(HashMap.get(currentState.personas, reviewId).pipe(Option.flatMap(HashMap.get(orcidId))), {
          onNone: () => currentState,
          onSome: persona => addAuthorChoice(currentState, reviewId, { orcidId, persona }),
        })
      },
      PreprintReviewWasWithdrawn: ({ preprintReviewId }) => ({
        ...currentState,
        reviews: HashMap.remove(currentState.reviews, preprintReviewId),
        authorChoices: HashMap.remove(currentState.authorChoices, preprintReviewId),
      }),
      PreprintReviewWithdrawalImported: withdrawn => ({
        ...currentState,
        reviews: HashMap.remove(currentState.reviews, withdrawn.preprintReviewId),
        authorChoices: HashMap.remove(currentState.authorChoices, withdrawn.preprintReviewId),
      }),
    })
  })

const toInstant = (published: Temporal.Instant | Temporal.PlainDate): Temporal.Instant =>
  published instanceof Temporal.Instant ? published : published.toZonedDateTime({ timeZone: 'UTC' }).toInstant()

const byPublished: Order.Order<PreprintReviewForSciety> = Order.mapInput(Order.flip(Temporal.OrderInstant), review =>
  toInstant(review.published),
)

const query = (state: State): Result =>
  pipe(
    Array.fromIterable(HashMap.values(state.reviews)),
    Array.map(review => ({
      ...review,
      authors: Array.appendAll(
        review.authors,
        Option.getOrElse(HashMap.get(state.authorChoices, review.id), Array.empty),
      ),
    })),
    Array.sort(byPublished),
  )

export const ListPreprintReviewsForSciety = Queries.StatefulQuery({
  name: 'PreprintReviews.getAllPublishedPreprintReviewsForSciety.ListPreprintReviewsForSciety',
  initialState,
  updateStateWithEvents,
  query: flow(query, Result.succeed),
})
