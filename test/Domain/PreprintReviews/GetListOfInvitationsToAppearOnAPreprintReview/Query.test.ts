import { Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/GetListOfInvitationsToAppearOnAPreprintReview/Query.ts'
import { BiorxivOrMedrxivPreprintId } from '../../../../src/Domain/Preprints/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi, EmailAddress, Name, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const input = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5') satisfies _.Input

const otherPreprintReviewId = Uuid.Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59')

const imported = new Events.UnpublishedPreprintReviewImported({
  preprintReviewId: input,
  authorId: OrcidId.OrcidId('0000-0002-1825-0097'),
  persona: 'public',
  preprintId: new BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/abcde') }),
  license: 'CC-BY-4.0',
  useOfAi: { _tag: 'No' },
  competingInterests: { _tag: 'No' },
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
})

const invitation1 = new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
  preprintReviewId: input,
  invitationId: Uuid.Uuid('4f8076fc-2219-49fc-be5f-6682ca7cc009'),
  contactDetails: Option.some({
    name: Name.Name('Jean-Baptiste Botul'),
    emailAddress: EmailAddress.EmailAddress('jbbotul@example.com'),
  }),
})

const invitation2 = new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
  preprintReviewId: input,
  invitationId: Uuid.Uuid('2bd76a3c-e4e7-4a52-9e6e-0a6d1a5d6f3b'),
  contactDetails: Option.some({
    name: Name.Name('Arne Saknussemm'),
    emailAddress: EmailAddress.EmailAddress('asaknussemm@example.com'),
  }),
})

const invitationWithoutContactDetails = new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
  ...invitation2,
  contactDetails: Option.none(),
})

const invitationForAnotherReview = new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
  ...invitation2,
  preprintReviewId: otherPreprintReviewId,
})

const details = (invitations: _.InvitationsToAppearDetails['invitations']): _.InvitationsToAppearDetails => ({
  author: { orcidId: imported.authorId, persona: imported.persona },
  preprintId: imported.preprintId,
  invitations,
})

test.each<[string, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', [], Result.fail(new _.UnknownPreprintReview())],
  [
    'another review',
    [new Events.UnpublishedPreprintReviewImported({ ...imported, preprintReviewId: otherPreprintReviewId })],
    Result.fail(new _.UnknownPreprintReview()),
  ],
  ['no invitations', [imported], Result.succeed(details([]))],
  [
    'invitations',
    [imported, invitation1, invitation2],
    Result.succeed(
      details([
        {
          invitationId: invitation1.invitationId,
          name: Name.Name('Jean-Baptiste Botul'),
          emailAddress: EmailAddress.EmailAddress('jbbotul@example.com'),
        },
        {
          invitationId: invitation2.invitationId,
          name: Name.Name('Arne Saknussemm'),
          emailAddress: EmailAddress.EmailAddress('asaknussemm@example.com'),
        },
      ]),
    ),
  ],
  [
    'an invitation without contact details',
    [imported, invitation1, invitationWithoutContactDetails],
    Result.succeed(
      details([
        {
          invitationId: invitation1.invitationId,
          name: Name.Name('Jean-Baptiste Botul'),
          emailAddress: EmailAddress.EmailAddress('jbbotul@example.com'),
        },
      ]),
    ),
  ],
  ['an invitation for another review', [imported, invitationForAnotherReview], Result.succeed(details([]))],
])('%s', (_name, events, expected) => {
  const { query } = _.Query

  const actual = query(events, input)

  expect(actual).toStrictEqual(expected)
})
