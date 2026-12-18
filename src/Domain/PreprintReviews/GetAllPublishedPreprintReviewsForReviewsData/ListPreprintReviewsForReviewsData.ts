import { Array, Filter, flow, HashMap, Match, Option, Order, pipe, Result } from 'effect'
import type { Doi } from '../../../types/Doi.ts'
import { Temporal } from '../../../types/index.ts'
import type { OrcidId } from '../../../types/OrcidId.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import type { IndeterminatePreprintId } from '../../Preprints/index.ts'

export interface PreprintReviewForReviewsData {
  readonly authors: ReadonlyArray<{ orcidId: OrcidId; persona: 'public' | 'pseudonym' }>
  readonly club: Uuid | undefined
  readonly doi: Doi
  readonly id: Uuid | number
  readonly language: Events.PreprintReviewImported['language']
  readonly live: boolean
  readonly preprint: IndeterminatePreprintId
  readonly published: Temporal.Instant | Temporal.PlainDate
  readonly structured: boolean
  readonly topics: Events.PreprintReviewImported['topics']
}

export type Result = ReadonlyArray<PreprintReviewForReviewsData>

const filter = Events.EventFilter({
  types: [
    'PreprintReviewImported',
    'UnpublishedPreprintReviewImported',
    'PreprintReviewWasCategorized',
    'PreprintReviewWasRecategorized',
    'PreprintReviewWasAssignedADoi',
    'PreprintReviewWasPublished',
    'AuthorChoicesForAReviewImported',
    'AuthorInviteForAPreprintReviewImported',
    'PersonaForAReviewChosen',
    'AuthorChoicesForAReviewConfirmed',
    'PreprintReviewWasAddedToAClub',
    'PreprintReviewWasWithdrawn',
    'PreprintReviewWithdrawalImported',
  ],
})

interface UnpublishedReview {
  readonly authors: PreprintReviewForReviewsData['authors']
  readonly club: Uuid | undefined
  readonly doi?: Doi
  readonly language?: PreprintReviewForReviewsData['language']
  readonly preprint: IndeterminatePreprintId
  readonly structured: boolean
  readonly topics?: PreprintReviewForReviewsData['topics']
}

interface State {
  readonly reviews: HashMap.HashMap<Uuid | number, PreprintReviewForReviewsData>
  readonly unpublishedReviews: HashMap.HashMap<Uuid, UnpublishedReview>
  readonly authorChoices: HashMap.HashMap<Uuid | number, PreprintReviewForReviewsData['authors']>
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
  authorChoice: PreprintReviewForReviewsData['authors'][number],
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
  Option.Option<PreprintReviewForReviewsData['authors'][number]>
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
          club: imported.club,
          doi: imported.doi,
          id: imported.id,
          language: imported.language,
          live: imported.live,
          preprint: imported.preprint,
          published: imported.published,
          structured: imported.content._tag === 'Structured',
          topics: imported.topics,
        }),
        authorChoices: HashMap.remove(currentState.authorChoices, imported.id),
      }),
      UnpublishedPreprintReviewImported: imported => ({
        ...currentState,
        unpublishedReviews: HashMap.set(currentState.unpublishedReviews, imported.preprintReviewId, {
          authors: [{ orcidId: imported.authorId, persona: imported.persona }],
          club: imported.club,
          preprint: imported.preprintId,
          structured: imported.content._tag === 'Structured',
        }),
      }),
      PreprintReviewWasCategorized: ({ preprintReviewId, language, topics }) => ({
        ...currentState,
        unpublishedReviews: HashMap.modify(currentState.unpublishedReviews, preprintReviewId, review => ({
          ...review,
          language,
          topics,
        })),
      }),
      PreprintReviewWasRecategorized: ({ preprintReviewId, language, topics }) => ({
        ...currentState,
        reviews: HashMap.modify(currentState.reviews, preprintReviewId, review => ({
          ...review,
          language: language ?? review.language,
          topics: topics ?? review.topics,
        })),
        unpublishedReviews: HashMap.modify(currentState.unpublishedReviews, preprintReviewId, review =>
          review.language === undefined || review.topics === undefined
            ? review
            : { ...review, language: language ?? review.language, topics: topics ?? review.topics },
        ),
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
          onSome: ({ authors, club, doi, language, preprint, structured, topics }) =>
            doi === undefined || language === undefined || topics === undefined
              ? currentState
              : {
                  ...currentState,
                  reviews: HashMap.set(currentState.reviews, preprintReviewId, {
                    authors,
                    club,
                    doi,
                    id: preprintReviewId,
                    language,
                    live: false,
                    preprint,
                    published: publicationDate,
                    structured,
                    topics,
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
      PreprintReviewWasAddedToAClub: ({ preprintReviewId, clubId }) => ({
        ...currentState,
        reviews: HashMap.modify(currentState.reviews, preprintReviewId, review => ({ ...review, club: clubId })),
        unpublishedReviews:
          typeof preprintReviewId === 'number'
            ? currentState.unpublishedReviews
            : HashMap.modify(currentState.unpublishedReviews, preprintReviewId, review => ({
                ...review,
                club: clubId,
              })),
      }),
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

const byPublished: Order.Order<PreprintReviewForReviewsData> = Order.mapInput(
  Order.flip(Temporal.OrderInstant),
  review => toInstant(review.published),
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

export const ListPreprintReviewsForReviewsData = Queries.StatefulQuery({
  name: 'PreprintReviews.getAllPublishedPreprintReviewsForReviewsData.ListPreprintReviewsForReviewsData',
  initialState,
  updateStateWithEvents,
  query: flow(query, Result.succeed),
})
