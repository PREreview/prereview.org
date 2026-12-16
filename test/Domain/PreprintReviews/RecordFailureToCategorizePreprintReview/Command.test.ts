import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/RecordFailureToCategorizePreprintReview/Command.ts'
import { Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

test('RecordFailureToCategorizePreprintReview', () => {
  const input = {
    failedAt: Temporal.Instant.from('2026-12-16T15:00:00Z'),
    failureMessage: 'Unable to detect a language',
    preprintReviewId: Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5'),
  } satisfies _.Input

  const actual = _.Command.decide(input)

  expect(actual).toStrictEqual(new Events.FailedToCategorizeAPreprintReview(input))
})
