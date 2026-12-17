import { Option, Result } from 'effect'
import * as _ from '../../../src/Domain/AuthorInvites/GetPersonaChoice.ts'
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
  reviewId: Uuid('2c4981b5-ec9e-4535-88eb-3623e30b8ab9'),
  orcidId: OrcidId('0000-0002-1825-0097'),
} satisfies _.Input

const inputDifferentReviewId = {
  ...input,
  reviewId: Uuid('ab10ab48-d3bf-4120-a517-49bdcb76d727'),
} satisfies _.Input

const inputDifferentOrcidId = {
  ...input,
  orcidId: OrcidId('0000-0002-6109-0367'),
} satisfies _.Input

const invitationId = Uuid('92361b42-ed3c-4b26-9315-dfd8bd4bdc36')

const started = new Events.DatasetReviewWasStarted({
  datasetReviewId: input.reviewId,
  authorId: input.orcidId,
  datasetId: new DryadDatasetId({ value: Doi('10.5061/dryad.12345') }),
})

const startedDifferentOrcidId = new Events.DatasetReviewWasStarted({
  datasetReviewId: input.reviewId,
  authorId: inputDifferentOrcidId.orcidId,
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

const added = new Events.InvitationToAppearOnADatasetReviewAddedToTheList({
  datasetReviewId: input.reviewId,
  invitationId,
  contactDetails: Option.none(),
})

const accepted = new Events.AuthorInviteAccepted({
  invitationId,
  reviewId: input.reviewId,
  orcidId: input.orcidId,
  acceptedAt: Temporal.Now.instant(),
})

const persona = new Events.PersonaForAReviewChosen({
  reviewId: input.reviewId,
  orcidId: input.orcidId,
  persona: 'public',
})

const personaChanged = new Events.PersonaForAReviewChosen({
  reviewId: input.reviewId,
  orcidId: input.orcidId,
  persona: 'pseudonym',
})

const confirmed = new Events.AuthorChoicesForAReviewConfirmed({
  reviewId: input.reviewId,
  orcidId: input.orcidId,
  confirmedAt: Temporal.Now.instant(),
})

const preprintReviewInput = {
  reviewId: 12345,
  orcidId: OrcidId('0000-0002-1825-0097'),
} satisfies _.Input

const otherOrcidId = OrcidId('0000-0002-6109-0367')

const importedOpen = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: preprintReviewInput.reviewId,
  status: { _tag: 'Open', emailAddress: Option.some(EmailAddress('jcarberry@example.com')) },
})

const importedDeclined = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: preprintReviewInput.reviewId,
  status: { _tag: 'Declined' },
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
    persona: 'pseudonym',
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

const importedAssignedOnAnotherReview = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: 54321,
  status: {
    _tag: 'Assigned',
    emailAddress: Option.some(EmailAddress('jcarberry@example.com')),
    orcidId: preprintReviewInput.orcidId,
  },
})

const importedCompleted = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: preprintReviewInput.reviewId,
  status: { _tag: 'Completed', orcidId: preprintReviewInput.orcidId },
})

const importedCompletedBySomeoneElse = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: preprintReviewInput.reviewId,
  status: { _tag: 'Completed', orcidId: otherOrcidId },
})

const authorChoicesImported = new Events.AuthorChoicesForAReviewImported({
  reviewId: preprintReviewInput.reviewId,
  orcidId: preprintReviewInput.orcidId,
  persona: 'public',
  confirmedAt: Temporal.Now.instant(),
})

const authorChoicesImportedForSomeoneElse = new Events.AuthorChoicesForAReviewImported({
  reviewId: preprintReviewInput.reviewId,
  orcidId: otherOrcidId,
  persona: 'public',
  confirmedAt: Temporal.Now.instant(),
})

const authorChoicesImportedOnAnotherReview = new Events.AuthorChoicesForAReviewImported({
  reviewId: 54321,
  orcidId: preprintReviewInput.orcidId,
  persona: 'public',
  confirmedAt: Temporal.Now.instant(),
})

const preprintReviewAccepted = new Events.AuthorInviteAccepted({
  invitationId,
  reviewId: preprintReviewInput.reviewId,
  orcidId: preprintReviewInput.orcidId,
  acceptedAt: Temporal.Now.instant(),
})

const preprintReviewPersona = new Events.PersonaForAReviewChosen({
  reviewId: preprintReviewInput.reviewId,
  orcidId: preprintReviewInput.orcidId,
  persona: 'public',
})

const preprintReviewConfirmed = new Events.AuthorChoicesForAReviewConfirmed({
  reviewId: preprintReviewInput.reviewId,
  orcidId: preprintReviewInput.orcidId,
  confirmedAt: Temporal.Now.instant(),
})

