import { Array, Filter, Match, Option, Result, Schema, Struct } from 'effect'
import type { OrcidId } from '../../../types/OrcidId.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import type { IndeterminatePreprintId } from '../../Preprints/index.ts'
import {
  PrereviewIsNotFound,
  PrereviewIsUnavailable,
  PrereviewWasRemoved,
  type PublishedPreprintReview,
} from './Types.ts'

export type Input = typeof Input.Type

const Input = Schema.Number

export type PublishedPreprintReviewDetails = Omit<
  PublishedPreprintReview,
  '_tag' | 'pipe' | 'club' | 'preprint' | 'authors' | 'requested'
> & {
  clubId?: Uuid
  preprintId: IndeterminatePreprintId
  authors: {
    named: Array.NonEmptyReadonlyArray<{ orcidId: OrcidId; persona: 'public' | 'pseudonym' }>
    anonymous: number
  }
}

export type Error = PrereviewIsNotFound | PrereviewIsUnavailable | PrereviewWasRemoved

const createFilter = (id: Input) =>
  Events.EventFilter([
    { types: ['PreprintReviewImported'], predicates: { id } },
    { types: ['AuthorChoicesForAReviewImported'], predicates: { reviewId: id } },
    { types: ['PersonaForAReviewChosen', 'AuthorChoicesForAReviewConfirmed'], predicates: { reviewId: id } },
    { types: ['AuthorInviteForAPreprintReviewImported'], predicates: { preprintReviewId: id } },
    {
      types: ['PreprintReviewWasAddedToAClub', 'PreprintReviewWasWithdrawn', 'PreprintReviewWithdrawalImported'],
      predicates: { preprintReviewId: id },
    },
  ])

interface State {
  readonly review: Option.Option<{
    readonly imported: Events.PreprintReviewImported
    readonly authorChoices: ReadonlyArray<{ orcidId: OrcidId; persona: 'public' | 'pseudonym' }>
    readonly clubId: Uuid | undefined
  }>
  readonly personas: Readonly<Record<OrcidId, 'public' | 'pseudonym'>>
}

const initialState: State = { review: Option.none(), personas: {} }

const query = (
  events: ReadonlyArray<Events.Event>,
  input: Input,
): Result.Result<PublishedPreprintReviewDetails, Error> =>
  Result.gen(function* () {
    const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

    if (
      Array.some(
        filteredEvents,
        event => event._tag === 'PreprintReviewWasWithdrawn' || event._tag === 'PreprintReviewWithdrawalImported',
      )
    ) {
      return yield* Result.fail(new PrereviewWasRemoved())
    }

    const { review } = Array.reduce(filteredEvents, initialState, (state, event): State =>
      Match.valueTags(event, {
        PreprintReviewImported: imported => ({
          ...state,
          review: Option.some({ imported, authorChoices: [], clubId: imported.club }),
        }),
        AuthorChoicesForAReviewImported: authorChoice => ({
          ...state,
          review: Option.map(state.review, review => ({
            ...review,
            authorChoices: Array.append(review.authorChoices, Struct.pick(authorChoice, ['orcidId', 'persona'])),
          })),
        }),
        AuthorInviteForAPreprintReviewImported: ({ status }) =>
          status._tag === 'Assigned' && status.persona !== undefined
            ? { ...state, personas: { ...state.personas, [status.orcidId]: status.persona } }
            : state,
        PersonaForAReviewChosen: ({ orcidId, persona }) => ({
          ...state,
          personas: { ...state.personas, [orcidId]: persona },
        }),
        AuthorChoicesForAReviewConfirmed: ({ orcidId }) => {
          const persona = state.personas[orcidId]

          if (persona === undefined) {
            return state
          }

          return {
            ...state,
            review: Option.map(state.review, review => ({
              ...review,
              authorChoices: Array.append(review.authorChoices, { orcidId, persona }),
            })),
          }
        },
        PreprintReviewWasAddedToAClub: added => ({
          ...state,
          review: Option.map(state.review, review => ({ ...review, clubId: added.clubId })),
        }),
        PreprintReviewWasWithdrawn: () => state,
        PreprintReviewWithdrawalImported: () => state,
      }),
    )

    const { imported, authorChoices, clubId } = yield* Result.fromOption(review, () => new PrereviewIsNotFound())

    const content = Match.valueTags(imported.content, {
      Full: ({ text }) => ({ _tag: 'Full' as const, text }),
      Structured: content => ({ _tag: 'Structured' as const, questions: Struct.omit(content, ['_tag']) }),
    })

    const namedAuthors = Array.appendAll(
      Array.filterMap(imported.authors, Filter.fromPredicateOption(toNamedAuthor)),
      authorChoices,
    )

    if (!Array.isReadonlyArrayNonEmpty(namedAuthors)) {
      return yield* Result.fail(new PrereviewIsUnavailable({ cause: 'no named authors' }))
    }

    return {
      ...(imported.addendum !== undefined ? { addendum: imported.addendum } : {}),
      authors: {
        named: namedAuthors,
        anonymous:
          imported.otherAuthors +
          Array.length(Array.filter(imported.authors, author => author._tag === 'Unknown')) -
          Array.length(authorChoices),
      },
      clubId,
      competingInterests: imported.competingInterests,
      doi: imported.doi,
      id: imported.id,
      language: imported.language,
      license: imported.license,
      live: imported.live,
      preprintId: imported.preprint,
      published: imported.published,
      content,
      topics: imported.topics,
      useOfAi: imported.useOfAi,
    }
  })

const toNamedAuthor = Match.typeTags<
  Events.PreprintReviewImported['authors'][number],
  Option.Option<PublishedPreprintReviewDetails['authors']['named'][number]>
>()({
  PublicPersona: ({ orcidId }) => Option.some({ orcidId, persona: 'public' }),
  PseudonymPersona: ({ orcidId }) => Option.some({ orcidId, persona: 'pseudonym' }),
  Unknown: () => Option.none(),
})

export const Query = Queries.OnDemandQuery({
  name: 'PreprintReviews.getPublishedPreprintReview.Query',
  inputSchema: Input,
  createFilter,
  query,
})
