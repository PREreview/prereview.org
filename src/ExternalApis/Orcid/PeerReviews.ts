import { Data, Effect, Schema, SchemaGetter, SchemaIssue, SchemaTransformation, Struct } from 'effect'
import { Temporal } from '../../types/index.ts'

const ExternalId = Schema.Struct({
  type: Schema.String,
  value: Schema.String,
  relationship: Schema.NullOr(Schema.String),
}).pipe(
  Schema.encodeKeys({
    type: 'external-id-type',
    value: 'external-id-value',
    relationship: 'external-id-relationship',
  }),
)

const ExternalIds = Schema.Struct({ externalId: Schema.Array(ExternalId) }).pipe(
  Schema.encodeKeys({ externalId: 'external-id' }),
)

const PeerReviewSummary = Schema.Struct({
  createdDate: Schema.Struct({ value: Temporal.InstantFromMillisecondsSchema }).pipe(
    Schema.decodeTo(
      Temporal.InstantFromSelfSchema,
      SchemaTransformation.transform({ decode: Struct.get('value'), encode: value => ({ value }) }),
    ),
  ),
  putCode: Schema.Int,
  source: Schema.Struct({
    sourceClientId: Schema.NullOr(Schema.Struct({ path: Schema.String })),
  }).pipe(Schema.encodeKeys({ sourceClientId: 'source-client-id' })),
  reviewGroupId: Schema.String,
  externalIds: ExternalIds,
}).pipe(
  Schema.encodeKeys({
    createdDate: 'created-date',
    putCode: 'put-code',
    reviewGroupId: 'review-group-id',
    externalIds: 'external-ids',
  }),
)

export class PeerReviews extends Schema.Class<PeerReviews>('PeerReviews')({
  group: Schema.Array(
    Schema.Struct({
      externalIds: ExternalIds,
      peerReviewGroup: Schema.Array(
        Schema.Struct({
          externalIds: ExternalIds,
          peerReviewSummary: Schema.Array(PeerReviewSummary),
        }).pipe(Schema.encodeKeys({ externalIds: 'external-ids', peerReviewSummary: 'peer-review-summary' })),
      ),
    }).pipe(Schema.encodeKeys({ externalIds: 'external-ids', peerReviewGroup: 'peer-review-group' })),
  ),
}) {}

const ExternalIdInput = Schema.Struct({
  type: Schema.String,
  value: Schema.String,
  url: Schema.optionalKey(
    Schema.Struct({ value: Schema.URLFromString }).pipe(
      Schema.decodeTo(
        Schema.URL,
        SchemaTransformation.transform({ decode: Struct.get('value'), encode: value => ({ value }) }),
      ),
    ),
  ),
  relationship: Schema.Literals(['self', 'part-of', 'version-of', 'funded-by']),
}).pipe(
  Schema.encodeKeys({
    type: 'external-id-type',
    value: 'external-id-value',
    url: 'external-id-url',
    relationship: 'external-id-relationship',
  }),
)

export type PeerReviewInput = typeof PeerReviewInput.Type

