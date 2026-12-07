import { Array, Effect, Layer } from 'effect'
import { PreprintIsNotFound, PreprintIsUnavailable, Preprints } from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/GetFiveMostRecent/Enrich.ts'
import { RecentPreprintReviewRequest } from '../../../../src/Domain/ReviewRequests/GetFiveMostRecent/Types.ts'
import { getTopicField, getTopicSubfield } from '../../../../src/types/Topic.ts'
import * as fc from '../../../fc.ts'
import { expect, it } from '../../../vitest.ts'

it.effect.prop(
  'adds the preprint title and categories',
  [
    fc.record({
      id: fc.uuid(),
      published: fc.instant(),
      topics: fc.array(fc.topicId()),
      preprintId: fc.indeterminatePreprintId(),
    }),
    fc.preprintTitle(),
  ],
  ([reviewRequest, preprint]) =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich(reviewRequest)

      expect(actual).toStrictEqual(
        new RecentPreprintReviewRequest({
          published: reviewRequest.published.toZonedDateTimeISO('UTC').toPlainDate(),
          preprint,
          fields: Array.dedupe(Array.map(reviewRequest.topics, getTopicField)),
          subfields: Array.dedupe(Array.map(reviewRequest.topics, getTopicSubfield)),
        }),
      )
    }).pipe(Effect.provide(Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprint) }))),
)

it.effect.prop(
  "when the preprint can't be loaded",
  [
    fc.record({
      id: fc.uuid(),
      published: fc.instant(),
      topics: fc.array(fc.topicId()),
      preprintId: fc.indeterminatePreprintId(),
    }),
    fc
      .anything()
      .chain(cause => fc.constantFrom(new PreprintIsNotFound({ cause }), new PreprintIsUnavailable({ cause }))),
  ],
  ([reviewRequest, error]) =>
    Effect.gen(function* () {
      const actual = yield* Effect.flip(_.Enrich(reviewRequest))

      expect(actual).toStrictEqual(error)
    }).pipe(Effect.provide(Layer.mock(Preprints, { getPreprintTitle: () => error }))),
)
