import { Schema } from 'effect'
import { SensitiveData } from '../../EventSourcing/index.ts'
import { HtmlSchema } from '../../html.ts'
import { DoiSchema } from '../../types/Doi.ts'
import { EmailAddress, NonEmptyString, OrcidId, Temporal, Uuid } from '../../types/index.ts'
import { Iso6391Schema } from '../../types/iso639.ts'
import { NameSchema } from '../../types/Name.ts'
import { InstantSchema, PlainDateSchema } from '../../types/Temporal.ts'
import { TopicIdSchema } from '../../types/Topic.ts'
import { UuidSchema } from '../../types/Uuid.ts'
import * as Preprints from '../Preprints/index.ts'
import { IndeterminatePreprintId } from '../Preprints/index.ts'

export class RapidPrereviewImported extends Schema.TaggedClass<RapidPrereviewImported>()('RapidPrereviewImported', {
  author: Schema.Struct({
    persona: Schema.Literals(['public', 'pseudonym']),
    orcidId: OrcidId.OrcidIdSchema,
  }),
  publishedAt: Temporal.InstantSchema,
  preprintId: Preprints.IndeterminatePreprintIdFromStringSchema,
  rapidPrereviewId: Uuid.UuidSchema,
  questions: Schema.Struct({
    availableCode: Schema.Literals(['yes', 'unsure', 'not applicable', 'no']),
    availableData: Schema.Literals(['yes', 'unsure', 'not applicable', 'no']),
    coherent: Schema.Literals(['yes', 'unsure', 'not applicable', 'no']),
    dataLink: Schema.OptionFromOptional(NonEmptyString.NonEmptyStringSchema),
    ethics: Schema.Literals(['yes', 'unsure', 'not applicable', 'no']),
    future: Schema.Literals(['yes', 'unsure', 'not applicable', 'no']),
    limitations: Schema.Literals(['yes', 'unsure', 'not applicable', 'no']),
    methods: Schema.Literals(['yes', 'unsure', 'not applicable', 'no']),
    newData: Schema.Literals(['yes', 'unsure', 'not applicable', 'no']),
    novel: Schema.Literals(['yes', 'unsure', 'not applicable', 'no']),
    peerReview: Schema.Literals(['yes', 'unsure', 'not applicable', 'no']),
    recommend: Schema.Literals(['yes', 'unsure', 'not applicable', 'no']),
    reproducibility: Schema.Literals(['yes', 'unsure', 'not applicable', 'no']),
    technicalComments: Schema.OptionFromOptional(NonEmptyString.NonEmptyStringSchema),
    editorialComments: Schema.OptionFromOptional(NonEmptyString.NonEmptyStringSchema),
  }),
}) {}

const StructuredAnswerSchema = <const Answers extends ReadonlyArray<string>>(answers: Answers) =>
  Schema.Struct({
    answer: Schema.Literals(answers),
    comment: Schema.OptionFromOptional(NonEmptyString.NonEmptyStringSchema),
  })

export const StructuredPrereviewSchema = Schema.Struct({
  introductionMatches: StructuredAnswerSchema(['yes', 'partly', 'no', 'skip']),
  methodsAppropriate: StructuredAnswerSchema([
    'highly-appropriate',
    'somewhat-appropriate',
    'neither',
    'somewhat-inappropriate',
    'highly-inappropriate',
    'skip',
  ]),
  conclusionsSupported: StructuredAnswerSchema([
    'highly-supported',
    'somewhat-supported',
    'neither',
    'somewhat-unsupported',
    'highly-unsupported',
    'skip',
  ]),
  dataPresentation: StructuredAnswerSchema([
    'highly-appropriate-and-clear',
    'somewhat-appropriate-and-clear',
    'neither',
    'somewhat-inappropriate-or-unclear',
    'highly-inappropriate-or-unclear',
    'skip',
  ]),
  findingsNextSteps: StructuredAnswerSchema([
    'very-clearly',
    'somewhat-clearly',
    'neither',
    'somewhat-unclearly',
    'very-unclearly',
    'skip',
  ]),
  advancingKnowledge: StructuredAnswerSchema(['highly', 'somewhat', 'moderately', 'not', 'not-at-all', 'skip']),
  languageEditing: StructuredAnswerSchema(['no', 'yes']),
  wouldRecommend: StructuredAnswerSchema(['yes', 'yes-but', 'no']),
  readyForAttention: StructuredAnswerSchema(['yes-as-is', 'yes-needs-minor-changes', 'no-need-major-revision']),
})

