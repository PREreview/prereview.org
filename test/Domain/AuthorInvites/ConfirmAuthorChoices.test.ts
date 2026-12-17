import { Option, Result } from 'effect'
import * as _ from '../../../src/Domain/AuthorInvites/ConfirmAuthorChoices.ts'
import { DryadDatasetId } from '../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../src/Domain/Events/Events.ts'
import { BiorxivOrMedrxivPreprintId } from '../../../src/Domain/Preprints/index.ts'
import { html } from '../../../src/html.ts'
import { Doi } from '../../../src/types/Doi.ts'
import { EmailAddress } from '../../../src/types/EmailAddress.ts'
import { OrcidId } from '../../../src/types/OrcidId.ts'
import { Uuid } from '../../../src/types/Uuid.ts'
import { expect, test } from '../../vitest.ts'

const input = {
  reviewId: Uuid('4ecba4c3-f0f7-4631-8011-58e7a0a62e6a'),
  orcidId: OrcidId('0000-0002-1825-0097'),
  confirmedAt: Temporal.Now.instant(),
} satisfies _.Input

const inputWithDifferentReviewId = {
  ...input,
  reviewId: Uuid('17914f94-6e6c-4f9c-88eb-860522596169'),
} satisfies _.Input

const inputWithDifferentOrcidId = {
  ...input,
  orcidId: OrcidId('0000-0002-6109-0367'),
} satisfies _.Input

const invitationId = Uuid('aa39be59-6e33-4756-a4c9-109a152a6fc5')

const inviteAccepted = new Events.AuthorInviteAccepted({
  invitationId,
  reviewId: input.reviewId,
  orcidId: input.orcidId,
  acceptedAt: Temporal.Now.instant(),
})

const personaChosen = new Events.PersonaForAReviewChosen({
  orcidId: input.orcidId,
  reviewId: input.reviewId,
  persona: 'public',
})

const confirmed = new Events.AuthorChoicesForAReviewConfirmed({
  orcidId: input.orcidId,
  reviewId: input.reviewId,
  confirmedAt: Temporal.Now.instant(),
})

const started = new Events.DatasetReviewWasStarted({
  datasetReviewId: input.reviewId,
  authorId: input.orcidId,
  datasetId: new DryadDatasetId({ value: Doi('10.5061/dryad.12345') }),
})

const startedDifferentOrcidId = new Events.DatasetReviewWasStarted({
  datasetReviewId: input.reviewId,
  authorId: inputWithDifferentOrcidId.orcidId,
  datasetId: new DryadDatasetId({ value: Doi('10.5061/dryad.12345') }),
})

const imported = new Events.UnpublishedPreprintReviewImported({
  preprintReviewId: started.datasetReviewId,
  authorId: started.authorId,
  persona: 'public',
  preprintId: new BiorxivOrMedrxivPreprintId({ value: Doi('10.1101/abcde') }),
  license: 'CC-BY-4.0',
  useOfAi: { _tag: 'No' },
  competingInterests: { _tag: 'No' },
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
})

const importedDifferentOrcidId = new Events.UnpublishedPreprintReviewImported({
  ...imported,
  authorId: startedDifferentOrcidId.authorId,
})

const preprintReviewInput = {
  ...input,
  reviewId: 12345,
} satisfies _.Input

const otherOrcidId = OrcidId('0000-0002-6109-0367')

const importedOpen = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: preprintReviewInput.reviewId,
  status: { _tag: 'Open', emailAddress: Option.some(EmailAddress('jcarberry@example.com')) },
})

const importedAssigned = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: preprintReviewInput.reviewId,
  status: {
    _tag: 'Assigned',
    emailAddress: Option.some(EmailAddress('jcarberry@example.com')),
    orcidId: preprintReviewInput.orcidId,
  },
})

const importedAssignedWithPersona = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: preprintReviewInput.reviewId,
  status: {
    _tag: 'Assigned',
    emailAddress: Option.some(EmailAddress('jcarberry@example.com')),
    orcidId: preprintReviewInput.orcidId,
    persona: 'public',
  },
})

const importedAssignedToSomeoneElseWithPersona = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: preprintReviewInput.reviewId,
  status: {
    _tag: 'Assigned',
    emailAddress: Option.some(EmailAddress('jcarberry@example.com')),
    orcidId: otherOrcidId,
    persona: 'public',
  },
})

const importedCompleted = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: preprintReviewInput.reviewId,
  status: { _tag: 'Completed', orcidId: preprintReviewInput.orcidId },
})

const authorChoicesImported = new Events.AuthorChoicesForAReviewImported({
  reviewId: preprintReviewInput.reviewId,
  orcidId: preprintReviewInput.orcidId,
  persona: 'public',
  confirmedAt: Temporal.Now.instant(),
})

