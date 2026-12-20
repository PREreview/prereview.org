import { Schema } from 'effect'
import { SensitiveData } from '../../EventSourcing/index.ts'
import { NonEmptyString, OrcidId, Pseudonym, Temporal, Uuid } from '../../types/index.ts'

export class RegisteredPrereviewerImported extends Schema.TaggedClass<RegisteredPrereviewerImported>()(
  'RegisteredPrereviewerImported',
  {
    orcidId: OrcidId.OrcidIdSchema,
    registeredAt: Schema.Union([Temporal.InstantSchema, Schema.Literal('not available from import source')]),
    pseudonym: Pseudonym.PseudonymSchema,
  },
) {}

export class PrereviewerRegistered extends Schema.TaggedClass<PrereviewerRegistered>()('PrereviewerRegistered', {
  orcidId: OrcidId.OrcidIdSchema,
  registeredAt: Temporal.InstantSchema,
  pseudonym: Pseudonym.PseudonymSchema,
}) {}

export class LegacyPseudonymReplaced extends Schema.TaggedClass<LegacyPseudonymReplaced>()('LegacyPseudonymReplaced', {
  orcidId: OrcidId.OrcidIdSchema,
  replacedAt: Temporal.InstantSchema,
  pseudonym: Pseudonym.PseudonymSchema,
}) {}

export class PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests extends Schema.TaggedClass<PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests>()(
  'PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests',
  {
    orcidId: OrcidId.OrcidIdSchema,
    optedInAt: Temporal.InstantSchema,
  },
) {}

export class PrereviewerOptedOutOfNotificationsForReviewsPublishedInResponseToTheirRequests extends Schema.TaggedClass<PrereviewerOptedOutOfNotificationsForReviewsPublishedInResponseToTheirRequests>()(
  'PrereviewerOptedOutOfNotificationsForReviewsPublishedInResponseToTheirRequests',
  {
    orcidId: OrcidId.OrcidIdSchema,
    optedOutAt: Temporal.InstantSchema,
  },
) {}

export class PrereviewerConnectedTheirOrcidRecord extends Schema.TaggedClass<PrereviewerConnectedTheirOrcidRecord>()(
  'PrereviewerConnectedTheirOrcidRecord',
  {
    orcidId: OrcidId.OrcidIdSchema,
    connectedAt: Temporal.InstantSchema,
    scopes: Schema.toCodecJson(Schema.HashSet(NonEmptyString.NonEmptyStringSchema)),
    accessToken: SensitiveData.LazySensitiveData(NonEmptyString.NonEmptyStringSchema),
  },
) {}

export class PrereviewerReconnectedTheirOrcidRecord extends Schema.TaggedClass<PrereviewerReconnectedTheirOrcidRecord>()(
  'PrereviewerReconnectedTheirOrcidRecord',
  {
    orcidId: OrcidId.OrcidIdSchema,
    reconnectedAt: Temporal.InstantSchema,
    scopes: Schema.toCodecJson(Schema.HashSet(NonEmptyString.NonEmptyStringSchema)),
    accessToken: SensitiveData.LazySensitiveData(NonEmptyString.NonEmptyStringSchema),
  },
) {}

export class OrcidRecordConnectionImported extends Schema.TaggedClass<OrcidRecordConnectionImported>()(
  'OrcidRecordConnectionImported',
  {
    orcidId: OrcidId.OrcidIdSchema,
    scopes: Schema.toCodecJson(Schema.HashSet(NonEmptyString.NonEmptyStringSchema)),
    accessToken: SensitiveData.LazySensitiveData(NonEmptyString.NonEmptyStringSchema),
  },
) {}

export class PrereviewerDisconnectedTheirOrcidRecord extends Schema.TaggedClass<PrereviewerDisconnectedTheirOrcidRecord>()(
  'PrereviewerDisconnectedTheirOrcidRecord',
  {
    orcidId: OrcidId.OrcidIdSchema,
    disconnectedAt: Temporal.InstantSchema,
  },
) {}

export class ReviewWasAddedToAnOrcidRecord extends Schema.TaggedClass<ReviewWasAddedToAnOrcidRecord>()(
  'ReviewWasAddedToAnOrcidRecord',
  {
    orcidId: OrcidId.OrcidIdSchema,
    reviewId: Schema.Union([Uuid.UuidSchema, Schema.Int]),
    putCode: Schema.Int,
    addedAt: Temporal.InstantSchema,
  },
) {}

export class ReviewOnAnOrcidRecordWasImported extends Schema.TaggedClass<ReviewOnAnOrcidRecordWasImported>()(
  'ReviewOnAnOrcidRecordWasImported',
  {
    orcidId: OrcidId.OrcidIdSchema,
    reviewId: Schema.Union([Uuid.UuidSchema, Schema.Int]),
    putCode: Schema.Int,
    addedAt: Temporal.InstantSchema,
  },
) {}

export class ReviewWasRemovedFromAnOrcidRecord extends Schema.TaggedClass<ReviewWasRemovedFromAnOrcidRecord>()(
  'ReviewWasRemovedFromAnOrcidRecord',
  {
    orcidId: OrcidId.OrcidIdSchema,
    reviewId: Schema.Union([Uuid.UuidSchema, Schema.Int]),
    removedAt: Temporal.InstantSchema,
  },
) {}

export class PrereviewerRemovedAReviewFromTheirOrcidRecord extends Schema.TaggedClass<PrereviewerRemovedAReviewFromTheirOrcidRecord>()(
  'PrereviewerRemovedAReviewFromTheirOrcidRecord',
  {
    orcidId: OrcidId.OrcidIdSchema,
    reviewId: Schema.Union([Uuid.UuidSchema, Schema.Int]),
    noticedAt: Temporal.InstantSchema,
  },
) {}

export const PrereviewerEvent = Schema.Union([
  RegisteredPrereviewerImported,
  PrereviewerRegistered,
  PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests,
  PrereviewerOptedOutOfNotificationsForReviewsPublishedInResponseToTheirRequests,
  LegacyPseudonymReplaced,
  OrcidRecordConnectionImported,
  PrereviewerConnectedTheirOrcidRecord,
  PrereviewerReconnectedTheirOrcidRecord,
  PrereviewerDisconnectedTheirOrcidRecord,
  ReviewOnAnOrcidRecordWasImported,
  ReviewWasAddedToAnOrcidRecord,
  ReviewWasRemovedFromAnOrcidRecord,
  PrereviewerRemovedAReviewFromTheirOrcidRecord,
])
