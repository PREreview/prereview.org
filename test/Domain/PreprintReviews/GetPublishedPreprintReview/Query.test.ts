import { Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/GetPublishedPreprintReview/Query.ts'
import {
  PrereviewIsNotFound,
  PrereviewIsUnavailable,
  PrereviewWasRemoved,
} from '../../../../src/Domain/PreprintReviews/index.ts'
import { BiorxivOrMedrxivPreprintId } from '../../../../src/Domain/Preprints/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi } from '../../../../src/types/Doi.ts'
import { EmailAddress } from '../../../../src/types/EmailAddress.ts'
import { Name } from '../../../../src/types/Name.ts'
import { NonEmptyString } from '../../../../src/types/NonEmptyString.ts'
import { OrcidId } from '../../../../src/types/OrcidId.ts'
import { Uuid } from '../../../../src/types/Uuid.ts'
import { expect, test } from '../../../vitest.ts'

const input = 12345 satisfies _.Input

const prereview = {
  authors: {
    named: [{ persona: 'public', orcidId: OrcidId('0000-0002-1825-0097') }],
    anonymous: 1,
  },
  doi: Doi('10.5281/zenodo.12345'),
  id: input,
  language: 'en',
  license: 'CC-BY-4.0',
  live: false,
  preprintId: new BiorxivOrMedrxivPreprintId({ value: Doi('10.1101/abcde') }),
  published: Temporal.Instant.from('2026-11-10T14:25:00Z'),
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
  competingInterests: { _tag: 'No' },
  topics: ['11251', '12030'],
  useOfAi: { _tag: 'No' },
} satisfies _.PublishedPreprintReviewDetails

const reviewImported = new Events.PreprintReviewImported({
  authors: [
    {
      _tag: 'PublicPersona',
      name: Option.none(),
      orcidId: prereview.authors.named[0].orcidId,
    },
  ],
  otherAuthors: prereview.authors.anonymous,
  doi: prereview.doi,
  id: prereview.id,
  license: prereview.license,
  published: prereview.published,
  preprint: prereview.preprintId,
  live: prereview.live,
  useOfAi: prereview.useOfAi,
  competingInterests: prereview.competingInterests,
  language: prereview.language,
  content: prereview.content,
  topics: prereview.topics,
})

const reviewImportedWithPlainDate = new Events.PreprintReviewImported({
  ...reviewImported,
  published: Temporal.PlainDate.from('2026-11-10'),
})

const authorListChanged = new Events.AuthorChoicesForAReviewImported({
  reviewId: input,
  orcidId: OrcidId('0000-0002-6109-0367'),
  persona: 'public',
  confirmedAt: Temporal.Now.instant(),
})

const updatedAuthors = {
  named: [
    { persona: 'public', orcidId: OrcidId('0000-0002-1825-0097') },
    { persona: 'public', orcidId: OrcidId('0000-0002-6109-0367') },
  ],
  anonymous: 0,
} satisfies _.PublishedPreprintReviewDetails['authors']

const invitedOrcidId = OrcidId('0000-0002-6109-0367')

const invitationId = Uuid('92361b42-ed3c-4b26-9315-dfd8bd4bdc36')

const personaChosen = new Events.PersonaForAReviewChosen({
  reviewId: input,
  orcidId: invitedOrcidId,
  persona: 'public',
})

const pseudonymPersonaChosen = new Events.PersonaForAReviewChosen({
  reviewId: input,
  orcidId: invitedOrcidId,
  persona: 'pseudonym',
})

const authorChoicesConfirmed = new Events.AuthorChoicesForAReviewConfirmed({
  reviewId: input,
  orcidId: invitedOrcidId,
  confirmedAt: Temporal.Now.instant(),
})

const otherReviewPersonaChosen = new Events.PersonaForAReviewChosen({ ...personaChosen, reviewId: 67890 })

const otherReviewAuthorChoicesConfirmed = new Events.AuthorChoicesForAReviewConfirmed({
  ...authorChoicesConfirmed,
  reviewId: 67890,
})

const assignedInviteWithPersonaImported = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: input,
  status: {
    _tag: 'Assigned',
    emailAddress: Option.some(EmailAddress('jcarberry@example.com')),
    orcidId: invitedOrcidId,
    persona: 'pseudonym',
  },
})

