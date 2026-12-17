import { Effect, Layer, Schema } from 'effect'
import { Zenodo } from '../../../../src/ExternalApis/index.ts'
import * as _ from '../../../../src/ExternalInteractions/ZenodoRecords/GetReservedDoi/index.ts'
import { Doi } from '../../../../src/types/Doi.ts'
import draftSample from '../../../ExternalApis/Zenodo/Samples/draft.json' with { type: 'json' }
import { describe, expect, it } from '../../../vitest.ts'

const draft = (pids: unknown) => Schema.decodeUnknownSync(Zenodo.Draft)({ ...draftSample, pids })

describe('GetReservedDoi', () => {
  it.effect("returns the DOI reserved on a record's draft", () =>
    Effect.gen(function* () {
      const actual = yield* _.GetReservedDoi(663423).pipe(
        Effect.provide(
          Layer.mock(Zenodo.Zenodo, {
            getDraft: () =>
              Effect.succeed(draft({ doi: { identifier: '10.5072/zenodo.663423', provider: 'datacite' } })),
          }),
        ),
      )

      expect(actual).toStrictEqual(Doi('10.5072/zenodo.663423'))
    }),
  )

  it.effect("fails when the draft doesn't have a DOI", () =>
    Effect.gen(function* () {
      const actual = yield* Effect.flip(_.GetReservedDoi(663423)).pipe(
        Effect.provide(Layer.mock(Zenodo.Zenodo, { getDraft: () => Effect.succeed(draft({})) })),
      )

      expect(actual).toBeInstanceOf(_.FailedToGetReservedDoi)
    }),
  )
})
