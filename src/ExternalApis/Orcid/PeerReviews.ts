import { Data, Schema } from 'effect'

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
  putCode: Schema.Int,
  source: Schema.Struct({
    sourceClientId: Schema.NullOr(Schema.Struct({ path: Schema.String })),
  }).pipe(Schema.encodeKeys({ sourceClientId: 'source-client-id' })),
  reviewGroupId: Schema.String,
  externalIds: ExternalIds,
}).pipe(Schema.encodeKeys({ putCode: 'put-code', reviewGroupId: 'review-group-id', externalIds: 'external-ids' }))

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

export class PeerReviewsAreNotFound extends Data.TaggedError('PeerReviewsAreNotFound')<{ cause?: unknown }> {}

export class PeerReviewsAreInaccessible extends Data.TaggedError('PeerReviewsAreInaccessible')<{ cause?: unknown }> {}

export class PeerReviewsAreUnauthorized extends Data.TaggedError('PeerReviewsAreUnauthorized')<{ cause?: unknown }> {}

export class PeerReviewsAreUnavailable extends Data.TaggedError('PeerReviewsAreUnavailable')<{ cause?: unknown }> {}