const reviewWithUnknownAuthorImported = new Events.PreprintReviewImported({
  ...reviewImported,
  authors: [{ _tag: 'Unknown', name: Option.some(Name('Somebody who is not a PREreviewer')) }],
  otherAuthors: 0,
})

const reviewWithNamedAndUnknownAuthorsImported = new Events.PreprintReviewImported({
  ...reviewImported,
  authors: [...reviewImported.authors, ...reviewWithUnknownAuthorImported.authors],
  otherAuthors: 0,
})

const reviewWithDeclarationsImported = new Events.PreprintReviewImported({
  ...reviewImported,
  competingInterests: { _tag: 'Yes', comment: NonEmptyString('A competing interest') },
  useOfAi: { _tag: 'Yes', comment: Option.some(NonEmptyString('A use of AI')) },
})

const structuredQuestions = {
  introductionMatches: { answer: 'yes', comment: Option.none() },
  methodsAppropriate: { answer: 'highly-appropriate', comment: Option.none() },
  conclusionsSupported: { answer: 'highly-supported', comment: Option.none() },
  dataPresentation: { answer: 'highly-appropriate-and-clear', comment: Option.none() },
  findingsNextSteps: { answer: 'very-clearly', comment: Option.none() },
  advancingKnowledge: { answer: 'highly', comment: Option.none() },
  languageEditing: { answer: 'no', comment: Option.none() },
  wouldRecommend: { answer: 'yes', comment: Option.none() },
  readyForAttention: { answer: 'yes-as-is', comment: Option.none() },
} satisfies Extract<_.PublishedPreprintReviewDetails['content'], { _tag: 'Structured' }>['questions']

const structuredReviewImported = new Events.PreprintReviewImported({
  ...reviewImported,
  content: { _tag: 'Structured', ...structuredQuestions },
})

const reviewWithPseudonymImported = new Events.PreprintReviewImported({
  ...reviewImported,
  authors: [{ _tag: 'PseudonymPersona', orcidId: OrcidId('0000-0002-6109-0367') }],
  otherAuthors: 0,
})

const pseudonymChosen = new Events.AuthorChoicesForAReviewImported({
  ...authorListChanged,
  persona: 'pseudonym',
})

const clubId = Uuid('4f8076fc-2219-49fc-be5f-6682ca7cc009')

const otherClubId = Uuid('998f32b4-ced9-49f8-8042-ce8fe41e62ec')

const reviewImportedInAClub = new Events.PreprintReviewImported({ ...reviewImported, club: clubId })

const addedToAClub = new Events.PreprintReviewWasAddedToAClub({ preprintReviewId: input, clubId })

const addedToAnotherClub = new Events.PreprintReviewWasAddedToAClub({ preprintReviewId: input, clubId: otherClubId })

const otherReviewAddedToAClub = new Events.PreprintReviewWasAddedToAClub({ preprintReviewId: 67890, clubId })

const withdrawn = new Events.PreprintReviewWasWithdrawn({
  preprintReviewId: input,
  withdrawnAt: Temporal.Instant.from('2026-12-03T12:00:00Z'),
  reason: 'requested-by-author',
})

const otherReviewWithdrawn = new Events.PreprintReviewWasWithdrawn({ ...withdrawn, preprintReviewId: 67890 })

const withdrawalImported = new Events.PreprintReviewWithdrawalImported({
  preprintReviewId: input,
  withdrawnAt: 'not available from import source',
  reason: { _tag: 'CodeOfConductViolation' },
})

const otherReviewWithdrawalImported = new Events.PreprintReviewWithdrawalImported({
  ...withdrawalImported,
  preprintReviewId: 67890,
})

const uuidInput = Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5') satisfies _.Input

const otherUuid = Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59')

