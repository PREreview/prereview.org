import { Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/Prereviewers/ImportReviewOnAnOrcidRecord/Command.ts'
import { OrcidId, Uuid } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'

const now = Temporal.Now.instant()

const orcidId = OrcidId.OrcidId('0000-0002-1825-0097')
const reviewId = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const input = {
  orcidId,
  reviewId,
  putCode: 123,
  addedAt: Temporal.Instant.from('2025-08-18T09:53:44Z'),
} satisfies _.Input

const imported = new Events.ReviewOnAnOrcidRecordWasImported({
  orcidId,
  reviewId,
  putCode: 456,
  addedAt: Temporal.Instant.from('2025-08-18T09:53:44Z'),
})

const added = new Events.ReviewWasAddedToAnOrcidRecord({ orcidId, reviewId, putCode: 789, addedAt: now })

const removed = new Events.ReviewWasRemovedFromAnOrcidRecord({ orcidId, reviewId, removedAt: now })

const removedByThePrereviewer = new Events.PrereviewerRemovedAReviewFromTheirOrcidRecord({
  orcidId,
  reviewId,
  noticedAt: now,
})

const importedForADifferentReview = new Events.ReviewOnAnOrcidRecordWasImported({
  orcidId,
  reviewId: 1234,
  putCode: 1,
  addedAt: Temporal.Instant.from('2025-08-18T09:53:44Z'),
})

const importedToADifferentRecord = new Events.ReviewOnAnOrcidRecordWasImported({
  orcidId: OrcidId.OrcidId('0000-0002-6109-0367'),
  reviewId,
  putCode: 1,
  addedAt: Temporal.Instant.from('2025-08-18T09:53:44Z'),
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['no events', []],
  ['imported for a different review', [importedForADifferentReview]],
  ['imported to a different record', [importedToADifferentRecord]],
])('nothing known about the review on the record (%s)', (_case, events) => {
  it('imports it', () => {
    const { foldState, decide } = _.Command

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.succeed(Option.some(new Events.ReviewOnAnOrcidRecordWasImported(input))))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['imported', [imported]],
  ['added', [added]],
  ['removed', [added, removed]],
  ['removed by the PREreviewer', [added, removedByThePrereviewer]],
])('something already known about the review on the record (%s)', (_case, events) => {
  it('does nothing', () => {
    const { foldState, decide } = _.Command

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.succeed(Option.none()))
  })
})
