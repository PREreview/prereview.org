import { Array, Schema } from 'effect'
import { HtmlSchema } from '../../html.ts'
import { Doi, NonEmptyString, OrcidId, Temporal, Uuid } from '../../types/index.ts'

export class CommentWasStarted extends Schema.TaggedClass<CommentWasStarted>()('CommentWasStarted', {
  prereviewId: Schema.Union([Uuid.UuidSchema, Schema.Number]),
  authorId: OrcidId.OrcidIdSchema,
  commentId: Uuid.UuidSchema,
}) {}

export class CommentWasEntered extends Schema.TaggedClass<CommentWasEntered>()('CommentWasEntered', {
  comment: HtmlSchema,
  commentId: Uuid.UuidSchema,
}) {}

export class PersonaForCommentWasChosen extends Schema.TaggedClass<PersonaForCommentWasChosen>()(
  'PersonaForCommentWasChosen',
  {
    persona: Schema.Literals(['public', 'pseudonym']),
    commentId: Uuid.UuidSchema,
  },
) {}

export class CompetingInterestsForCommentWereDeclared extends Schema.TaggedClass<CompetingInterestsForCommentWereDeclared>()(
  'CompetingInterestsForCommentWereDeclared',
  { competingInterests: Schema.OptionFromNullOr(NonEmptyString.NonEmptyStringSchema), commentId: Uuid.UuidSchema },
) {}

export class CodeOfConductForCommentWasAgreed extends Schema.TaggedClass<CodeOfConductForCommentWasAgreed>()(
  'CodeOfConductForCommentWasAgreed',
  { commentId: Uuid.UuidSchema },
) {}

export class ExistenceOfVerifiedEmailAddressForCommentWasConfirmed extends Schema.TaggedClass<ExistenceOfVerifiedEmailAddressForCommentWasConfirmed>()(
  'ExistenceOfVerifiedEmailAddressForCommentWasConfirmed',
  { commentId: Uuid.UuidSchema },
) {}

export class PublicationOfCommentWasRequested extends Schema.TaggedClass<PublicationOfCommentWasRequested>()(
  'PublicationOfCommentWasRequested',
  { commentId: Uuid.UuidSchema },
) {}

export class CommentWasAssignedADoi extends Schema.TaggedClass<CommentWasAssignedADoi>()('CommentWasAssignedADoi', {
  id: Schema.Number,
  doi: Doi.DoiSchema,
  commentId: Uuid.UuidSchema,
}) {}

export class CommentWasPublished extends Schema.TaggedClass<CommentWasPublished>()('CommentWasPublished', {
  commentId: Uuid.UuidSchema,
  publishedAt: Schema.optionalKey(Temporal.InstantSchema),
}) {}

export class PublicationDateForCommentWasImported extends Schema.TaggedClass<PublicationDateForCommentWasImported>()(
  'PublicationDateForCommentWasImported',
  {
    commentId: Uuid.UuidSchema,
    publishedAt: Temporal.InstantSchema,
  },
) {}

export class CommentWasWithdrawn extends Schema.TaggedClass<CommentWasWithdrawn>()('CommentWasWithdrawn', {
  commentId: Uuid.UuidSchema,
  withdrawnAt: Temporal.InstantSchema,
  reason: Schema.Literals(['spam']),
}) {}

export type CommentEvent = typeof CommentEvent.Type

export const CommentEvent = Schema.Union([
  CommentWasStarted,
  CommentWasEntered,
  PersonaForCommentWasChosen,
  CompetingInterestsForCommentWereDeclared,
  CodeOfConductForCommentWasAgreed,
  ExistenceOfVerifiedEmailAddressForCommentWasConfirmed,
  PublicationOfCommentWasRequested,
  CommentWasAssignedADoi,
  CommentWasPublished,
  PublicationDateForCommentWasImported,
  CommentWasWithdrawn,
])

export const CommentEventTypes = Array.map(CommentEvent.members, member => member.identifier as CommentEvent['_tag'])
