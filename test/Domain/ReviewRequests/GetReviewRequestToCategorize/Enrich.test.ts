import { Effect, Layer } from 'effect'
import { PreprintIsNotFound, PreprintIsUnavailable, Preprints } from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/GetReviewRequestToCategorize/Enrich.ts'
import * as fc from '../../../fc.ts'
import { expect, it } from '../../../vitest.ts'

it.effect.prop(
  'adds the preprint title',
  [fc.indeterminatePreprintId(), fc.preprintTitle()],
  ([preprintId, preprint]) =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich({ _tag: 'ReviewRequestForAPreprintToCategorize', preprintId })

      expect(actual).toStrictEqual({ subject: preprint })
    }).pipe(Effect.provide(Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprint) }))),
)

it.effect.prop(
  "when the preprint can't be loaded",
  [
    fc.indeterminatePreprintId(),
    fc
      .anything()
      .chain(cause => fc.constantFrom(new PreprintIsNotFound({ cause }), new PreprintIsUnavailable({ cause }))),
  ],
  ([preprintId, error]) =>
    Effect.gen(function* () {
      const actual = yield* Effect.flip(_.Enrich({ _tag: 'ReviewRequestForAPreprintToCategorize', preprintId }))

      expect(actual).toStrictEqual(error)
    }).pipe(Effect.provide(Layer.mock(Preprints, { getPreprintTitle: () => error }))),
)
