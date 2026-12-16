import { Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/AddInvitationToAppearOnAPreprintReview/Command.ts'
import { BiorxivOrMedrxivPreprintId } from '../../../../src/Domain/Preprints/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi, EmailAddress, Name, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const input = {
  preprintReviewId: Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5'),
  invitationId: Uuid.Uuid('92361b42-ed3c-4b26-9315-dfd8bd4bdc36'),
  name: Name.Name('Josiah Carberry'),
  emailAddress: EmailAddress.EmailAddress('jcarberry@example.com'),
} satisfies _.Input

const otherReviewId = Uuid.Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59')

const imported = new Events.UnpublishedPreprintReviewImported({
  preprintReviewId: input.preprintReviewId,
  authorId: OrcidId.OrcidId('0000-0002-1825-0097'),
  persona: 'public',
  preprintId: new BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/abcde') }),
  license: 'CC-BY-4.0',
  useOfAi: { _tag: 'No' },
  competingInterests: { _tag: 'No' },
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
})

const added = new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
  preprintReviewId: input.preprintReviewId,
  invitationId: input.invitationId,
  contactDetails: Option.some({ name: input.name, emailAddress: input.emailAddress }),
})

const anotherInvitationAdded = new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
  ...added,
  invitationId: Uuid.Uuid('61cdf2dc-5ec2-403c-8a92-5e1c89c1d5e3'),
})

const requested = new Events.PublicationOfPreprintReviewWasRequested({
  preprintReviewId: input.preprintReviewId,
  requestedAt: Temporal.Instant.from('2026-12-16T14:00:00Z'),
})

const published = new Events.PreprintReviewWasPublished({
  preprintReviewId: input.preprintReviewId,
  publicationDate: Temporal.Instant.from('2026-12-16T14:10:00Z'),
})

const otherReviewImported = new Events.UnpublishedPreprintReviewImported({
  ...imported,
  preprintReviewId: otherReviewId,
})

const otherReviewRequested = new Events.PublicationOfPreprintReviewWasRequested({
  ...requested,
  preprintReviewId: otherReviewId,
})

test.each<[string, ReadonlyArray<Events.Event>, Result.Result<Option.Option<Events.Event>, _.Error>]>([
  ['no events', [], Result.fail(new _.PreprintReviewHasNotBeenImported())],
  ['another review imported', [otherReviewImported], Result.fail(new _.PreprintReviewHasNotBeenImported())],
  ['imported', [imported], Result.succeedSome(added)],
  ['imported, another invitation added', [imported, anotherInvitationAdded], Result.succeedSome(added)],
  [
    'imported, another review requested',
    [imported, otherReviewImported, otherReviewRequested],
    Result.succeedSome(added),
  ],
  ['imported, invitation already added', [imported, added], Result.succeedNone],
  ['publication requested', [imported, requested], Result.fail(new _.PreprintReviewIsBeingPublished())],
  ['published', [imported, requested, published], Result.fail(new _.PreprintReviewHasBeenPublished())],
])('%s', (_name, events, expected) => {
  const { foldState, decide } = _.Command

  const state = foldState(events, input)

  const actual = decide(state, input)

  expect(actual).toStrictEqual(expected)
})