const uuidPrereview = {
  authors: {
    named: [{ persona: 'public', orcidId: OrcidId('0000-0002-1825-0097') }],
    anonymous: 1,
  },
  doi: Doi('10.5281/zenodo.67890'),
  id: uuidInput,
  language: 'en',
  license: 'CC-BY-4.0',
  live: false,
  preprintId: new BiorxivOrMedrxivPreprintId({ value: Doi('10.1101/abcde') }),
  published: Temporal.Instant.from('2026-12-16T14:25:00Z'),
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
  competingInterests: { _tag: 'No' },
  topics: ['11251', '12030'],
  useOfAi: { _tag: 'No' },
} satisfies _.PublishedPreprintReviewDetails

const unpublishedReviewImported = new Events.UnpublishedPreprintReviewImported({
  preprintReviewId: uuidInput,
  authorId: uuidPrereview.authors.named[0].orcidId,
  persona: uuidPrereview.authors.named[0].persona,
  preprintId: uuidPrereview.preprintId,
  license: uuidPrereview.license,
  useOfAi: uuidPrereview.useOfAi,
  competingInterests: uuidPrereview.competingInterests,
  content: uuidPrereview.content,
})

const unpublishedReviewWithPseudonymImported = new Events.UnpublishedPreprintReviewImported({
  ...unpublishedReviewImported,
  persona: 'pseudonym',
})

const unpublishedReviewWithDeclarationsImported = new Events.UnpublishedPreprintReviewImported({
  ...unpublishedReviewImported,
  competingInterests: { _tag: 'Yes', comment: NonEmptyString('A competing interest') },
  useOfAi: { _tag: 'Yes', comment: Option.some(NonEmptyString('A use of AI')) },
})

const unpublishedStructuredReviewImported = new Events.UnpublishedPreprintReviewImported({
  ...unpublishedReviewImported,
  content: { _tag: 'Structured', ...structuredQuestions },
})

const unpublishedReviewInAClubImported = new Events.UnpublishedPreprintReviewImported({
  ...unpublishedReviewImported,
  club: clubId,
})

const categorized = new Events.PreprintReviewWasCategorized({
  preprintReviewId: uuidInput,
  language: uuidPrereview.language,
  topics: uuidPrereview.topics,
})

const recategorized = new Events.PreprintReviewWasRecategorized({
  preprintReviewId: uuidInput,
  language: 'pt',
  topics: ['10009'],
})

const recategorizedTopics = new Events.PreprintReviewWasRecategorized({
  preprintReviewId: uuidInput,
  topics: ['10009'],
})

const publicationRequested = new Events.PublicationOfPreprintReviewWasRequested({
  preprintReviewId: uuidInput,
  requestedAt: Temporal.Instant.from('2026-12-16T14:20:00Z'),
})

const zenodoRecordCreated = new Events.ZenodoRecordForPreprintReviewWasCreated({
  preprintReviewId: uuidInput,
  recordId: 67890,
})

const assignedADoi = new Events.PreprintReviewWasAssignedADoi({ preprintReviewId: uuidInput, doi: uuidPrereview.doi })

const zenodoRecordPublished = new Events.ZenodoRecordForPreprintReviewWasPublished({ preprintReviewId: uuidInput })

const published = new Events.PreprintReviewWasPublished({
  preprintReviewId: uuidInput,
  publicationDate: uuidPrereview.published,
})

const doiActivated = new Events.PreprintReviewDoiWasActivated({ preprintReviewId: uuidInput })

const uuidInvited = new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
  preprintReviewId: uuidInput,
  invitationId,
  contactDetails: Option.some({
    name: Name('Josiah Carberry'),
    emailAddress: EmailAddress('jcarberry@example.com'),
  }),
})

const otherUuidReviewInvited = new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
  ...uuidInvited,
  preprintReviewId: otherUuid,
})

const uuidReviewPublished = [
  unpublishedReviewImported,
  uuidInvited,
  categorized,
  publicationRequested,
  zenodoRecordCreated,
  assignedADoi,
  zenodoRecordPublished,
  published,
  doiActivated,
]

const otherReviewPublished = [
  new Events.UnpublishedPreprintReviewImported({ ...unpublishedReviewImported, preprintReviewId: otherUuid }),
  new Events.PreprintReviewWasCategorized({ ...categorized, preprintReviewId: otherUuid }),
  new Events.PreprintReviewWasAssignedADoi({ ...assignedADoi, preprintReviewId: otherUuid }),
  new Events.PreprintReviewWasPublished({ ...published, preprintReviewId: otherUuid }),
]

