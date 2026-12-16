import { Result } from 'effect'
import * as Events from '../../../src/Domain/Events/Events.ts'
import * as _ from '../../../src/Domain/PreprintReviews/HasAPrereviewerBeenNotifiedOfAReview.ts'
import { OrcidId, Uuid } from '../../../src/types/index.ts'
import { expect, test } from '../../vitest.ts'

const input = { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), prereviewId: 12345 } satisfies _.Input

const sent = new Events.EmailToNotifyPrereviewerOfAPrereviewWasSent({
  orcidId: input.orcidId,
  prereviewId: input.prereviewId,
  sentAt: Temporal.Now.instant(),
})

const sentDifferentOrcidId = new Events.EmailToNotifyPrereviewerOfAPrereviewWasSent({
  ...sent,
  orcidId: OrcidId.OrcidId('0000-0002-6109-0367'),
})

const sentDifferentPrereviewId = new Events.EmailToNotifyPrereviewerOfAPrereviewWasSent({
  ...sent,
  prereviewId: 67890,
})

const uuidInput = {
  orcidId: OrcidId.OrcidId('0000-0002-1825-0097'),
  prereviewId: Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5'),
} satisfies _.Input

const sentForAUuid = new Events.EmailToNotifyPrereviewerOfAPrereviewWasSent({
  ...sent,
  prereviewId: uuidInput.prereviewId,
})

test.each<[string, _.Input, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', input, [], false],
  ['email sent', input, [sent], true],
  ['email sent, different ORCID iD', input, [sentDifferentOrcidId], false],
  ['email sent, different prereview ID', input, [sentDifferentPrereviewId], false],
  ['email sent for a prereview with a UUID', uuidInput, [sentForAUuid], true],
  ['email sent for a prereview with a UUID, asked about a number', input, [sentForAUuid], false],
  ['email sent for a prereview with a number, asked about a UUID', uuidInput, [sent], false],
])('%s', (_name, input, events, expected) => {
  const { query } = _.HasAPrereviewerBeenNotifiedOfAReview

  const actual = query(events, input)

  expect(actual).toStrictEqual(Result.succeed(expected))
})
