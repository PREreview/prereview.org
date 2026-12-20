import { Array, HashMap, HashSet, Match, Result } from 'effect'
import { OrcidId, type Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'

export type Input = typeof Input.Type

const Input = OrcidId.OrcidIdSchema

export interface ReviewsOnAnOrcidRecord {
  readonly onTheRecord: HashMap.HashMap<Uuid.Uuid | number, number>
  readonly removedByThePrereviewer: HashSet.HashSet<Uuid.Uuid | number>
}

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: [
      'ReviewOnAnOrcidRecordWasImported',
      'ReviewWasAddedToAnOrcidRecord',
      'ReviewWasRemovedFromAnOrcidRecord',
      'PrereviewerRemovedAReviewFromTheirOrcidRecord',
    ],
    predicates: { orcidId: input },
  })

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result.Result<ReviewsOnAnOrcidRecord> =>
  Result.succeed(
    Array.reduce(
      Array.filter(events, Events.matches(createFilter(input))),
      { onTheRecord: HashMap.empty(), removedByThePrereviewer: HashSet.empty() } satisfies ReviewsOnAnOrcidRecord,
      (state: ReviewsOnAnOrcidRecord, event): ReviewsOnAnOrcidRecord =>
        Match.valueTags(event, {
          ReviewOnAnOrcidRecordWasImported: ({ reviewId, putCode }) => ({
            onTheRecord: HashMap.set(state.onTheRecord, reviewId, putCode),
            removedByThePrereviewer: HashSet.remove(state.removedByThePrereviewer, reviewId),
          }),
          ReviewWasAddedToAnOrcidRecord: ({ reviewId, putCode }) => ({
            onTheRecord: HashMap.set(state.onTheRecord, reviewId, putCode),
            removedByThePrereviewer: HashSet.remove(state.removedByThePrereviewer, reviewId),
          }),
          ReviewWasRemovedFromAnOrcidRecord: ({ reviewId }) => ({
            ...state,
            onTheRecord: HashMap.remove(state.onTheRecord, reviewId),
          }),
          PrereviewerRemovedAReviewFromTheirOrcidRecord: ({ reviewId }) => ({
            onTheRecord: HashMap.remove(state.onTheRecord, reviewId),
            removedByThePrereviewer: HashSet.add(state.removedByThePrereviewer, reviewId),
          }),
        }),
    ),
  )

export const Query = Queries.OnDemandQuery({
  name: 'Prereviewers.getReviewsOnAnOrcidRecord.Query',
  inputSchema: Input,
  createFilter,
  query,
})
