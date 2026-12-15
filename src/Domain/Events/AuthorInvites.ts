import { Schema } from 'effect'
import { SensitiveData } from '../../EventSourcing/index.ts'
import { EmailAddress, OrcidId, Temporal, Uuid } from '../../types/index.ts'

export class EmailToInviteAuthorSent extends Schema.TaggedClass<EmailToInviteAuthorSent>()('EmailToInviteAuthorSent', {
  invitationId: Uuid.UuidSchema,
  sentAt: Temporal.InstantSchema,
}) {}

export class AuthorInviteAccepted extends Schema.TaggedClass<AuthorInviteAccepted>()('AuthorInviteAccepted', {
  invitationId: Uuid.UuidSchema,
  reviewId: Schema.Union([Uuid.UuidSchema, Schema.Int]),
  orcidId: OrcidId.OrcidIdSchema,
  acceptedAt: Temporal.InstantSchema,
}) {}

export class AuthorInviteDeclined extends Schema.TaggedClass<AuthorInviteDeclined>()('AuthorInviteDeclined', {
  invitationId: Uuid.UuidSchema,
  declinedAt: Temporal.InstantSchema,
}) {}

export class PersonaForAReviewChosen extends Schema.TaggedClass<PersonaForAReviewChosen>()('PersonaForAReviewChosen', {
  reviewId: Schema.Union([Uuid.UuidSchema, Schema.Int]),
  orcidId: OrcidId.OrcidIdSchema,
  persona: Schema.Literals(['public', 'pseudonym']),
}) {}

export class AuthorChoicesForAReviewConfirmed extends Schema.TaggedClass<AuthorChoicesForAReviewConfirmed>()(
  'AuthorChoicesForAReviewConfirmed',
  {
    reviewId: Schema.Union([Uuid.UuidSchema, Schema.Int]),
    orcidId: OrcidId.OrcidIdSchema,
    confirmedAt: Temporal.InstantSchema,
  },
) {}

export class AuthorChoicesForAReviewImported extends Schema.TaggedClass<AuthorChoicesForAReviewImported>()(
  'AuthorChoicesForAReviewImported',
  {
    reviewId: Schema.Int,
    orcidId: OrcidId.OrcidIdSchema,
    persona: Schema.Literals(['public', 'pseudonym']),
    confirmedAt: Temporal.InstantSchema,
  },
) {}

export class AuthorInviteForAPreprintReviewImported extends Schema.TaggedClass<AuthorInviteForAPreprintReviewImported>()(
  'AuthorInviteForAPreprintReviewImported',
  {
    invitationId: Uuid.UuidSchema,
    preprintReviewId: Schema.Int,
    status: Schema.TaggedUnion({
      Open: { emailAddress: SensitiveData.SensitiveData(EmailAddress.EmailAddressSchema) },
      Declined: {},
      Assigned: {
        emailAddress: SensitiveData.SensitiveData(EmailAddress.EmailAddressSchema),
        orcidId: OrcidId.OrcidIdSchema,
        persona: Schema.optional(Schema.Literals(['public', 'pseudonym'])),
      },
      Completed: { orcidId: OrcidId.OrcidIdSchema },
    }),
  },
) {}

export const AuthorInviteEvent = Schema.Union([
  EmailToInviteAuthorSent,
  AuthorInviteAccepted,
  AuthorInviteDeclined,
  PersonaForAReviewChosen,
  AuthorChoicesForAReviewImported,
  AuthorChoicesForAReviewConfirmed,
  AuthorInviteForAPreprintReviewImported,
])