const preprintReviewInviteAccepted = new Events.AuthorInviteAccepted({
  invitationId,
  reviewId: preprintReviewInput.reviewId,
  orcidId: preprintReviewInput.orcidId,
  acceptedAt: Temporal.Now.instant(),
})

const preprintReviewPersonaChosen = new Events.PersonaForAReviewChosen({
  reviewId: preprintReviewInput.reviewId,
  orcidId: preprintReviewInput.orcidId,
  persona: 'pseudonym',
})

const preprintReviewConfirmed = new Events.AuthorChoicesForAReviewConfirmed(preprintReviewInput)

test.each<[string, ReadonlyArray<Events.Event>, _.Input, Result.Result<Option.Option<Events.Event>, _.Error>]>([
  ['no events', [], input, Result.fail(new _.ChoicesDoNotNeedToBeConfirmed())],
  ['invitation accepted', [inviteAccepted], input, Result.fail(new _.ChoicesDoNotNeedToBeConfirmed())],
  [
    'persona chosen',
    [inviteAccepted, personaChosen],
    input,
    Result.succeed(Option.some(new Events.AuthorChoicesForAReviewConfirmed(input))),
  ],
  [
    'no matching review id',
    [inviteAccepted, personaChosen],
    inputWithDifferentReviewId,
    Result.fail(new _.ChoicesDoNotNeedToBeConfirmed()),
  ],
  [
    'no matching ORCID iD',
    [inviteAccepted, personaChosen],
    inputWithDifferentOrcidId,
    Result.fail(new _.ChoicesDoNotNeedToBeConfirmed()),
  ],
  [
    'choices already confirmed',
    [inviteAccepted, personaChosen, confirmed],
    input,
    Result.fail(new _.ChoicesCannotBeChanged()),
  ],
  ['started the review', [started, inviteAccepted], input, Result.fail(new _.ChoicesCannotBeChanged())],
  [
    'someone else started the review',
    [startedDifferentOrcidId, inviteAccepted],
    input,
    Result.fail(new _.ChoicesDoNotNeedToBeConfirmed()),
  ],
  ['imported the preprint review', [imported, inviteAccepted], input, Result.fail(new _.ChoicesCannotBeChanged())],
  [
    'someone else imported the preprint review',
    [importedDifferentOrcidId, inviteAccepted],
    input,
    Result.fail(new _.ChoicesDoNotNeedToBeConfirmed()),
  ],
  ['open invite imported', [importedOpen], preprintReviewInput, Result.fail(new _.ChoicesDoNotNeedToBeConfirmed())],
  [
    'open invite imported, then accepted',
    [importedOpen, preprintReviewInviteAccepted],
    preprintReviewInput,
    Result.fail(new _.ChoicesDoNotNeedToBeConfirmed()),
  ],
  [
    'open invite imported, then accepted and persona chosen',
    [importedOpen, preprintReviewInviteAccepted, preprintReviewPersonaChosen],
    preprintReviewInput,
    Result.succeed(Option.some(new Events.AuthorChoicesForAReviewConfirmed(preprintReviewInput))),
  ],
  [
    'assigned invite imported',
    [importedAssigned],
    preprintReviewInput,
    Result.fail(new _.ChoicesDoNotNeedToBeConfirmed()),
  ],
  [
    'assigned invite imported with a persona',
    [importedAssignedWithPersona],
    preprintReviewInput,
    Result.succeed(Option.some(new Events.AuthorChoicesForAReviewConfirmed(preprintReviewInput))),
  ],
  [
    'assigned invite imported with a persona, different ORCID iD',
    [importedAssignedToSomeoneElseWithPersona],
    preprintReviewInput,
    Result.fail(new _.ChoicesDoNotNeedToBeConfirmed()),
  ],
  [
    'assigned invite imported, then persona chosen',
    [importedAssigned, preprintReviewPersonaChosen],
    preprintReviewInput,
    Result.succeed(Option.some(new Events.AuthorChoicesForAReviewConfirmed(preprintReviewInput))),
  ],
  [
    'assigned invite imported with a persona, then confirmed',
    [importedAssignedWithPersona, preprintReviewConfirmed],
    preprintReviewInput,
    Result.fail(new _.ChoicesCannotBeChanged()),
  ],
  ['completed invite imported', [importedCompleted], preprintReviewInput, Result.fail(new _.ChoicesCannotBeChanged())],
  [
    'author choices imported',
    [importedAssignedWithPersona, authorChoicesImported],
    preprintReviewInput,
    Result.fail(new _.ChoicesCannotBeChanged()),
  ],
])('%s', (_name, events, input, expected) => {
  const { foldState, decide } = _.ConfirmAuthorChoices

  const state = foldState(events, input)

  const actual = decide(state, input)

  expect(actual).toStrictEqual(expected)
})
