import { Array, Filter, Match, Option, Result, Schema, Struct } from 'effect'
import type { OrcidId } from '../../../types/OrcidId.ts'
import { type Uuid, UuidSchema } from '../../../types/Uuid.ts'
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

const Input = Schema.Union([UuidSchema, Schema.Number])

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

const createFilter = (id: Input) => (typeof id === 'number' ? createImportedFilter(id) : createUuidFilter(id))

const createImportedFilter = (id: number) =>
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

const createUuidFilter = (id: Uuid) =>
  Events.EventFilter([
    {
      types: [
        'UnpublishedPreprintReviewImported',
        'InvitationToAppearOnAPreprintReviewAddedToTheList',
        'PreprintReviewWasCategorized',
        'PreprintReviewWasRecategorized',
        'PreprintReviewWasAssignedADoi',
        'PreprintReviewWasPublished',
        'PreprintReviewWasAddedToAClub',
        'PreprintReviewWasWithdrawn',
      ],
      predicates: { preprintReviewId: id },
    },
    {
      types: ['PersonaForAReviewChosen', 'AuthorChoicesForAReviewConfirmed', 'AuthorInviteAccepted'],
      predicates: { reviewId: id },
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
  typeof input === 'number' ? queryImported(events, input) : queryUuid(events, input)

const queryImported = (
  events: ReadonlyArray<Events.Event>,
  input: number,
): Result.Result<PublishedPreprintReviewDetails, Error> =>
  Result.gen(function* () {
    const filteredEvents = Array.filter(events, Events.matches(createImportedFilter(input)))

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

interface UuidState {
  readonly imported: Option.Option<Events.UnpublishedPreprintReviewImported>
  readonly categorized: Option.Option<Pick<Events.PreprintReviewWasCategorized, 'language' | 'topics'>>
  readonly doi: Option.Option<Events.PreprintReviewWasAssignedADoi['doi']>
  readonly publicationDate: Option.Option<Events.PreprintReviewWasPublished['publicationDate']>
  readonly clubId: Option.Option<Uuid>
  readonly invitations: ReadonlyArray<Uuid>
  readonly acceptedBy: Readonly<Record<Uuid, OrcidId>>
  readonly authorChoices: ReadonlyArray<{ orcidId: OrcidId; persona: 'public' | 'pseudonym' }>
  readonly personas: Readonly<Record<OrcidId, 'public' | 'pseudonym'>>
}

const initialUuidState: UuidState = {
  imported: Option.none(),
  categorized: Option.none(),
  doi: Option.none(),
  publicationDate: Option.none(),
  clubId: Option.none(),
  invitations: [],
  acceptedBy: {},
  authorChoices: [],
  personas: {},
}

// Each invitation is someone else until it's accepted; after that, it's whoever accepted it, unless they're already
// named. So invitations accepted by the author, or several accepted by the same person, don't add anyone.
const countAnonymousAuthors = (state: UuidState, named: ReadonlyArray<{ readonly orcidId: OrcidId }>): number => {
  const namedOrcidIds = Array.map(named, Struct.get('orcidId'))
  const openInvitations = Array.filter(state.invitations, invitationId => state.acceptedBy[invitationId] === undefined)
  const acceptedByUnnamedPeople = Array.dedupe(
    Array.filter(
      Array.filterMap(
        state.invitations,
        Filter.fromPredicateOption(invitationId => Option.fromUndefinedOr(state.acceptedBy[invitationId])),
      ),
      orcidId => !Array.contains(namedOrcidIds, orcidId),
    ),
  )

  return Array.length(openInvitations) + Array.length(acceptedByUnnamedPeople)
}

const queryUuid = (
  events: ReadonlyArray<Events.Event>,
  input: Uuid,
): Result.Result<PublishedPreprintReviewDetails, Error> =>
  Result.gen(function* () {
    const filteredEvents = Array.filter(events, Events.matches(createUuidFilter(input)))

    if (Array.some(filteredEvents, event => event._tag === 'PreprintReviewWasWithdrawn')) {
      return yield* Result.fail(new PrereviewWasRemoved())
    }

    const state = Array.reduce(filteredEvents, initialUuidState, (state, event): UuidState =>
      Match.valueTags(event, {
        UnpublishedPreprintReviewImported: imported => ({
          ...state,
          imported: Option.some(imported),
          clubId: Option.orElse(state.clubId, () => Option.fromUndefinedOr(imported.club)),
        }),
        InvitationToAppearOnAPreprintReviewAddedToTheList: ({ invitationId }) => ({
          ...state,
          invitations: Array.append(state.invitations, invitationId),
        }),
        AuthorInviteAccepted: ({ invitationId, orcidId }) => ({
          ...state,
          acceptedBy: { ...state.acceptedBy, [invitationId]: orcidId },
        }),
        PreprintReviewWasAddedToAClub: ({ clubId }) => ({ ...state, clubId: Option.some(clubId) }),
        PreprintReviewWasWithdrawn: () => state,
        PreprintReviewWasCategorized: categorized => ({ ...state, categorized: Option.some(categorized) }),
        PreprintReviewWasRecategorized: recategorized => ({
          ...state,
          categorized: Option.map(state.categorized, categorized => ({
            language: recategorized.language ?? categorized.language,
            topics: recategorized.topics ?? categorized.topics,
          })),
        }),
        PreprintReviewWasAssignedADoi: ({ doi }) => ({ ...state, doi: Option.some(doi) }),
        PreprintReviewWasPublished: ({ publicationDate }) => ({
          ...state,
          publicationDate: Option.some(publicationDate),
        }),
        PersonaForAReviewChosen: ({ orcidId, persona }) => ({
          ...state,
          personas: { ...state.personas, [orcidId]: persona },
        }),
        AuthorChoicesForAReviewConfirmed: ({ orcidId }) => {
          const persona = state.personas[orcidId]

          if (persona === undefined) {
            return state
          }

          return { ...state, authorChoices: Array.append(state.authorChoices, { orcidId, persona }) }
        },
      }),
    )

    const publicationDate = yield* Result.fromOption(state.publicationDate, () => new PrereviewIsNotFound())
    const imported = yield* Result.fromOption(
      state.imported,
      () => new PrereviewIsUnavailable({ cause: 'not imported' }),
    )
    const categorized = yield* Result.fromOption(
      state.categorized,
      () => new PrereviewIsUnavailable({ cause: 'not categorized' }),
    )
    const doi = yield* Result.fromOption(state.doi, () => new PrereviewIsUnavailable({ cause: 'no DOI' }))

    const content = Match.valueTags(imported.content, {
      Full: ({ text }) => ({ _tag: 'Full' as const, text }),
      Structured: content => ({ _tag: 'Structured' as const, questions: Struct.omit(content, ['_tag']) }),
    })

    const named = Array.prepend(state.authorChoices, { orcidId: imported.authorId, persona: imported.persona })

    return {
      authors: { named, anonymous: countAnonymousAuthors(state, named) },
      ...Option.match(state.clubId, { onNone: () => ({}), onSome: clubId => ({ clubId }) }),
      competingInterests: imported.competingInterests,
      doi,
      id: imported.preprintReviewId,
      language: categorized.language,
      license: imported.license,
      live: false,
      preprintId: imported.preprintId,
      published: publicationDate,
      content,
      topics: categorized.topics,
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
