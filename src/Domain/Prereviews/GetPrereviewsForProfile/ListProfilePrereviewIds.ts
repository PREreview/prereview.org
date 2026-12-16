import { Array, Data, Filter, flow, HashMap, Match, Option, Order, pipe, Result, Schema, Struct } from 'effect'
import { OrcidId, Temporal, type Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  orcidId: OrcidId.OrcidIdSchema,
  persona: Schema.Literals(['public', 'pseudonym']),
})

export type ProfilePrereviewId = Data.TaggedEnum<{
  PreprintReview: { readonly id: number }
  DatasetReview: { readonly id: Uuid.Uuid }
}>

export const ProfilePrereviewId = Data.taggedEnum<ProfilePrereviewId>()

export type Result = ReadonlyArray<ProfilePrereviewId>

type PertinentEvent = Events.EventsForFilter<typeof filter>

const filter = Events.EventFilter({
  types: [
    'PreprintReviewImported',
    'AuthorChoicesForAReviewImported',
    'AuthorInviteForAPreprintReviewImported',
    'PreprintReviewWasWithdrawn',
    'PreprintReviewWithdrawalImported',
    'DatasetReviewWasStarted',
    'PersonaForDatasetReviewWasChosen',
    'AnsweredIfOthersNeedToBeListedOnTheReview',
    'AuthorInviteAccepted',
    'PersonaForAReviewChosen',
    'AuthorChoicesForAReviewConfirmed',
    'DatasetReviewWasPublished',
  ],
})

type Persona = 'public' | 'pseudonym'

interface Author {
  readonly orcidId: OrcidId.OrcidId
  readonly persona: Persona
}

interface PreprintReview {
  readonly published: Temporal.Instant
  readonly authors: ReadonlyArray<Author>
}

interface InvitedAuthor {
  readonly persona?: Persona
  readonly confirmed: boolean
}

interface DatasetReview {
  readonly author: Author
  readonly listsOtherAuthors: boolean
  readonly invitedAuthors: HashMap.HashMap<OrcidId.OrcidId, InvitedAuthor>
  readonly published?: Temporal.Instant
}

interface State {
  readonly preprintReviews: HashMap.HashMap<number, PreprintReview>
  readonly authorChoices: HashMap.HashMap<number, ReadonlyArray<Author>>
  readonly preprintReviewPersonas: HashMap.HashMap<number, HashMap.HashMap<OrcidId.OrcidId, Persona>>
  readonly datasetReviews: HashMap.HashMap<Uuid.Uuid, DatasetReview>
}

const initialState: State = {
  preprintReviews: HashMap.empty(),
  authorChoices: HashMap.empty(),
  preprintReviewPersonas: HashMap.empty(),
  datasetReviews: HashMap.empty(),
}

const addAuthorChoice = (state: State, reviewId: number, author: Author): State => ({
  ...state,
  authorChoices: HashMap.set(
    state.authorChoices,
    reviewId,
    Array.append(Option.getOrElse(HashMap.get(state.authorChoices, reviewId), Array.empty), author),
  ),
})

const setPreprintReviewPersona = (
  state: State,
  reviewId: number,
  orcidId: OrcidId.OrcidId,
  persona: Persona,
): State => ({
  ...state,
  preprintReviewPersonas: HashMap.set(
    state.preprintReviewPersonas,
    reviewId,
    HashMap.set(Option.getOrElse(HashMap.get(state.preprintReviewPersonas, reviewId), HashMap.empty), orcidId, persona),
  ),
})

const toInstant = (published: Temporal.Instant | Temporal.PlainDate): Temporal.Instant =>
  published instanceof Temporal.Instant ? published : published.toZonedDateTime({ timeZone: 'UTC' }).toInstant()

const toAuthor = (author: Events.PreprintReviewImported['authors'][number]): Option.Option<Author> =>
  Match.valueTags(author, {
    PublicPersona: ({ orcidId }) => Option.some({ orcidId, persona: 'public' } as const),
    PseudonymPersona: ({ orcidId }) => Option.some({ orcidId, persona: 'pseudonym' } as const),
    Unknown: () => Option.none(),
  })

const updateDatasetReview = (
  state: State,
  reviewId: Uuid.Uuid | number,
  f: (datasetReview: DatasetReview) => DatasetReview,
): State => {
  if (typeof reviewId === 'number') {
    return state
  }

  return { ...state, datasetReviews: HashMap.modify(state.datasetReviews, reviewId, f) }
}

const updateInvitedAuthor = (
  datasetReview: DatasetReview,
  orcidId: OrcidId.OrcidId,
  f: (invitedAuthor: InvitedAuthor) => InvitedAuthor,
): DatasetReview => ({ ...datasetReview, invitedAuthors: HashMap.modify(datasetReview.invitedAuthors, orcidId, f) })