export class PreprintReviewImported extends Schema.TaggedClass<PreprintReviewImported>()('PreprintReviewImported', {
  addendum: Schema.optional(HtmlSchema),
  authors: Schema.NonEmptyArray(
    Schema.TaggedUnion({
      PublicPersona: { name: SensitiveData.LazySensitiveData(NameSchema), orcidId: OrcidId.OrcidIdSchema },
      PseudonymPersona: { orcidId: OrcidId.OrcidIdSchema },
      Unknown: { name: SensitiveData.LazySensitiveData(NameSchema) },
    }),
  ),
  otherAuthors: Schema.Int,
  club: Schema.optional(UuidSchema),
  doi: DoiSchema,
  id: Schema.Int,
  license: Schema.Literals(['CC0-1.0', 'CC-BY-4.0']),
  published: Schema.Union([InstantSchema, PlainDateSchema]),
  preprint: IndeterminatePreprintId,
  live: Schema.Boolean,
  useOfAi: Schema.TaggedUnion({
    Yes: { comment: Schema.OptionFromNullOr(NonEmptyString.NonEmptyStringSchema) },
    No: {},
    NotAnswered: {},
  }),
  competingInterests: Schema.TaggedUnion({
    Yes: { comment: NonEmptyString.NonEmptyStringSchema },
    No: {},
    NotAnswered: {},
  }),
  language: Iso6391Schema,
  content: Schema.TaggedUnion({
    Structured: StructuredPrereviewSchema.fields,
    Full: { text: HtmlSchema },
  }),
  topics: Schema.Array(TopicIdSchema),
}) {}

export class UnpublishedPreprintReviewImported extends Schema.TaggedClass<UnpublishedPreprintReviewImported>()(
  'UnpublishedPreprintReviewImported',
  {
    preprintReviewId: UuidSchema,
    authorId: OrcidId.OrcidIdSchema,
    persona: Schema.Literals(['public', 'pseudonym']),
    club: Schema.optional(UuidSchema),
    preprintId: IndeterminatePreprintId,
    license: Schema.Literals(['CC0-1.0', 'CC-BY-4.0']),
    useOfAi: Schema.TaggedUnion({
      Yes: { comment: Schema.OptionFromNullOr(NonEmptyString.NonEmptyStringSchema) },
      No: {},
    }),
    competingInterests: Schema.TaggedUnion({
      Yes: { comment: NonEmptyString.NonEmptyStringSchema },
      No: {},
    }),
    content: Schema.TaggedUnion({
      Structured: StructuredPrereviewSchema.fields,
      Full: { text: HtmlSchema },
    }),
  },
) {}

export class InvitationToAppearOnAPreprintReviewAddedToTheList extends Schema.TaggedClass<InvitationToAppearOnAPreprintReviewAddedToTheList>()(
  'InvitationToAppearOnAPreprintReviewAddedToTheList',
  {
    preprintReviewId: UuidSchema,
    invitationId: UuidSchema,
    contactDetails: SensitiveData.SensitiveData(
      Schema.Struct({ name: NameSchema, emailAddress: EmailAddress.EmailAddressSchema }),
    ),
  },
) {}

