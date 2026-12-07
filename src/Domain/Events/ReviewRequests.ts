import { Array, Schema } from 'effect'
import { SensitiveData } from '../../EventSourcing/index.ts'
import { Slack } from '../../ExternalApis/index.ts'
import { EmailAddress, Iso639, Name, OrcidId, SciProfilesId, Temporal, Uuid } from '../../types/index.ts'
import { TopicIdSchema } from '../../types/Topic.ts'
import * as Preprints from '../Preprints/index.ts'

export type ReviewRequestEvent = typeof ReviewRequestEvent.Type

export class ReviewRequestForAPreprintWasStarted extends Schema.TaggedClass<ReviewRequestForAPreprintWasStarted>()(
  'ReviewRequestForAPreprintWasStarted',
  {
    startedAt: Temporal.InstantSchema,
    preprintId: Preprints.IndeterminatePreprintIdFromStringSchema,
    reviewRequestId: Uuid.UuidSchema,
    requesterId: OrcidId.OrcidIdSchema,
  },
) {}

export class PersonaForAReviewRequestForAPreprintWasChosen extends Schema.TaggedClass<PersonaForAReviewRequestForAPreprintWasChosen>()(
  'PersonaForAReviewRequestForAPreprintWasChosen',
  {
    reviewRequestId: Uuid.UuidSchema,
    persona: Schema.Literals(['public', 'pseudonym']),
  },
) {}

export class ReviewRequestForAPreprintWasPublished extends Schema.TaggedClass<ReviewRequestForAPreprintWasPublished>()(
  'ReviewRequestForAPreprintWasPublished',
  {
    publishedAt: Temporal.InstantSchema,
    reviewRequestId: Uuid.UuidSchema,
  },
) {}

export class ReviewRequestForAPreprintWasReceived extends Schema.TaggedClass<ReviewRequestForAPreprintWasReceived>()(
  'ReviewRequestForAPreprintWasReceived',
  {
    receivedAt: Temporal.InstantSchema,
    receivedFrom: Schema.URLFromString,
    preprintId: Preprints.IndeterminatePreprintIdFromStringSchema,
    reviewRequestId: Uuid.UuidSchema,
    requester: SensitiveData.SensitiveData(
      Schema.Struct({
        name: Name.NameSchema,
        orcidId: Schema.optional(OrcidId.OrcidIdSchema),
        sciProfilesId: Schema.optional(SciProfilesId.SciProfilesIdSchema),
        emailAddress: Schema.optional(EmailAddress.EmailAddressSchema),
      }),
    ),
  },
) {}

export class ReviewRequestWasAccepted extends Schema.TaggedClass<ReviewRequestWasAccepted>()(
  'ReviewRequestWasAccepted',
  {
    acceptedAt: Temporal.InstantSchema,
    reviewRequestId: Uuid.UuidSchema,
  },
  { formerTags: ['ReviewRequestForAPreprintWasAccepted'] },
) {}

export class ReviewRequestForAPreprintWasRejected extends Schema.TaggedClass<ReviewRequestForAPreprintWasRejected>()(
  'ReviewRequestForAPreprintWasRejected',
  {
    rejectedAt: Temporal.InstantSchema,
    reviewRequestId: Uuid.UuidSchema,
    reason: Schema.Literals(['not-a-preprint', 'unknown-preprint']),
  },
) {}

export class ReviewRequestForAPreprintWasWithdrawn extends Schema.TaggedClass<ReviewRequestForAPreprintWasWithdrawn>()(
  'ReviewRequestForAPreprintWasWithdrawn',
  {
    withdrawnAt: Temporal.InstantSchema,
    reviewRequestId: Uuid.UuidSchema,
    reason: Schema.Literals([
      'preprint-withdrawn-from-preprint-server',
      'mistakenly-requested',
      'requester-changed-their-mind',
    ]),
  },
) {}