const updateStateWithPertinentEvent = (state: State, event: PertinentEvent): State =>
  Match.valueTags(event, {
    PreprintReviewImported: event => ({
      ...state,
      preprintReviews: HashMap.set(state.preprintReviews, event.id, {
        published: toInstant(event.published),
        authors: Array.filterMap(event.authors, Filter.fromPredicateOption(toAuthor)),
      }),
    }),
    AuthorChoicesForAReviewImported: event =>
      addAuthorChoice(state, event.reviewId, { orcidId: event.orcidId, persona: event.persona }),
    AuthorInviteForAPreprintReviewImported: ({ preprintReviewId, status }) =>
      status._tag === 'Assigned' && status.persona !== undefined
        ? setPreprintReviewPersona(state, preprintReviewId, status.orcidId, status.persona)
        : state,
    PreprintReviewWasWithdrawn: ({ preprintReviewId }) => {
      if (typeof preprintReviewId !== 'number') {
        return state
      }

      return {
        ...state,
        preprintReviews: HashMap.remove(state.preprintReviews, preprintReviewId),
        authorChoices: HashMap.remove(state.authorChoices, preprintReviewId),
      }
    },
    PreprintReviewWithdrawalImported: event => ({
      ...state,
      preprintReviews: HashMap.remove(state.preprintReviews, event.preprintReviewId),
      authorChoices: HashMap.remove(state.authorChoices, event.preprintReviewId),
    }),
    DatasetReviewWasStarted: event => ({
      ...state,
      datasetReviews: HashMap.set(state.datasetReviews, event.datasetReviewId, {
        author: { orcidId: event.authorId, persona: 'public' },
        listsOtherAuthors: false,
        invitedAuthors: HashMap.empty(),
      }),
    }),
    PersonaForDatasetReviewWasChosen: event =>
      updateDatasetReview(state, event.datasetReviewId, datasetReview => ({
        ...datasetReview,
        author: { ...datasetReview.author, persona: event.persona },
      })),
    AnsweredIfOthersNeedToBeListedOnTheReview: event =>
      updateDatasetReview(state, event.datasetReviewId, datasetReview => ({
        ...datasetReview,
        listsOtherAuthors: true,
      })),
    AuthorInviteAccepted: event =>
      updateDatasetReview(state, event.reviewId, datasetReview => {
        if (
          event.orcidId === datasetReview.author.orcidId ||
          HashMap.has(datasetReview.invitedAuthors, event.orcidId)
        ) {
          return datasetReview
        }

        return {
          ...datasetReview,
          invitedAuthors: HashMap.set(datasetReview.invitedAuthors, event.orcidId, { confirmed: false }),
        }
      }),
    PersonaForAReviewChosen: event =>
      typeof event.reviewId === 'number'
        ? setPreprintReviewPersona(state, event.reviewId, event.orcidId, event.persona)
        : updateDatasetReview(state, event.reviewId, datasetReview =>
            updateInvitedAuthor(datasetReview, event.orcidId, invitedAuthor => ({
              ...invitedAuthor,
              persona: event.persona,
            })),
          ),
    AuthorChoicesForAReviewConfirmed: event => {
      if (typeof event.reviewId === 'number') {
        const reviewId = event.reviewId

        return Option.match(
          HashMap.get(state.preprintReviewPersonas, reviewId).pipe(Option.flatMap(HashMap.get(event.orcidId))),
          {
            onNone: () => state,
            onSome: persona => addAuthorChoice(state, reviewId, { orcidId: event.orcidId, persona }),
          },
        )
      }

      return updateDatasetReview(state, event.reviewId, datasetReview =>
        updateInvitedAuthor(datasetReview, event.orcidId, invitedAuthor => ({ ...invitedAuthor, confirmed: true })),
      )
    },
    DatasetReviewWasPublished: event =>
      updateDatasetReview(state, event.datasetReviewId, datasetReview => ({
        ...datasetReview,
        published: toInstant(event.publicationDate),
      })),
  })

const updateStateWithEvents = (state: State, events: Array.NonEmptyReadonlyArray<Events.Event>): State =>
  Array.reduce(events, state, (currentState, event) => {
    if (!Events.matches(event, filter)) {
      return currentState
    }

    return updateStateWithPertinentEvent(currentState, event)
  })

const isTheProfilesAuthor =
  (input: Input) =>
  (author: Author): boolean =>
    author.orcidId === input.orcidId && author.persona === input.persona

const isAnInvitedAuthorOnTheProfile = (input: Input, datasetReview: DatasetReview): boolean =>
  datasetReview.listsOtherAuthors &&
  Option.exists(
    HashMap.get(datasetReview.invitedAuthors, input.orcidId),
    invitedAuthor => invitedAuthor.confirmed && invitedAuthor.persona === input.persona,
  )

interface Entry {
  readonly prereview: ProfilePrereviewId
  readonly published: Temporal.Instant
}

const query = (state: State, input: Input): Result => {
  const preprintReviews = pipe(
    Array.fromIterable(state.preprintReviews),
    Array.filter(([id, review]) =>
      Array.some(
        Array.appendAll(review.authors, Option.getOrElse(HashMap.get(state.authorChoices, id), Array.empty)),
        isTheProfilesAuthor(input),
      ),
    ),
    Array.map(([id, { published }]): Entry => ({ prereview: ProfilePrereviewId.PreprintReview({ id }), published })),
  )

  const datasetReviews = pipe(
    Array.fromIterable(state.datasetReviews),
    Array.filter(
      ([, datasetReview]) =>
        isTheProfilesAuthor(input)(datasetReview.author) || isAnInvitedAuthorOnTheProfile(input, datasetReview),
    ),
    Array.flatMap(([id, { published }]) =>
      published === undefined ? [] : [{ prereview: ProfilePrereviewId.DatasetReview({ id }), published }],
    ),
  )

  return pipe(
    Array.appendAll(preprintReviews, datasetReviews),
    Array.sortWith(Struct.get('published'), Order.flip(Temporal.OrderInstant)),
    Array.map(Struct.get('prereview')),
  )
}

export const ListProfilePrereviewIds = Queries.StatefulQuery({
  name: 'Prereviews.getPrereviewsForProfile.ListProfilePrereviewIds',
  inputSchema: Input,
  initialState,
  updateStateWithEvents,
  query: flow(query, Result.succeed),
})
