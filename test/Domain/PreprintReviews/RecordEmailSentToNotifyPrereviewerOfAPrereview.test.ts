import * as Events from '../../../src/Domain/Events/Events.ts'
import * as _ from '../../../src/Domain/PreprintReviews/RecordEmailSentToNotifyPrereviewerOfAPrereview.ts'
import { OrcidId } from '../../../src/types/OrcidId.ts'
import { Uuid } from '../../../src/types/Uuid.ts'
import { expect, test } from '../../vitest.ts'

const input = {
  orcidId: OrcidId('0000-0002-1825-0097'),
  prereviewId: 123,
  sentAt: Temporal.Now.instant(),
} satisfies _.Input

test.each([
  ['a number', 123],
  ['a UUID', Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')],
])('RecordEmailSentToNotifyPrereviewerOfAPrereview (%s)', (_name, prereviewId) => {
  const { decide } = _.RecordEmailSentToNotifyPrereviewerOfAPrereview

  const actual = decide({ ...input, prereviewId })

  expect(actual).toStrictEqual(
    new Events.EmailToNotifyPrereviewerOfAPrereviewWasSent({
      orcidId: input.orcidId,
      prereviewId,
      sentAt: input.sentAt,
    }),
  )
})
