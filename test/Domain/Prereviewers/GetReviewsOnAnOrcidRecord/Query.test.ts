import { HashMap, HashSet, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/Prereviewers/GetReviewsOnAnOrcidRecord/Query.ts'
import { OrcidId, Uuid } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'

const now = Temporal.Now.instant()

const orcidId = OrcidId.OrcidId('0000-0002-1825-0097')
const otherOrcidId = OrcidId.OrcidId('0000-0002-6109-0367')
const review1 = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')
const review2 = 1234
const review3 = Uuid.Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59')

const added = (reviewId: Uuid.Uuid | number, putCode: number, on = orcidId) =>
  new Events.ReviewWasAddedToAnOrcidRecord({ orcidId: on, reviewId, putCode, addedAt: now })

const imported = (reviewId: Uuid.Uuid | number, putCode: number, on = orcidId) =>
  new Events.ReviewOnAnOrcidRecordWasImported({ orcidId: on, reviewId, putCode, addedAt: now })

const removed = (reviewId: Uuid.Uuid | number, on = orcidId) =>
  new Events.ReviewWasRemovedFromAnOrcidRecord({ orcidId: on, reviewId, removedAt: now })

const removedByThePrereviewer = (reviewId: Uuid.Uuid | number, on = orcidId) =>
  new Events.PrereviewerRemovedAReviewFromTheirOrcidRecord({ orcidId: on, reviewId, noticedAt: now })

describe('Query', () => {
  it.each<[string, ReadonlyArray<Events.Event>, _.ReviewsOnAnOrcidRecord]>([
    ['no events', [], { onTheRecord: HashMap.empty(), removedByThePrereviewer: HashSet.empty() }],
    [
      'reviews added',
      [added(review1, 1), added(review2, 2)],
      { onTheRecord: HashMap.make([review1, 1], [review2, 2]), removedByThePrereviewer: HashSet.empty() },
    ],
    [
      'reviews imported',
      [imported(review1, 1), added(review2, 2)],
      { onTheRecord: HashMap.make([review1, 1], [review2, 2]), removedByThePrereviewer: HashSet.empty() },
    ],
    [
      'a review imported then removed by the PREreviewer',
      [imported(review1, 1), removedByThePrereviewer(review1)],
      { onTheRecord: HashMap.empty(), removedByThePrereviewer: HashSet.make(review1) },
    ],
    [
      'a review added then removed',
      [added(review1, 1), added(review2, 2), removed(review1)],
      { onTheRecord: HashMap.make([review2, 2]), removedByThePrereviewer: HashSet.empty() },
    ],
    [
      'a review removed then added again',
      [added(review1, 1), removed(review1), added(review1, 3)],
      { onTheRecord: HashMap.make([review1, 3]), removedByThePrereviewer: HashSet.empty() },
    ],
    [
      'a review removed by the PREreviewer',
      [added(review1, 1), added(review3, 3), removedByThePrereviewer(review1)],
      { onTheRecord: HashMap.make([review3, 3]), removedByThePrereviewer: HashSet.make(review1) },
    ],
    [
      'reviews on a different record',
      [added(review1, 1, otherOrcidId), removedByThePrereviewer(review1, otherOrcidId), added(review2, 2)],
      { onTheRecord: HashMap.make([review2, 2]), removedByThePrereviewer: HashSet.empty() },
    ],
  ])('with %s', (_case, events, expected) => {
    const actual = _.Query.query(events, orcidId)

    expect(actual).toStrictEqual(Result.succeed(expected))
  })
})