const uuidReviewAddedToAClub = new Events.PreprintReviewWasAddedToAClub({ preprintReviewId: uuidInput, clubId })

const uuidReviewAddedToAnotherClub = new Events.PreprintReviewWasAddedToAClub({
  preprintReviewId: uuidInput,
  clubId: otherClubId,
})

const otherUuidReviewAddedToAClub = new Events.PreprintReviewWasAddedToAClub({ preprintReviewId: otherUuid, clubId })

const uuidReviewWithdrawn = new Events.PreprintReviewWasWithdrawn({ ...withdrawn, preprintReviewId: uuidInput })

const otherUuidReviewWithdrawn = new Events.PreprintReviewWasWithdrawn({ ...withdrawn, preprintReviewId: otherUuid })

const uuidPersonaChosen = new Events.PersonaForAReviewChosen({ ...personaChosen, reviewId: uuidInput })

const uuidPseudonymPersonaChosen = new Events.PersonaForAReviewChosen({
  ...pseudonymPersonaChosen,
  reviewId: uuidInput,
})

const uuidAuthorChoicesConfirmed = new Events.AuthorChoicesForAReviewConfirmed({
  ...authorChoicesConfirmed,
  reviewId: uuidInput,
})

const otherUuidReviewPersonaChosen = new Events.PersonaForAReviewChosen({ ...personaChosen, reviewId: otherUuid })

const otherUuidReviewAuthorChoicesConfirmed = new Events.AuthorChoicesForAReviewConfirmed({
  ...authorChoicesConfirmed,
  reviewId: otherUuid,
})

const uuidInviteAccepted = new Events.AuthorInviteAccepted({
  invitationId,
  reviewId: uuidInput,
  orcidId: invitedOrcidId,
  acceptedAt: Temporal.Instant.from('2026-12-17T10:00:00Z'),
})

const secondInvitationId = Uuid('0b3e8a3c-6d7f-4b39-9c3f-2b6c8e1d4a5f')

const uuidSecondInvited = new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
  ...uuidInvited,
  invitationId: secondInvitationId,
})

const uuidSecondInviteAcceptedBySamePerson = new Events.AuthorInviteAccepted({
  ...uuidInviteAccepted,
  invitationId: secondInvitationId,
})

const uuidInviteAcceptedByTheAuthor = new Events.AuthorInviteAccepted({
  ...uuidInviteAccepted,
  orcidId: uuidPrereview.authors.named[0].orcidId,
})

