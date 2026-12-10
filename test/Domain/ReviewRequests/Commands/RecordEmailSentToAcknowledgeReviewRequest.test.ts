import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Commands/RecordEmailSentToAcknowledgeReviewRequest.ts'
import { Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const input = {
  sentAt: Temporal.Now.instant(),
  reviewRequestId: Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753'),
} satisfies _.Input

test('RecordEmailSentToAcknowledgeReviewRequest', () => {
  const { decide } = _.RecordEmailSentToAcknowledgeReviewRequest

  const actual = decide(input)

  expect(actual).toStrictEqual(
    new Events.EmailToAcknowledgeAReviewRequestWasSent({
      sentAt: input.sentAt,
      reviewRequestId: input.reviewRequestId,
    }),
  )
})
