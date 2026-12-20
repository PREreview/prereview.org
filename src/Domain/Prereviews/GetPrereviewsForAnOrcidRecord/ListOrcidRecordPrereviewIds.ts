import { Array, Data, Filter, flow, HashMap, Match, Option, Order, pipe, Result, Schema, Struct } from 'effect'
import { OrcidId, Temporal, type Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  orcidId: OrcidId.OrcidIdSchema,
  persona: Schema.Literals(['public', 'pseudonym']),
})

export type OrcidRecordPrereviewId = Data.TaggedEnum<{
  PreprintReview: { readonly id: Uuid.Uuid | number }
  DatasetReview: { readonly id: Uuid.Uuid }
}>

export const OrcidRecordPrereviewId = Data.taggedEnum<OrcidRecordPrereviewId>()

export type Result = ReadonlyArray<OrcidRecordPrereviewId>

type PertinentEvent = Events.EventsForFilter<typeof filter>

const filter = Events.EventFilter({
  types: [
    'PreprintReviewImported',
    'UnpublishedPreprintReviewImported',
    'PreprintReviewWasPublished',
    'AuthorChoicesForAReviewImported',
    'AuthorInviteForAPreprintReviewImported',
    'PreprintReviewWasWithdrawn',
    'PreprintReviewWithdrawalImported',
    'DatasetReviewWasStarted',
    'PersonaForDatasetReviewWasChosen',
    'AnsweredIfOthersNeedToBeListedOnTheReview',
    'DeclaredIfAiWasUsedToGenerateNewIdeasForADatasetReview',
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
  readonly declaredUseOfAi: boolean
  readonly published?: Temporal.Instant
}

interface State {
  readonly preprintReviews: HashMap.HashMap<Uuid.Uuid | number, PreprintReview>
  readonly unpublishedPreprintReviews: HashMap.HashMap<Uuid.Uuid, ReadonlyArray<Author>>
  readonly authorChoices: HashMap.HashMap<Uuid.Uuid | number, ReadonlyArray<Author>>
  readonly preprintReviewPersonas: HashMap.HashMap<Uuid.Uuid | number, HashMap.HashMap<OrcidId.OrcidId, Persona>>
  readonly datasetReviews: HashMap.HashMap<Uuid.Uuid, DatasetReview>
}

const initialState: State = {
  preprintReviews: HashMap.empty(),
  unpublishedPreprintReviews: HashMap.empty(),
  authorChoices: HashMap.empty(),
  preprintReviewPersonas: HashMap.empty(),
  datasetReviews: HashMap.empty(),
}

const addAuthorChoice = (state: State, reviewId: Uuid.Uuid | number, author: Author): State => ({
  ...state,
  authorChoices: HashMap.set(
    state.authorChoices,
    reviewId,
    Array.append(Option.getOrElse(HashMap.get(state.authorChoices, reviewId), Array.empty), author),
  ),
})

const setPreprintReviewPersona = (
  state: State,
  reviewId: Uuid.Uuid | number,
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

const isADatasetReview = (state: State, reviewId: Uuid.Uuid | number): reviewId is Uuid.Uuid =>
  typeof reviewId !== 'number' && HashMap.has(state.datasetReviews, reviewId)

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
    PreprintReviewImported: event =>
      event.useOfAi._tag === 'Yes'
        ? state
        : {
            ...state,
            preprintReviews: HashMap.set(state.preprintReviews, event.id, {
              published: toInstant(event.published),
              authors: Array.filterMap(event.authors, Filter.fromPredicateOption(toAuthor)),
            }),
          },
    UnpublishedPreprintReviewImported: event =>
      event.useOfAi._tag === 'Yes'
        ? state
        : {
            ...state,
            unpublishedPreprintReviews: HashMap.set(state.unpublishedPreprintReviews, event.preprintReviewId, [
              { orcidId: event.authorId, persona: event.persona },
            ]),
          },
    PreprintReviewWasPublished: event =>
      Option.match(HashMap.get(state.unpublishedPreprintReviews, event.preprintReviewId), {
        onNone: () => state,
        onSome: authors => ({
          ...state,
          preprintReviews: HashMap.set(state.preprintReviews, event.preprintReviewId, {
            published: event.publicationDate,
            authors,
          }),
        }),
      }),
    AuthorChoicesForAReviewImported: event =>
      addAuthorChoice(state, event.reviewId, { orcidId: event.orcidId, persona: event.persona }),
    AuthorInviteForAPreprintReviewImported: ({ preprintReviewId, status }) =>
      status._tag === 'Assigned' && status.persona !== undefined
        ? setPreprintReviewPersona(state, preprintReviewId, status.orcidId, status.persona)
        : state,
    PreprintReviewWasWithdrawn: ({ preprintReviewId }) => ({
      ...state,
      preprintReviews: HashMap.remove(state.preprintReviews, preprintReviewId),
      authorChoices: HashMap.remove(state.authorChoices, preprintReviewId),
    }),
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
        declaredUseOfAi: false,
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
    DeclaredIfAiWasUsedToGenerateNewIdeasForADatasetReview: event =>
      updateDatasetReview(state, event.datasetReviewId, datasetReview => ({
        ...datasetReview,
        declaredUseOfAi: event.generativeAiIdeas.answer === 'yes',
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
      isADatasetReview(state, event.reviewId)
        ? updateDatasetReview(state, event.reviewId, datasetReview =>
            updateInvitedAuthor(datasetReview, event.orcidId, invitedAuthor => ({
              ...invitedAuthor,
              persona: event.persona,
            })),
          )
        : setPreprintReviewPersona(state, event.reviewId, event.orcidId, event.persona),
    AuthorChoicesForAReviewConfirmed: event => {
      const reviewId = event.reviewId

      if (isADatasetReview(state, reviewId)) {
        return updateDatasetReview(state, reviewId, datasetReview =>
          updateInvitedAuthor(datasetReview, event.orcidId, invitedAuthor => ({ ...invitedAuthor, confirmed: true })),
        )
      }

      return Option.match(
        HashMap.get(state.preprintReviewPersonas, reviewId).pipe(Option.flatMap(HashMap.get(event.orcidId))),
        {
          onNone: () => state,
          onSome: persona => addAuthorChoice(state, reviewId, { orcidId: event.orcidId, persona }),
        },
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

const isTheAuthor =
  (input: Input) =>
  (author: Author): boolean =>
    author.orcidId === input.orcidId && author.persona === input.persona

const isAnInvitedAuthor = (input: Input, datasetReview: DatasetReview): boolean =>
  datasetReview.listsOtherAuthors &&
  Option.exists(
    HashMap.get(datasetReview.invitedAuthors, input.orcidId),
    invitedAuthor => invitedAuthor.confirmed && invitedAuthor.persona === input.persona,
  )

interface Entry {
  readonly prereview: OrcidRecordPrereviewId
  readonly published: Temporal.Instant
}

const query = (state: State, input: Input): Result => {
  const preprintReviews = pipe(
    Array.fromIterable(state.preprintReviews),
    Array.filter(([id, review]) =>
      Array.some(
        Array.appendAll(review.authors, Option.getOrElse(HashMap.get(state.authorChoices, id), Array.empty)),
        isTheAuthor(input),
      ),
    ),
    Array.map(([id, { published }]): Entry => ({
      prereview: OrcidRecordPrereviewId.PreprintReview({ id }),
      published,
    })),
  )

  const datasetReviews = pipe(
    Array.fromIterable(state.datasetReviews),
    Array.filter(
      ([, datasetReview]) =>
        !datasetReview.declaredUseOfAi &&
        (isTheAuthor(input)(datasetReview.author) || isAnInvitedAuthor(input, datasetReview)),
    ),
    Array.flatMap(([id, { published }]) =>
      published === undefined ? [] : [{ prereview: OrcidRecordPrereviewId.DatasetReview({ id }), published }],
    ),
  )

  return pipe(
    Array.appendAll(preprintReviews, datasetReviews),
    Array.sortWith(Struct.get('published'), Order.flip(Temporal.OrderInstant)),
    Array.map(Struct.get('prereview')),
  )
}

export const ListOrcidRecordPrereviewIds = Queries.StatefulQuery({
  name: 'Prereviews.getPrereviewsForAnOrcidRecord.ListOrcidRecordPrereviewIds',
  inputSchema: Input,
  initialState,
  updateStateWithEvents,
  query: flow(query, Result.succeed),
})
