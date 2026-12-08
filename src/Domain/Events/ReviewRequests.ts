import { Array, Schema, SchemaTransformation, Tuple } from 'effect'
import { SensitiveData } from '../../EventSourcing/index.ts'
import { Slack } from '../../ExternalApis/index.ts'
import { Doi, EmailAddress, Iso639, Name, OrcidId, SciProfilesId, Temporal, Uuid } from '../../types/index.ts'
import { TopicIdSchema } from '../../types/Topic.ts'
import * as Datasets from '../Datasets/index.ts'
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

export class PersonaForAReviewRequestWasChosen extends Schema.TaggedClass<PersonaForAReviewRequestWasChosen>()(
  'PersonaForAReviewRequestWasChosen',
  {
    reviewRequestId: Uuid.UuidSchema,
    persona: Schema.Literals(['public', 'pseudonym']),
  },
  { formerTags: ['PersonaForAReviewRequestForAPreprintWasChosen'] },
) {}

export class ReviewRequestWasPublished extends Schema.TaggedClass<ReviewRequestWasPublished>()(
  'ReviewRequestWasPublished',
  {
    publishedAt: Temporal.InstantSchema,
    reviewRequestId: Uuid.UuidSchema,
  },
  { formerTags: ['ReviewRequestForAPreprintWasPublished'] },
) {}

export class ReviewRequestForAPreprintWasReceived extends Schema.TaggedClass<ReviewRequestForAPreprintWasReceived>()(
  'ReviewRequestForAPreprintWasReceived',
  {
    receivedAt: Temporal.InstantSchema,
    receivedFrom: Schema.URLFromString,
    preprintId: Preprints.IndeterminatePreprintIdWithDoiFromStringSchema,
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

export class ReviewRequestForADatasetWasReceived extends Schema.TaggedClass<ReviewRequestForADatasetWasReceived>()(
  'ReviewRequestForADatasetWasReceived',
  {
    receivedAt: Temporal.InstantSchema,
    receivedFrom: Schema.URLFromString,
    datasetId: Datasets.DatasetIdFromString,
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

const SubjectFromString = Schema.TemplateLiteralParser(['doi:', Doi.DoiSchema]).pipe(
  Schema.decodeTo(
    Schema.toType(Doi.DoiSchema),
    SchemaTransformation.transform({ decode: Tuple.get(1), encode: doi => ['doi:', doi] as const }),
  ),
)

export class ReviewRequestWasReceived extends Schema.TaggedClass<ReviewRequestWasReceived>()(
  'ReviewRequestWasReceived',
  {
    receivedAt: Temporal.InstantSchema,
    receivedFrom: Schema.URLFromString,
    subject: SubjectFromString,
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

export class ReviewRequestSubjectWasRecognized extends Schema.TaggedClass<ReviewRequestSubjectWasRecognized>()(
  'ReviewRequestSubjectWasRecognized',
  {
    reviewRequestId: Uuid.UuidSchema,
    subject: Schema.Union([
      Schema.Struct({ type: Schema.Literal('preprint'), id: Preprints.IndeterminatePreprintIdFromStringSchema }),
      Schema.Struct({ type: Schema.Literal('dataset'), id: Datasets.DatasetIdFromString }),
    ]),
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

export class ReviewRequestWasRejected extends Schema.TaggedClass<ReviewRequestWasRejected>()(
  'ReviewRequestWasRejected',
  {
    rejectedAt: Temporal.InstantSchema,
    reviewRequestId: Uuid.UuidSchema,
    reason: Schema.Literals([
      'not-a-preprint',
      'unknown-preprint',
      'not-a-dataset',
      'unknown-dataset',
      'unknown-work',
      'unsupported-work',
    ]),
  },
  { formerTags: ['ReviewRequestForAPreprintWasRejected'] },
) {}

export class ReviewRequestWasWithdrawn extends Schema.TaggedClass<ReviewRequestWasWithdrawn>()(
  'ReviewRequestWasWithdrawn',
  {
    withdrawnAt: Temporal.InstantSchema,
    reviewRequestId: Uuid.UuidSchema,
    reason: Schema.Literals([
      'preprint-withdrawn-from-preprint-server',
      'mistakenly-requested',
      'requester-changed-their-mind',
    ]),
  },
  { formerTags: ['ReviewRequestForAPreprintWasWithdrawn'] },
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

export class ReviewRequestWasCategorized extends Schema.TaggedClass<ReviewRequestWasCategorized>()(
  'ReviewRequestWasCategorized',
  {
    reviewRequestId: Uuid.UuidSchema,
    language: Iso639.Iso6391Schema,
    topics: Schema.Array(TopicIdSchema),
  },
  { formerTags: ['ReviewRequestForAPreprintWasCategorized'] },
) {}

export class ReviewRequestWasRecategorized extends Schema.TaggedClass<ReviewRequestWasRecategorized>()(
  'ReviewRequestWasRecategorized',
  {
    reviewRequestId: Uuid.UuidSchema,
    language: Schema.optional(Iso639.Iso6391Schema),
    topics: Schema.optional(Schema.Array(TopicIdSchema)),
  },
  { formerTags: ['ReviewRequestForAPreprintWasRecategorized'] },
) {}

export class FailedToCategorizeAReviewRequest extends Schema.TaggedClass<FailedToCategorizeAReviewRequest>()(
  'FailedToCategorizeAReviewRequest',
  {
    failedAt: Temporal.InstantSchema,
    reviewRequestId: Uuid.UuidSchema,
    failureMessage: Schema.String,
  },
  { formerTags: ['FailedToCategorizeAReviewRequestForAPreprint'] },
) {}

export class EmailToAcknowledgeAReviewRequestWasSent extends Schema.TaggedClass<EmailToAcknowledgeAReviewRequestWasSent>()(
  'EmailToAcknowledgeAReviewRequestWasSent',
  {
    sentAt: Temporal.InstantSchema,
    reviewRequestId: Uuid.UuidSchema,
  },
  { formerTags: ['EmailToAcknowledgeAReviewRequestForAPreprintWasSent'] },
) {}

export class ReviewRequestWasSharedOnTheCommunitySlack extends Schema.TaggedClass<ReviewRequestWasSharedOnTheCommunitySlack>()(
  'ReviewRequestWasSharedOnTheCommunitySlack',
  {
    channelId: Slack.ChannelId,
    messageTimestamp: Slack.Timestamp,
    reviewRequestId: Uuid.UuidSchema,
  },
  { formerTags: ['ReviewRequestForAPreprintWasSharedOnTheCommunitySlack'] },
) {}

export const ReviewRequestEvent = Schema.Union([
  ReviewRequestForAPreprintWasStarted,
  PersonaForAReviewRequestWasChosen,
  ReviewRequestWasPublished,
  ReviewRequestForAPreprintWasReceived,
  ReviewRequestForADatasetWasReceived,
  ReviewRequestWasReceived,
  ReviewRequestSubjectWasRecognized,
  ReviewRequestWasAccepted,
  ReviewRequestWasRejected,
  ReviewRequestWasWithdrawn,
  ReviewRequestFromAPreprintServerWasImported,
  ReviewRequestByAPrereviewerWasImported,
  ReviewRequestWasCategorized,
  ReviewRequestWasRecategorized,
  FailedToCategorizeAReviewRequest,
  EmailToAcknowledgeAReviewRequestWasSent,
  ReviewRequestWasSharedOnTheCommunitySlack,
])

export const ReviewRequestEventTypes = Array.map(
  ReviewRequestEvent.members,
  member => member.identifier as ReviewRequestEvent['_tag'],
)
