import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Commands/RecordFailureToCategorizeReviewRequest.ts'
import { Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const input = {
  failedAt: Temporal.Now.instant(),
  failureMessage: 'Something went wrong',
  reviewRequestId: Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753'),
} satisfies _.Input

test('RecordFailureToCategorizeReviewRequest', () => {
  const { decide } = _.RecordFailureToCategorizeReviewRequest

  const actual = decide(input)

  expect(actual).toStrictEqual(
    new Events.FailedToCategorizeAReviewRequest({
      failedAt: input.failedAt,
      failureMessage: input.failureMessage,
      reviewRequestId: input.reviewRequestId,
    }),
  )
})