export class ReviewRequestFromAPreprintServerWasImported extends Schema.TaggedClass<ReviewRequestFromAPreprintServerWasImported>()(
  'ReviewRequestFromAPreprintServerWasImported',
  {
    publishedAt: Temporal.InstantSchema,
    receivedFrom: Schema.URLFromString,
    preprintId: Preprints.IndeterminatePreprintIdFromStringSchema,
    reviewRequestId: Uuid.UuidSchema,
    requester: SensitiveData.SensitiveData(
      Schema.Struct({
        name: Name.NameSchema,
        orcidId: Schema.optional(OrcidId.OrcidIdSchema),
        sciProfilesId: Schema.optional(SciProfilesId.SciProfilesIdSchema),
        emailAddress: Schema.optional(EmailAddress.EmailAddressSchema),
      }),
    ),
  },
) {}

export class ReviewRequestByAPrereviewerWasImported extends Schema.TaggedClass<ReviewRequestByAPrereviewerWasImported>()(
  'ReviewRequestByAPrereviewerWasImported',
  {
    publishedAt: Temporal.InstantSchema,
    preprintId: Preprints.IndeterminatePreprintIdFromStringSchema,
    reviewRequestId: Uuid.UuidSchema,
    requester: Schema.Struct({
      orcidId: OrcidId.OrcidIdSchema,
      persona: Schema.Literals(['public', 'pseudonym']),
    }),
  },
) {}

export class ReviewRequestForAPreprintWasCategorized extends Schema.TaggedClass<ReviewRequestForAPreprintWasCategorized>()(
  'ReviewRequestForAPreprintWasCategorized',
  {
    reviewRequestId: Uuid.UuidSchema,
    language: Iso639.Iso6391Schema,
    topics: Schema.Array(TopicIdSchema),
  },
) {}

export class ReviewRequestForAPreprintWasRecategorized extends Schema.TaggedClass<ReviewRequestForAPreprintWasRecategorized>()(
  'ReviewRequestForAPreprintWasRecategorized',
  {
    reviewRequestId: Uuid.UuidSchema,
    language: Schema.optional(Iso639.Iso6391Schema),
    topics: Schema.optional(Schema.Array(TopicIdSchema)),
  },
) {}

export class FailedToCategorizeAReviewRequestForAPreprint extends Schema.TaggedClass<FailedToCategorizeAReviewRequestForAPreprint>()(
  'FailedToCategorizeAReviewRequestForAPreprint',
  {
    failedAt: Temporal.InstantSchema,
    reviewRequestId: Uuid.UuidSchema,
    failureMessage: Schema.String,
  },
) {}

export class EmailToAcknowledgeAReviewRequestForAPreprintWasSent extends Schema.TaggedClass<EmailToAcknowledgeAReviewRequestForAPreprintWasSent>()(
  'EmailToAcknowledgeAReviewRequestForAPreprintWasSent',
  {
    sentAt: Temporal.InstantSchema,
    reviewRequestId: Uuid.UuidSchema,
  },
) {}

export class ReviewRequestForAPreprintWasSharedOnTheCommunitySlack extends Schema.TaggedClass<ReviewRequestForAPreprintWasSharedOnTheCommunitySlack>()(
  'ReviewRequestForAPreprintWasSharedOnTheCommunitySlack',
  {
    channelId: Slack.ChannelId,
    messageTimestamp: Slack.Timestamp,
    reviewRequestId: Uuid.UuidSchema,
  },
) {}

export const ReviewRequestEvent = Schema.Union([
  ReviewRequestForAPreprintWasStarted,
  PersonaForAReviewRequestForAPreprintWasChosen,
  ReviewRequestForAPreprintWasPublished,
  ReviewRequestForAPreprintWasReceived,
  ReviewRequestWasAccepted,
  ReviewRequestForAPreprintWasRejected,
  ReviewRequestForAPreprintWasWithdrawn,
  ReviewRequestFromAPreprintServerWasImported,
  ReviewRequestByAPrereviewerWasImported,
  ReviewRequestForAPreprintWasCategorized,
  ReviewRequestForAPreprintWasRecategorized,
  FailedToCategorizeAReviewRequestForAPreprint,
  EmailToAcknowledgeAReviewRequestForAPreprintWasSent,
  ReviewRequestForAPreprintWasSharedOnTheCommunitySlack,
])

export const ReviewRequestEventTypes = Array.map(
  ReviewRequestEvent.members,
  member => member.identifier as ReviewRequestEvent['_tag'],
)
