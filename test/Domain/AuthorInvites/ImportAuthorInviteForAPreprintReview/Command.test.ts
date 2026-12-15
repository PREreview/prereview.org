import { Option, Result } from 'effect'
import * as _ from '../../../../src/Domain/AuthorInvites/ImportAuthorInviteForAPreprintReview/Command.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import { EmailAddress } from '../../../../src/types/EmailAddress.ts'
import { OrcidId } from '../../../../src/types/OrcidId.ts'
import { Uuid } from '../../../../src/types/Uuid.ts'
import { expect, test } from '../../../vitest.ts'

const input = {
  invitationId: Uuid('92361b42-ed3c-4b26-9315-dfd8bd4bdc36'),
  preprintReviewId: 12345,
  status: {
    _tag: 'Assigned',
    emailAddress: Option.some(EmailAddress('jcarberry@example.com')),
    orcidId: OrcidId('0000-0002-1825-0097'),
    persona: 'public',
  },
} satisfies _.Input

const imported = new Events.AuthorInviteForAPreprintReviewImported(input)

const importedForAnotherInvitation = new Events.AuthorInviteForAPreprintReviewImported({
  ...input,
  invitationId: Uuid('61cdf2dc-5ec2-403c-8a92-5e1c89c1d5e3'),
})

const importedForAnotherReview = new Events.AuthorInviteForAPreprintReviewImported({
  ...input,
  preprintReviewId: 54321,
})

const importedWithADifferentStatus = new Events.AuthorInviteForAPreprintReviewImported({
  ...input,
  status: { _tag: 'Completed', orcidId: input.status.orcidId },
})

const importedWithADifferentEmailAddress = new Events.AuthorInviteForAPreprintReviewImported({
  ...input,
  status: { ...input.status, emailAddress: Option.some(EmailAddress('josiah.carberry@example.com')) },
})

const importedWithoutAPersona = new Events.AuthorInviteForAPreprintReviewImported({
  ...input,
  status: {
    _tag: 'Assigned',
    emailAddress: input.status.emailAddress,
    orcidId: input.status.orcidId,
  },
})

test.each<[string, ReadonlyArray<Events.Event>, Result.Result<Option.Option<Events.Event>, _.Error>]>([
  ['not imported', [], Result.succeedSome(imported)],
  ['imported for another invitation', [importedForAnotherInvitation], Result.succeedSome(imported)],
  ['already imported', [imported], Result.succeedNone],
  [
    'already imported for another review',
    [importedForAnotherReview],
    Result.fail(new _.UnexpectedPreviousImport({ difference: 'preprintReviewId' })),
  ],
  [
    'already imported with a different status',
    [importedWithADifferentStatus],
    Result.fail(new _.UnexpectedPreviousImport({ difference: 'status' })),
  ],
  [
    'already imported with a different email address',
    [importedWithADifferentEmailAddress],
    Result.fail(new _.UnexpectedPreviousImport({ difference: 'status' })),
  ],
  [
    'already imported without a persona',
    [importedWithoutAPersona],
    Result.fail(new _.UnexpectedPreviousImport({ difference: 'status' })),
  ],
])('%s', (_name, events, expected) => {
  const { foldState, decide } = _.Command

  const state = foldState(events, input)

  const actual = decide(state, input)

  expect(actual).toStrictEqual(expected)
})