test.each<[string, _.Input, ReadonlyArray<Events.Event>, Result.Result<_.PublishedPreprintReviewDetails, _.Error>]>([
  ['no events', input, [], Result.fail(new PrereviewIsNotFound())],
  ['review imported', input, [reviewImported], Result.succeed(prereview)],
  [
    'review imported with plaindate',
    input,
    [reviewImportedWithPlainDate],
    Result.succeed({ ...prereview, published: reviewImportedWithPlainDate.published }),
  ],
  [
    'review imported with competing interests and use of AI',
    input,
    [reviewWithDeclarationsImported],
    Result.succeed({
      ...prereview,
      competingInterests: reviewWithDeclarationsImported.competingInterests,
      useOfAi: reviewWithDeclarationsImported.useOfAi,
    }),
  ],
  [
    'structured review imported',
    input,
    [structuredReviewImported],
    Result.succeed({ ...prereview, content: { _tag: 'Structured', questions: structuredQuestions } }),
  ],
  ['review imported in a club', input, [reviewImportedInAClub], Result.succeed({ ...prereview, clubId })],
  ['review added to a club', input, [reviewImported, addedToAClub], Result.succeed({ ...prereview, clubId })],
  [
    'review moved to another club',
    input,
    [reviewImportedInAClub, addedToAnotherClub],
    Result.succeed({ ...prereview, clubId: otherClubId }),
  ],
  ['another review added to a club', input, [reviewImported, otherReviewAddedToAClub], Result.succeed(prereview)],
  ['review withdrawn', input, [reviewImported, withdrawn], Result.fail(new PrereviewWasRemoved())],
  ['another review withdrawn', input, [reviewImported, otherReviewWithdrawn], Result.succeed(prereview)],
  ['review withdrawal imported', input, [reviewImported, withdrawalImported], Result.fail(new PrereviewWasRemoved())],
  ['withdrawal imported without the review', input, [withdrawalImported], Result.fail(new PrereviewWasRemoved())],
  [
    "another review's withdrawal imported",
    input,
    [reviewImported, otherReviewWithdrawalImported],
    Result.succeed(prereview),
  ],
  ['author list changed prior to import', input, [authorListChanged, reviewImported], Result.succeed(prereview)],
  [
    'author list changed after import',
    input,
    [reviewImported, authorListChanged],
    Result.succeed({ ...prereview, authors: updatedAuthors }),
  ],
  [
    'author list containing a named and an unknown author',
    input,
    [reviewWithNamedAndUnknownAuthorsImported],
    Result.succeed({ ...prereview, authors: { named: prereview.authors.named, anonymous: 1 } }),
  ],
  [
    'author list containing a pseudonym persona',
    input,
    [reviewWithPseudonymImported],
    Result.succeed({
      ...prereview,
      authors: { named: [{ orcidId: OrcidId('0000-0002-6109-0367'), persona: 'pseudonym' }], anonymous: 0 },
    }),
  ],
  [
    'author list changed to a pseudonym persona after import',
    input,
    [reviewImported, pseudonymChosen],
    Result.succeed({
      ...prereview,
      authors: {
        named: [...prereview.authors.named, { orcidId: OrcidId('0000-0002-6109-0367'), persona: 'pseudonym' }],
        anonymous: 0,
      },
    }),
  ],
  [
    'author choices confirmed after import',
    input,
    [reviewImported, personaChosen, authorChoicesConfirmed],
    Result.succeed({ ...prereview, authors: updatedAuthors }),
  ],
  [
    'author choices confirmed with a pseudonym persona',
    input,
    [reviewImported, pseudonymPersonaChosen, authorChoicesConfirmed],
    Result.succeed({
      ...prereview,
      authors: {
        named: [...prereview.authors.named, { orcidId: invitedOrcidId, persona: 'pseudonym' }],
        anonymous: 0,
      },
    }),
  ],
  [
    'persona changed before confirming',
    input,
    [reviewImported, pseudonymPersonaChosen, personaChosen, authorChoicesConfirmed],
    Result.succeed({ ...prereview, authors: updatedAuthors }),
  ],
  [
    'author choices confirmed with a persona from an imported invite',
    input,
    [reviewImported, assignedInviteWithPersonaImported, authorChoicesConfirmed],
    Result.succeed({
      ...prereview,
      authors: {
        named: [...prereview.authors.named, { orcidId: invitedOrcidId, persona: 'pseudonym' }],
        anonymous: 0,
      },
    }),
  ],
  [
    'author choices confirmed with a persona from an invite imported before the review',
    input,
    [assignedInviteWithPersonaImported, reviewImported, authorChoicesConfirmed],
    Result.succeed({
      ...prereview,
      authors: {
        named: [...prereview.authors.named, { orcidId: invitedOrcidId, persona: 'pseudonym' }],
        anonymous: 0,
      },
    }),
  ],
  ['persona chosen but not confirmed', input, [reviewImported, personaChosen], Result.succeed(prereview)],
  [
    'author choices confirmed for another review',
    input,
    [reviewImported, otherReviewPersonaChosen, otherReviewAuthorChoicesConfirmed],
    Result.succeed(prereview),
  ],
  [
    'author list containing single unknown author',
    input,
    [reviewWithUnknownAuthorImported],
    Result.fail(new PrereviewIsUnavailable({ cause: 'no named authors' })),
  ],
  ['UUID: no events', uuidInput, [], Result.fail(new PrereviewIsNotFound())],
  ['UUID: review published', uuidInput, uuidReviewPublished, Result.succeed(uuidPrereview)],
  [
    'UUID: review published in another order',
    uuidInput,
    [published, assignedADoi, categorized, unpublishedReviewImported, uuidInvited],
    Result.succeed(uuidPrereview),
  ],
  [
    'UUID: review imported but not published',
    uuidInput,
    [unpublishedReviewImported, uuidInvited, categorized, publicationRequested, zenodoRecordCreated, assignedADoi],
    Result.fail(new PrereviewIsNotFound()),
  ],
  [
    'UUID: review published without being imported',
    uuidInput,
    [categorized, assignedADoi, published],
    Result.fail(new PrereviewIsUnavailable({ cause: 'not imported' })),
  ],
  [
    'UUID: review published without being categorized',
    uuidInput,
    [unpublishedReviewImported, uuidInvited, assignedADoi, published],
    Result.fail(new PrereviewIsUnavailable({ cause: 'not categorized' })),
  ],
  [
    'UUID: review published without a DOI',
    uuidInput,
    [unpublishedReviewImported, uuidInvited, categorized, published],
    Result.fail(new PrereviewIsUnavailable({ cause: 'no DOI' })),
  ],
  [
    'UUID: review published with a pseudonym persona',
    uuidInput,
    [unpublishedReviewWithPseudonymImported, uuidInvited, categorized, assignedADoi, published],
    Result.succeed({
      ...uuidPrereview,
      authors: { named: [{ persona: 'pseudonym', orcidId: OrcidId('0000-0002-1825-0097') }], anonymous: 1 },
    }),
  ],
  [
    'UUID: review published with competing interests and use of AI',
    uuidInput,
    [unpublishedReviewWithDeclarationsImported, uuidInvited, categorized, assignedADoi, published],
    Result.succeed({
      ...uuidPrereview,
      competingInterests: unpublishedReviewWithDeclarationsImported.competingInterests,
      useOfAi: unpublishedReviewWithDeclarationsImported.useOfAi,
    }),
  ],
  [
    'UUID: structured review published',
    uuidInput,
    [unpublishedStructuredReviewImported, uuidInvited, categorized, assignedADoi, published],
    Result.succeed({ ...uuidPrereview, content: { _tag: 'Structured', questions: structuredQuestions } }),
  ],
  [
    'UUID: review published in a club',
    uuidInput,
    [unpublishedReviewInAClubImported, uuidInvited, categorized, assignedADoi, published],
    Result.succeed({ ...uuidPrereview, clubId }),
  ],
  [
    'UUID: review added to a club',
    uuidInput,
    [...uuidReviewPublished, uuidReviewAddedToAClub],
    Result.succeed({ ...uuidPrereview, clubId }),
  ],
  [
    'UUID: review moved to another club',
    uuidInput,
    [unpublishedReviewInAClubImported, uuidInvited, categorized, assignedADoi, published, uuidReviewAddedToAnotherClub],
    Result.succeed({ ...uuidPrereview, clubId: otherClubId }),
  ],
  [
    'UUID: another review added to a club',
    uuidInput,
    [...uuidReviewPublished, otherUuidReviewAddedToAClub],
    Result.succeed(uuidPrereview),
  ],
  [
    'UUID: review withdrawn',
    uuidInput,
    [...uuidReviewPublished, uuidReviewWithdrawn],
    Result.fail(new PrereviewWasRemoved()),
  ],
  [
    'UUID: another review withdrawn',
    uuidInput,
    [...uuidReviewPublished, otherUuidReviewWithdrawn],
    Result.succeed(uuidPrereview),
  ],
  [
    'UUID: author choices confirmed',
    uuidInput,
    [...uuidReviewPublished, uuidInviteAccepted, uuidPersonaChosen, uuidAuthorChoicesConfirmed],
    Result.succeed({ ...uuidPrereview, authors: updatedAuthors }),
  ],
  [
    'UUID: author choices confirmed with a pseudonym persona',
    uuidInput,
    [...uuidReviewPublished, uuidInviteAccepted, uuidPseudonymPersonaChosen, uuidAuthorChoicesConfirmed],
    Result.succeed({
      ...uuidPrereview,
      authors: {
        named: [...uuidPrereview.authors.named, { orcidId: invitedOrcidId, persona: 'pseudonym' }],
        anonymous: 0,
      },
    }),
  ],
  [
    'UUID: author choices confirmed before publication',
    uuidInput,
    [
      unpublishedReviewImported,
      uuidInvited,
      uuidInviteAccepted,
      uuidPersonaChosen,
      uuidAuthorChoicesConfirmed,
      categorized,
      assignedADoi,
      published,
    ],
    Result.succeed({ ...uuidPrereview, authors: updatedAuthors }),
  ],
  [
    'UUID: persona chosen but not confirmed',
    uuidInput,
    [...uuidReviewPublished, uuidInviteAccepted, uuidPersonaChosen],
    Result.succeed(uuidPrereview),
  ],
  [
    'UUID: author choices confirmed for another review',
    uuidInput,
    [...uuidReviewPublished, otherUuidReviewPersonaChosen, otherUuidReviewAuthorChoicesConfirmed],
    Result.succeed(uuidPrereview),
  ],
  [
    'UUID: invite accepted but not confirmed',
    uuidInput,
    [...uuidReviewPublished, uuidInviteAccepted],
    Result.succeed(uuidPrereview),
  ],
  [
    'UUID: invite accepted by the author',
    uuidInput,
    [...uuidReviewPublished, uuidInviteAcceptedByTheAuthor],
    Result.succeed({ ...uuidPrereview, authors: { ...uuidPrereview.authors, anonymous: 0 } }),
  ],
  [
    'UUID: two invites accepted by the same person, who confirmed',
    uuidInput,
    [
      ...uuidReviewPublished,
      uuidSecondInvited,
      uuidInviteAccepted,
      uuidPersonaChosen,
      uuidAuthorChoicesConfirmed,
      uuidSecondInviteAcceptedBySamePerson,
    ],
    Result.succeed({ ...uuidPrereview, authors: updatedAuthors }),
  ],
  [
    'UUID: two invites accepted by the same person, who has not confirmed',
    uuidInput,
    [...uuidReviewPublished, uuidSecondInvited, uuidInviteAccepted, uuidSecondInviteAcceptedBySamePerson],
    Result.succeed(uuidPrereview),
  ],
  [
    'UUID: two invites, one accepted by the author',
    uuidInput,
    [...uuidReviewPublished, uuidSecondInvited, uuidInviteAcceptedByTheAuthor],
    Result.succeed(uuidPrereview),
  ],
  [
    'UUID: recategorized',
    uuidInput,
    [...uuidReviewPublished, recategorized],
    Result.succeed({ ...uuidPrereview, language: 'pt', topics: ['10009'] }),
  ],
  [
    'UUID: recategorized topics',
    uuidInput,
    [...uuidReviewPublished, recategorizedTopics],
    Result.succeed({ ...uuidPrereview, topics: ['10009'] }),
  ],
  [
    'UUID: another review recategorized',
    uuidInput,
    [
      ...uuidReviewPublished,
      new Events.PreprintReviewWasRecategorized({ ...recategorized, preprintReviewId: otherUuid }),
    ],
    Result.succeed(uuidPrereview),
  ],
  [
    'UUID: review published without inviting anyone',
    uuidInput,
    [unpublishedReviewImported, categorized, assignedADoi, published],
    Result.succeed({ ...uuidPrereview, authors: { ...uuidPrereview.authors, anonymous: 0 } }),
  ],
  [
    'UUID: another review invited someone',
    uuidInput,
    [...uuidReviewPublished, otherUuidReviewInvited],
    Result.succeed(uuidPrereview),
  ],
  ['UUID: another review published', uuidInput, otherReviewPublished, Result.fail(new PrereviewIsNotFound())],
  [
    'UUID: another review published alongside',
    uuidInput,
    [...otherReviewPublished, ...uuidReviewPublished],
    Result.succeed(uuidPrereview),
  ],
])('%s', (_name, input, events, expected) => {
  const { query } = _.Query

  const actual = query(events, input)

  expect(actual).toStrictEqual(expected)
})
