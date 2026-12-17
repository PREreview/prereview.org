import { Array, Data, Match, Option, Result, Struct } from 'effect'
import type { LanguageCode } from 'iso-639-1'
import type { OrcidId } from '../../../types/OrcidId.ts'
import type { TopicId } from '../../../types/Topic.ts'
import { type Uuid, UuidSchema } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import type { IndeterminatePreprintId } from '../../Preprints/index.ts'
import type { PublishedPreprintReview } from '../GetPublishedPreprintReview/index.ts'

export type Input = Uuid

export interface DataForZenodoRecordDetails {
  readonly author: { readonly orcidId: OrcidId; readonly persona: 'public' | 'pseudonym' }
  readonly anonymousAuthors: number
  readonly clubId: Option.Option<Uuid>
  readonly language: LanguageCode
  readonly topics: ReadonlyArray<TopicId>
  readonly content: PublishedPreprintReview['content']
  readonly competingInterests: Events.UnpublishedPreprintReviewImported['competingInterests']
  readonly useOfAi: Events.UnpublishedPreprintReviewImported['useOfAi']
  readonly license: Events.UnpublishedPreprintReviewImported['license']
  readonly preprintId: IndeterminatePreprintId
}

export class UnknownPreprintReview extends Data.TaggedError('UnknownPreprintReview') {}

export class PublicationOfPreprintReviewWasNotRequested extends Data.TaggedError(
  'PublicationOfPreprintReviewWasNotRequested',
) {}

export class PreprintReviewHasNotBeenCategorized extends Data.TaggedError('PreprintReviewHasNotBeenCategorized') {}

export class PreprintReviewHasBeenPublished extends Data.TaggedError('PreprintReviewHasBeenPublished') {}

export type Error =
  | UnknownPreprintReview
  | PublicationOfPreprintReviewWasNotRequested
  | PreprintReviewHasNotBeenCategorized
  | PreprintReviewHasBeenPublished

export type Result = Result.Result<DataForZenodoRecordDetails, Error>

const createFilter = (preprintReviewId: Input) =>
  Events.EventFilter({
    types: [
      'UnpublishedPreprintReviewImported',
      'InvitationToAppearOnAPreprintReviewAddedToTheList',
      'PreprintReviewWasAddedToAClub',
      'PreprintReviewWasCategorized',
      'PreprintReviewWasRecategorized',
      'PublicationOfPreprintReviewWasRequested',
      'PreprintReviewWasPublished',
    ],
    predicates: { preprintReviewId },
  })

interface State {
  readonly imported: Option.Option<Events.UnpublishedPreprintReviewImported>
  readonly invitations: number
  readonly clubId: Option.Option<Uuid>
  readonly categories: Option.Option<{ readonly language: LanguageCode; readonly topics: ReadonlyArray<TopicId> }>
  readonly requested: boolean
  readonly published: boolean
}

const initialState: State = {
  imported: Option.none(),
  invitations: 0,
  clubId: Option.none(),
  categories: Option.none(),
  requested: false,
  published: false,
}

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result =>
  Result.gen(function* () {
    const state = Array.reduce(
      Array.filter(events, Events.matches(createFilter(input))),
      initialState,
      (state, event): State =>
        Match.valueTags(event, {
          UnpublishedPreprintReviewImported: imported => ({
            ...state,
            imported: Option.some(imported),
            clubId: Option.orElse(state.clubId, () => Option.fromUndefinedOr(imported.club)),
          }),
          InvitationToAppearOnAPreprintReviewAddedToTheList: () => ({ ...state, invitations: state.invitations + 1 }),
          PreprintReviewWasAddedToAClub: ({ clubId }) => ({ ...state, clubId: Option.some(clubId) }),
          PreprintReviewWasCategorized: ({ language, topics }) => ({
            ...state,
            categories: Option.some({ language, topics }),
          }),
          PreprintReviewWasRecategorized: recategorized => ({
            ...state,
            categories: Option.map(state.categories, categories => ({
              language: recategorized.language ?? categories.language,
              topics: recategorized.topics ?? categories.topics,
            })),
          }),
          PublicationOfPreprintReviewWasRequested: () => ({ ...state, requested: true }),
          PreprintReviewWasPublished: () => ({ ...state, published: true }),
        }),
    )

    const imported = yield* Result.fromOption(state.imported, () => new UnknownPreprintReview())

    if (state.published) {
      return yield* Result.fail(new PreprintReviewHasBeenPublished())
    }

    if (!state.requested) {
      return yield* Result.fail(new PublicationOfPreprintReviewWasNotRequested())
    }

    const { language, topics } = yield* Result.fromOption(
      state.categories,
      () => new PreprintReviewHasNotBeenCategorized(),
    )

    return {
      author: { orcidId: imported.authorId, persona: imported.persona },
      anonymousAuthors: state.invitations,
      clubId: state.clubId,
      language,
      topics,
      content: Match.valueTags(imported.content, {
        Full: ({ text }) => ({ _tag: 'Full' as const, text }),
        Structured: content => ({ _tag: 'Structured' as const, questions: Struct.omit(content, ['_tag']) }),
      }),
      competingInterests: imported.competingInterests,
      useOfAi: imported.useOfAi,
      license: imported.license,
      preprintId: imported.preprintId,
    }
  })

export const Query = Queries.OnDemandQuery({
  name: 'PreprintReviews.getDataForZenodoRecordDetails.Query',
  inputSchema: UuidSchema,
  createFilter,
  query,
})