test.each<[string, _.Input, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', input, [], Result.fail(new _.PrereviewerIsNotListedOnTheReview())],
  ['not accepted an invite', input, [added], Result.fail(new _.PrereviewerIsNotListedOnTheReview())],
  ['accepted an invite', input, [added, accepted], Result.succeed(Option.none())],
  [
    'accepted an invite, different review ID',
    inputDifferentReviewId,
    [added, accepted],
    Result.fail(new _.PrereviewerIsNotListedOnTheReview()),
  ],
  [
    'accepted an invite, different ORCID iD',
    inputDifferentOrcidId,
    [added, accepted],
    Result.fail(new _.PrereviewerIsNotListedOnTheReview()),
  ],
  ['started the review', input, [started, added, accepted], Result.fail(new _.PersonaCannotBeChanged())],
  [
    'different ORCID iD started the review',
    input,
    [startedDifferentOrcidId, added, accepted],
    Result.succeed(Option.none()),
  ],
  ['imported the preprint review', input, [imported, added, accepted], Result.fail(new _.PersonaCannotBeChanged())],
  [
    'different ORCID iD imported the preprint review',
    input,
    [importedDifferentOrcidId, added, accepted],
    Result.succeed(Option.none()),
  ],
  ['persona chosen', input, [added, accepted, persona], Result.succeed(Option.some(persona.persona))],
  [
    'persona changed',
    input,
    [added, accepted, persona, personaChanged],
    Result.succeed(Option.some(personaChanged.persona)),
  ],
  ['details confirmed', input, [added, accepted, persona, confirmed], Result.fail(new _.PersonaCannotBeChanged())],
  ['open invite imported', preprintReviewInput, [importedOpen], Result.fail(new _.PrereviewerIsNotListedOnTheReview())],
  [
    'declined invite imported',
    preprintReviewInput,
    [importedDeclined],
    Result.fail(new _.PrereviewerIsNotListedOnTheReview()),
  ],
  ['assigned invite imported', preprintReviewInput, [importedAssigned], Result.succeed(Option.none())],
  [
    'assigned invite imported with a persona',
    preprintReviewInput,
    [importedAssignedWithPersona],
    Result.succeed(Option.some('pseudonym')),
  ],
  [
    'assigned invite imported, different ORCID iD',
    preprintReviewInput,
    [importedAssignedToSomeoneElse],
    Result.fail(new _.PrereviewerIsNotListedOnTheReview()),
  ],
  [
    'assigned invite imported, different review ID',
    preprintReviewInput,
    [importedAssignedOnAnotherReview],
    Result.fail(new _.PrereviewerIsNotListedOnTheReview()),
  ],
  ['completed invite imported', preprintReviewInput, [importedCompleted], Result.fail(new _.PersonaCannotBeChanged())],
  [
    'completed invite imported, different ORCID iD',
    preprintReviewInput,
    [importedCompletedBySomeoneElse],
    Result.fail(new _.PrereviewerIsNotListedOnTheReview()),
  ],
  [
    'author choices imported',
    preprintReviewInput,
    [authorChoicesImported],
    Result.fail(new _.PersonaCannotBeChanged()),
  ],
  [
    'author choices imported, different ORCID iD',
    preprintReviewInput,
    [authorChoicesImportedForSomeoneElse],
    Result.fail(new _.PrereviewerIsNotListedOnTheReview()),
  ],
  [
    'author choices imported, different review ID',
    preprintReviewInput,
    [authorChoicesImportedOnAnotherReview],
    Result.fail(new _.PrereviewerIsNotListedOnTheReview()),
  ],
  [
    'assigned invite imported, then author choices imported',
    preprintReviewInput,
    [importedAssigned, authorChoicesImported],
    Result.fail(new _.PersonaCannotBeChanged()),
  ],
  [
    'open invite imported, then accepted',
    preprintReviewInput,
    [importedOpen, preprintReviewAccepted],
    Result.succeed(Option.none()),
  ],
  [
    'open invite imported, then accepted and persona chosen',
    preprintReviewInput,
    [importedOpen, preprintReviewAccepted, preprintReviewPersona],
    Result.succeed(Option.some(preprintReviewPersona.persona)),
  ],
  [
    'assigned invite imported with a persona, then persona changed',
    preprintReviewInput,
    [importedAssignedWithPersona, preprintReviewPersona],
    Result.succeed(Option.some(preprintReviewPersona.persona)),
  ],
  [
    'assigned invite imported, then confirmed',
    preprintReviewInput,
    [importedAssigned, preprintReviewPersona, preprintReviewConfirmed],
    Result.fail(new _.PersonaCannotBeChanged()),
  ],
])('%s', (_name, input, events, expected) => {
  const { query } = _.GetPersonaChoice

  const actual = query(events, input)

  expect(actual).toStrictEqual(expected)
})
