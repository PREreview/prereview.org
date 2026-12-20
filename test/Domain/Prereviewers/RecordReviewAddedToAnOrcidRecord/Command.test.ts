import { Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/Prereviewers/RecordReviewAddedToAnOrcidRecord/Command.ts'
import { OrcidId, Uuid } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'

const now = Temporal.Now.instant()

const orcidId = OrcidId.OrcidId('0000-0002-1825-0097')
const reviewId = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const input = { orcidId, reviewId, putCode: 123, addedAt: now } satisfies _.Input

const added = new Events.ReviewWasAddedToAnOrcidRecord({
  orcidId,
  reviewId,
  putCode: 123,
  addedAt: now.subtract({ hours: 3 }),
})

const addedWithADifferentPutCode = new Events.ReviewWasAddedToAnOrcidRecord({
  orcidId,
  reviewId,
  putCode: 456,
  addedAt: now.subtract({ hours: 3 }),
})

const imported = new Events.ReviewOnAnOrcidRecordWasImported({
  orcidId,
  reviewId,
  putCode: 123,
  addedAt: Temporal.Instant.from('2025-08-18T09:53:44Z'),
})

const importedWithADifferentPutCode = new Events.ReviewOnAnOrcidRecordWasImported({
  orcidId,
  reviewId,
  putCode: 456,
  addedAt: Temporal.Instant.from('2025-08-18T09:53:44Z'),
})

const removed = new Events.ReviewWasRemovedFromAnOrcidRecord({
  orcidId,
  reviewId,
  removedAt: now.subtract({ hours: 2 }),
})

const removedByThePrereviewer = new Events.PrereviewerRemovedAReviewFromTheirOrcidRecord({
  orcidId,
  reviewId,
  noticedAt: now.subtract({ hours: 2 }),
})

const addedForADifferentReview = new Events.ReviewWasAddedToAnOrcidRecord({
  orcidId,
  reviewId: 1234,
  putCode: 123,
  addedAt: now.subtract({ hours: 3 }),
})

const addedToADifferentRecord = new Events.ReviewWasAddedToAnOrcidRecord({
  orcidId: OrcidId.OrcidId('0000-0002-6109-0367'),
  reviewId,
  putCode: 123,
  addedAt: now.subtract({ hours: 3 }),
})

const removedByADifferentPrereviewer = new Events.PrereviewerRemovedAReviewFromTheirOrcidRecord({
  orcidId: OrcidId.OrcidId('0000-0002-6109-0367'),
  reviewId,
  noticedAt: now.subtract({ hours: 2 }),
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['no events', []],
  ['removed', [added, removed]],
  ['added for a different review', [addedForADifferentReview]],
  ['added to a different record', [addedToADifferentRecord]],
  ['removed by a different PREreviewer', [addedToADifferentRecord, removedByADifferentPrereviewer]],
])('not on the record (%s)', (_case, events) => {
  it('records it as added', () => {
    const { foldState, decide } = _.Command

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.succeed(Option.some(new Events.ReviewWasAddedToAnOrcidRecord(input))))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['added', [added]],
  ['added again', [added, removed, added]],
  ['imported', [imported]],
])('already on the record (%s)', (_case, events) => {
  it('does nothing', () => {
    const { foldState, decide } = _.Command

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.succeed(Option.none()))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['added with a different put-code', [addedWithADifferentPutCode]],
  ['added again with a different put-code', [added, removed, addedWithADifferentPutCode]],
  ['imported with a different put-code', [importedWithADifferentPutCode]],
])('already on the record with a different put-code (%s)', (_case, events) => {
  it('rejects it', () => {
    const { foldState, decide } = _.Command

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.fail(new _.ReviewIsAlreadyOnTheRecord()))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['removed by the PREreviewer', [added, removedByThePrereviewer]],
  ['removed by the PREreviewer after being added again', [added, removed, added, removedByThePrereviewer]],
])('removed by the PREreviewer (%s)', (_case, events) => {
  it('rejects it', () => {
    const { foldState, decide } = _.Command

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.fail(new _.ReviewWasRemovedByThePrereviewer()))
  })
})