export const PeerReviewInput = Schema.Struct({
  reviewerRole: Schema.Literals(['reviewer', 'editor', 'member', 'chair', 'organizer']),
  reviewIdentifiers: Schema.Struct({ externalId: Schema.Array(ExternalIdInput) }).pipe(
    Schema.encodeKeys({ externalId: 'external-id' }),
  ),
  reviewUrl: Schema.optionalKey(Schema.URLFromString),
  reviewType: Schema.Literals(['review', 'evaluation']),
  reviewCompletionDate: Schema.Struct({
    year: Schema.Struct({ value: Schema.String }).pipe(
      Schema.decodeTo(
        Schema.String,
        SchemaTransformation.transform({ decode: Struct.get('value'), encode: value => ({ value }) }),
      ),
    ),
    month: Schema.Struct({ value: Schema.String }).pipe(
      Schema.decodeTo(
        Schema.String,
        SchemaTransformation.transform({ decode: Struct.get('value'), encode: value => ({ value }) }),
      ),
    ),
    day: Schema.Struct({ value: Schema.String }).pipe(
      Schema.decodeTo(
        Schema.String,
        SchemaTransformation.transform({ decode: Struct.get('value'), encode: value => ({ value }) }),
      ),
    ),
  }).pipe(
    Schema.decodeTo(Temporal.PlainDateFromSelfSchema, {
      decode: SchemaGetter.transformEffect(parts =>
        Effect.try({
          try: () =>
            Temporal.PlainDate.from(
              { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day) },
              { overflow: 'reject' },
            ),
          catch: () => new SchemaIssue.InvalidValue(undefined, parts),
        }),
      ),
      encode: SchemaGetter.transform(date => ({
        year: date.year.toString().padStart(4, '0'),
        month: date.month.toString().padStart(2, '0'),
        day: date.day.toString().padStart(2, '0'),
      })),
    }),
  ),
  reviewGroupId: Schema.String,
  subjectExternalIdentifier: Schema.optionalKey(ExternalIdInput),
  subjectContainerName: Schema.optionalKey(Schema.String),
  subjectType: Schema.optionalKey(Schema.String),
  subjectName: Schema.optionalKey(
    Schema.Struct({
      title: Schema.Struct({ value: Schema.String }).pipe(
        Schema.decodeTo(
          Schema.String,
          SchemaTransformation.transform({ decode: Struct.get('value'), encode: value => ({ value }) }),
        ),
      ),
    }),
  ),
  subjectUrl: Schema.optionalKey(Schema.URLFromString),
  conveningOrganization: Schema.Struct({
    name: Schema.String,
    address: Schema.Struct({
      city: Schema.String,
      region: Schema.optionalKey(Schema.String),
      country: Schema.String,
    }),
    disambiguatedOrganization: Schema.optionalKey(
      Schema.Struct({
        disambiguatedOrganizationIdentifier: Schema.String,
        disambiguationSource: Schema.Literals(['RINGGOLD', 'GRID', 'FUNDREF', 'LEI', 'ROR']),
      }).pipe(
        Schema.encodeKeys({
          disambiguatedOrganizationIdentifier: 'disambiguated-organization-identifier',
          disambiguationSource: 'disambiguation-source',
        }),
      ),
    ),
  }).pipe(Schema.encodeKeys({ disambiguatedOrganization: 'disambiguated-organization' })),
}).pipe(
  Schema.encodeKeys({
    reviewerRole: 'reviewer-role',
    reviewIdentifiers: 'review-identifiers',
    reviewUrl: 'review-url',
    reviewType: 'review-type',
    reviewCompletionDate: 'review-completion-date',
    reviewGroupId: 'review-group-id',
    subjectExternalIdentifier: 'subject-external-identifier',
    subjectContainerName: 'subject-container-name',
    subjectType: 'subject-type',
    subjectName: 'subject-name',
    subjectUrl: 'subject-url',
    conveningOrganization: 'convening-organization',
  }),
)

export class PeerReviewAlreadyExists extends Data.TaggedError('PeerReviewAlreadyExists')<{ cause?: unknown }> {}

export class PeerReviewIsNotFound extends Data.TaggedError('PeerReviewIsNotFound')<{ cause?: unknown }> {}

export class PeerReviewsAreNotFound extends Data.TaggedError('PeerReviewsAreNotFound')<{ cause?: unknown }> {}

export class PeerReviewsAreInaccessible extends Data.TaggedError('PeerReviewsAreInaccessible')<{ cause?: unknown }> {}

export class PeerReviewsAreUnauthorized extends Data.TaggedError('PeerReviewsAreUnauthorized')<{ cause?: unknown }> {}

export class PeerReviewsAreUnavailable extends Data.TaggedError('PeerReviewsAreUnavailable')<{ cause?: unknown }> {}
