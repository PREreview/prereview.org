import { Option, Result } from 'effect'
import * as _ from '../../../../src/Domain/AuthorInvites/GetConfirmedPersonaChoice/Query.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import { EmailAddress } from '../../../../src/types/EmailAddress.ts'
import { OrcidId } from '../../../../src/types/OrcidId.ts'
import { Uuid } from '../../../../src/types/Uuid.ts'
import { expect, test } from '../../../vitest.ts'

const datasetReviewInput = {
  reviewId: Uuid('2c4981b5-ec9e-4535-88eb-3623e30b8ab9'),
  orcidId: OrcidId('0000-0002-1825-0097'),
} satisfies _.Input

const preprintReviewInput = { ...datasetReviewInput, reviewId: 1055806 } satisfies _.Input

const otherOrcidId = OrcidId('0000-0002-6109-0367')

const personaChosen = new Events.PersonaForAReviewChosen({ ...datasetReviewInput, persona: 'public' })

const personaChanged = new Events.PersonaForAReviewChosen({ ...datasetReviewInput, persona: 'pseudonym' })

const personaChosenBySomeoneElse = new Events.PersonaForAReviewChosen({
  ...datasetReviewInput,
  orcidId: otherOrcidId,
  persona: 'public',
})

const personaChosenForAnotherReview = new Events.PersonaForAReviewChosen({
  ...datasetReviewInput,
  reviewId: Uuid('ab10ab48-d3bf-4120-a517-49bdcb76d727'),
  persona: 'public',
})

const confirmed = new Events.AuthorChoicesForAReviewConfirmed({
  ...datasetReviewInput,
  confirmedAt: Temporal.Instant.from('2026-12-16T10:00:00Z'),
})

const confirmedBySomeoneElse = new Events.AuthorChoicesForAReviewConfirmed({ ...confirmed, orcidId: otherOrcidId })

const preprintReviewPersonaChosen = new Events.PersonaForAReviewChosen({ ...preprintReviewInput, persona: 'public' })

const preprintReviewConfirmed = new Events.AuthorChoicesForAReviewConfirmed({
  ...preprintReviewInput,
  confirmedAt: Temporal.Instant.from('2026-12-16T10:00:00Z'),
})

const importedAssignedWithAPersona = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId: Uuid('92361b42-ed3c-4b26-9315-dfd8bd4bdc36'),
  preprintReviewId: preprintReviewInput.reviewId,
  status: {
    _tag: 'Assigned',
    emailAddress: Option.some(EmailAddress('jcarberry@example.com')),
    orcidId: preprintReviewInput.orcidId,
    persona: 'pseudonym',
  },
})

const importedAssignedToSomeoneElseWithAPersona = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId: Uuid('61cdf2dc-5ec2-403c-8a92-5e1c89c1d5e3'),
  preprintReviewId: preprintReviewInput.reviewId,
  status: {
    _tag: 'Assigned',
    emailAddress: Option.some(EmailAddress('someone-else@example.com')),
    orcidId: otherOrcidId,
    persona: 'pseudonym',
  },
})

test.each<[string, ReadonlyArray<Events.Event>, _.Input, _.Result]>([
  ['no events', [], datasetReviewInput, Result.fail(new _.AuthorChoicesHaveNotBeenConfirmed())],
  [
    'persona chosen, not confirmed',
    [personaChosen],
    datasetReviewInput,
    Result.fail(new _.AuthorChoicesHaveNotBeenConfirmed()),
  ],
  ['persona chosen, then confirmed', [personaChosen, confirmed], datasetReviewInput, Result.succeed('public')],
  [
    'persona chosen, changed, then confirmed',
    [personaChosen, personaChanged, confirmed],
    datasetReviewInput,
    Result.succeed('pseudonym'),
  ],
  [
    'persona chosen, confirmed by someone else',
    [personaChosen, confirmedBySomeoneElse],
    datasetReviewInput,
    Result.fail(new _.AuthorChoicesHaveNotBeenConfirmed()),
  ],
  [
    'confirmed, persona chosen by someone else',
    [personaChosenBySomeoneElse, confirmed],
    datasetReviewInput,
    Result.fail(new _.PersonaHasNotBeenChosen()),
  ],
  [
    'confirmed, persona chosen for another review',
    [personaChosenForAnotherReview, confirmed],
    datasetReviewInput,
    Result.fail(new _.PersonaHasNotBeenChosen()),
  ],
  [
    'preprint review, persona chosen, then confirmed',
    [preprintReviewPersonaChosen, preprintReviewConfirmed],
    preprintReviewInput,
    Result.succeed('public'),
  ],
  [
    'preprint review, assigned invite with a persona imported, then confirmed',
    [importedAssignedWithAPersona, preprintReviewConfirmed],
    preprintReviewInput,
    Result.succeed('pseudonym'),
  ],
  [
    'preprint review, assigned invite with a persona imported, persona changed, then confirmed',
    [importedAssignedWithAPersona, preprintReviewPersonaChosen, preprintReviewConfirmed],
    preprintReviewInput,
    Result.succeed('public'),
  ],
  [
    'preprint review, assigned invite for someone else imported, then confirmed',
    [importedAssignedToSomeoneElseWithAPersona, preprintReviewConfirmed],
    preprintReviewInput,
    Result.fail(new _.PersonaHasNotBeenChosen()),
  ],
])('%s', (_name, events, input, expected) => {
  const actual = _.Query.query(events, input)

  expect(actual).toStrictEqual(expected)
})
