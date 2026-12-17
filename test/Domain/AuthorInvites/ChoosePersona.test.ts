import { Option, Result } from 'effect'
import * as _ from '../../../src/Domain/AuthorInvites/ChoosePersona.ts'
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
  persona: 'public',
} satisfies _.Input

const inputWithDifferentReviewId = {
  ...input,
  reviewId: Uuid('17914f94-6e6c-4f9c-88eb-860522596169'),
} satisfies _.Input

const inputWithDifferentOrcidId = {
  ...input,
  orcidId: OrcidId('0000-0002-6109-0367'),
} satisfies _.Input

const inputWithDifferentPersona = {
  ...input,
  persona: 'pseudonym',
} satisfies _.Input

const invitationId = Uuid('aa39be59-6e33-4756-a4c9-109a152a6fc5')

const authorAdded = new Events.InvitationToAppearOnADatasetReviewAddedToTheList({
  datasetReviewId: input.reviewId,
  invitationId,
  contactDetails: Option.none(),
})

const inviteAccepted = new Events.AuthorInviteAccepted({
  invitationId,
  reviewId: input.reviewId,
  orcidId: input.orcidId,
  acceptedAt: Temporal.Now.instant(),
})

const personaChosen = new Events.PersonaForAReviewChosen({
  orcidId: input.orcidId,
  reviewId: input.reviewId,
  persona: input.persona,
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

const preprintReviewInputWithDifferentPersona = {
  ...preprintReviewInput,
  persona: 'pseudonym',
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

const importedAssignedToSomeoneElse = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: preprintReviewInput.reviewId,
  status: {
    _tag: 'Assigned',
    emailAddress: Option.some(EmailAddress('jcarberry@example.com')),
    orcidId: otherOrcidId,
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

const preprintReviewPersonaChosen = new Events.PersonaForAReviewChosen(preprintReviewInput)

const preprintReviewConfirmed = new Events.AuthorChoicesForAReviewConfirmed({
  reviewId: preprintReviewInput.reviewId,
  orcidId: preprintReviewInput.orcidId,
  confirmedAt: Temporal.Now.instant(),
})

test.each<[string, ReadonlyArray<Events.Event>, _.Input, Result.Result<Option.Option<Events.Event>, _.Error>]>([
  ['no events', [], input, Result.fail(new _.PersonaDoesNotNeedToBeChosen())],
  [
    'no matching review id',
    [authorAdded, inviteAccepted],
    inputWithDifferentReviewId,
    Result.fail(new _.PersonaDoesNotNeedToBeChosen()),
  ],
  [
    'no matching ORCID iD',
    [authorAdded, inviteAccepted],
    inputWithDifferentOrcidId,
    Result.fail(new _.PersonaDoesNotNeedToBeChosen()),
  ],
  [
    'invitation accepted',
    [authorAdded, inviteAccepted],
    input,
    Result.succeed(Option.some(new Events.PersonaForAReviewChosen(input))),
  ],
  ['invitation not accepted', [authorAdded], input, Result.fail(new _.PersonaDoesNotNeedToBeChosen())],
  [
    'persona already chosen with same value',
    [authorAdded, inviteAccepted, personaChosen],
    input,
    Result.succeed(Option.none()),
  ],
  [
    'persona already chosen with different value',
    [authorAdded, inviteAccepted, personaChosen],
    inputWithDifferentPersona,
    Result.succeed(Option.some(new Events.PersonaForAReviewChosen(inputWithDifferentPersona))),
  ],
  [
    'choices confirmed',
    [authorAdded, inviteAccepted, personaChosen, confirmed],
    input,
    Result.fail(new _.PersonaCannotBeChanged()),
  ],
  [
    'choices confirmed with a persona',
    [authorAdded, inviteAccepted, confirmed],
    input,
    Result.fail(new _.PersonaCannotBeChanged()),
  ],
  ['started the review', [started, authorAdded, inviteAccepted], input, Result.fail(new _.PersonaCannotBeChanged())],
  [
    'someone else started the review',
    [startedDifferentOrcidId, authorAdded, inviteAccepted],
    input,
    Result.succeed(Option.some(new Events.PersonaForAReviewChosen(input))),
  ],
  [
    'imported the preprint review',
    [imported, authorAdded, inviteAccepted],
    input,
    Result.fail(new _.PersonaCannotBeChanged()),
  ],
  [
    'someone else imported the preprint review',
    [importedDifferentOrcidId, authorAdded, inviteAccepted],
    input,
    Result.succeed(Option.some(new Events.PersonaForAReviewChosen(input))),
  ],
  ['open invite imported', [importedOpen], preprintReviewInput, Result.fail(new _.PersonaDoesNotNeedToBeChosen())],
  [
    'open invite imported, then accepted',
    [importedOpen, preprintReviewInviteAccepted],
    preprintReviewInput,
    Result.succeed(Option.some(new Events.PersonaForAReviewChosen(preprintReviewInput))),
  ],
  [
    'assigned invite imported',
    [importedAssigned],
    preprintReviewInput,
    Result.succeed(Option.some(new Events.PersonaForAReviewChosen(preprintReviewInput))),
  ],
  [
    'assigned invite imported with the same persona',
    [importedAssignedWithPersona],
    preprintReviewInput,
    Result.succeed(Option.none()),
  ],
  [
    'assigned invite imported with a different persona',
    [importedAssignedWithPersona],
    preprintReviewInputWithDifferentPersona,
    Result.succeed(Option.some(new Events.PersonaForAReviewChosen(preprintReviewInputWithDifferentPersona))),
  ],
  [
    'assigned invite imported, then persona chosen',
    [importedAssignedWithPersona, new Events.PersonaForAReviewChosen(preprintReviewInputWithDifferentPersona)],
    preprintReviewInputWithDifferentPersona,
    Result.succeed(Option.none()),
  ],
  [
    'assigned invite imported, different ORCID iD',
    [importedAssignedToSomeoneElse],
    preprintReviewInput,
    Result.fail(new _.PersonaDoesNotNeedToBeChosen()),
  ],
  [
    'assigned invite imported, then confirmed',
    [importedAssigned, preprintReviewPersonaChosen, preprintReviewConfirmed],
    preprintReviewInput,
    Result.fail(new _.PersonaCannotBeChanged()),
  ],
  ['completed invite imported', [importedCompleted], preprintReviewInput, Result.fail(new _.PersonaCannotBeChanged())],
  [
    'author choices imported',
    [importedAssigned, authorChoicesImported],
    preprintReviewInput,
    Result.fail(new _.PersonaCannotBeChanged()),
  ],
])('%s', (_name, events, input, expected) => {
  const { foldState, decide } = _.ChoosePersona

  const state = foldState(events, input)

  const actual = decide(state, input)

  expect(actual).toStrictEqual(expected)
})