export class PreprintReviewWasCategorized extends Schema.TaggedClass<PreprintReviewWasCategorized>()(
  'PreprintReviewWasCategorized',
  {
    preprintReviewId: UuidSchema,
    language: Iso6391Schema,
    topics: Schema.Array(TopicIdSchema),
  },
) {}

export class PreprintReviewWasRecategorized extends Schema.TaggedClass<PreprintReviewWasRecategorized>()(
  'PreprintReviewWasRecategorized',
  {
    preprintReviewId: UuidSchema,
    language: Schema.optional(Iso6391Schema),
    topics: Schema.optional(Schema.Array(TopicIdSchema)),
  },
) {}

export class PublicationOfPreprintReviewWasRequested extends Schema.TaggedClass<PublicationOfPreprintReviewWasRequested>()(
  'PublicationOfPreprintReviewWasRequested',
  { preprintReviewId: UuidSchema, requestedAt: Temporal.InstantSchema },
) {}

export class ZenodoRecordForPreprintReviewWasCreated extends Schema.TaggedClass<ZenodoRecordForPreprintReviewWasCreated>()(
  'ZenodoRecordForPreprintReviewWasCreated',
  { preprintReviewId: UuidSchema, recordId: Schema.Number },
) {}

export class PreprintReviewWasAssignedADoi extends Schema.TaggedClass<PreprintReviewWasAssignedADoi>()(
  'PreprintReviewWasAssignedADoi',
  { preprintReviewId: UuidSchema, doi: DoiSchema },
) {}

export class ZenodoRecordForPreprintReviewWasPublished extends Schema.TaggedClass<ZenodoRecordForPreprintReviewWasPublished>()(
  'ZenodoRecordForPreprintReviewWasPublished',
  { preprintReviewId: UuidSchema },
) {}

export class PreprintReviewWasPublished extends Schema.TaggedClass<PreprintReviewWasPublished>()(
  'PreprintReviewWasPublished',
  { preprintReviewId: UuidSchema, publicationDate: Temporal.InstantSchema },
) {}

export class PreprintReviewDoiWasActivated extends Schema.TaggedClass<PreprintReviewDoiWasActivated>()(
  'PreprintReviewDoiWasActivated',
  { preprintReviewId: UuidSchema },
) {}

export class PreprintReviewWasAddedToAClub extends Schema.TaggedClass<PreprintReviewWasAddedToAClub>()(
  'PreprintReviewWasAddedToAClub',
  {
    clubId: UuidSchema,
    preprintReviewId: Schema.Union([UuidSchema, Schema.Int]),
  },
) {}

export class PreprintReviewWasWithdrawn extends Schema.TaggedClass<PreprintReviewWasWithdrawn>()(
  'PreprintReviewWasWithdrawn',
  {
    preprintReviewId: Schema.Union([UuidSchema, Schema.Int]),
    withdrawnAt: Temporal.InstantSchema,
    reason: Schema.Literals(['requested-by-author']),
  },
) {}

export class PreprintReviewWithdrawalImported extends Schema.TaggedClass<PreprintReviewWithdrawalImported>()(
  'PreprintReviewWithdrawalImported',
  {
    preprintReviewId: Schema.Int,
    withdrawnAt: Schema.Union([Temporal.InstantSchema, Schema.Literal('not available from import source')]),
    reason: Schema.TaggedUnion({
      Duplicate: { of: Schema.Int },
      CodeOfConductViolation: {},
      RequestedByAuthor: {},
      TestRecord: {},
    }),
  },
) {}

export class EmailToNotifyPrereviewerOfAPrereviewWasSent extends Schema.TaggedClass<EmailToNotifyPrereviewerOfAPrereviewWasSent>()(
  'EmailToNotifyPrereviewerOfAPrereviewWasSent',
  {
    sentAt: Temporal.InstantSchema,
    orcidId: OrcidId.OrcidIdSchema,
    prereviewId: Schema.Union([UuidSchema, Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))]),
  },
) {}
