import { Effect, Layer, Option, Schema } from 'effect'
import { PublicPersona } from '../../../../src/Domain/Prereviewers/index.ts'
import { Zenodo } from '../../../../src/ExternalApis/index.ts'
import * as _ from '../../../../src/ExternalInteractions/ZenodoRecords/SetAuthorsOnRecord/index.ts'
import { Name } from '../../../../src/types/Name.ts'
import { OrcidId } from '../../../../src/types/OrcidId.ts'
import draftSample from '../../../ExternalApis/Zenodo/Samples/draft.json' with { type: 'json' }
import publishedRecordSample from '../../../ExternalApis/Zenodo/Samples/published-record.json' with { type: 'json' }
import { describe, expect, it, vi } from '../../../vitest.ts'

const recordId = 650679

const josiah = new PublicPersona({
  name: Option.some(Name('Josiah Carberry')),
  orcidId: OrcidId('0000-0002-1825-0097'),
})

const authors = { named: [josiah], anonymous: 1 } satisfies _.Authors

const rightCreators = [
  {
    person_or_org: {
      type: 'personal',
      family_name: 'Josiah Carberry',
      identifiers: [{ scheme: 'orcid', identifier: '0000-0002-1825-0097' }],
    },
  },
  { person_or_org: { type: 'personal', family_name: '1 other author' } },
]

const wrongCreators = [
  ...rightCreators.slice(0, 1),
  { person_or_org: { type: 'personal', family_name: '3 other authors' } },
]

const record = (creators: ReadonlyArray<unknown>) =>
  Schema.decodeUnknownSync(Zenodo.PublishedRecord)({
    ...publishedRecordSample,
    metadata: { ...publishedRecordSample.metadata, creators },
  })

const draft = (creators: ReadonlyArray<unknown>) =>
  Schema.decodeUnknownSync(Zenodo.Draft)({ ...draftSample, metadata: { ...draftSample.metadata, creators } })

describe('SetAuthorsOnRecord', () => {
  it.effect("doesn't touch a record that already has the authors", () =>
    Effect.gen(function* () {
      const editRecord = vi.fn<typeof Zenodo.Zenodo.Service.editRecord>()

      yield* _.SetAuthorsOnRecord(recordId, authors).pipe(
        Effect.provide(
          Layer.mock(Zenodo.Zenodo, {
            getRecord: () => Effect.succeedSome(record(rightCreators)),
            editRecord,
          }),
        ),
      )

      expect(editRecord).not.toHaveBeenCalled()
    }),
  )

  it.effect('updates and publishes a record with the wrong authors', () =>
    Effect.gen(function* () {
      const updateDraft = vi.fn<typeof Zenodo.Zenodo.Service.updateDraft>(draft => Effect.succeed(draft))
      const publishDraft = vi.fn<typeof Zenodo.Zenodo.Service.publishDraft>(() => Effect.void)

      yield* _.SetAuthorsOnRecord(recordId, authors).pipe(
        Effect.provide(
          Layer.mock(Zenodo.Zenodo, {
            getRecord: () => Effect.succeedSome(record(wrongCreators)),
            editRecord: () => Effect.succeed(draft(wrongCreators)),
            updateDraft,
            publishDraft,
          }),
        ),
      )

      expect(updateDraft).toHaveBeenCalledWith(draft(rightCreators))
      expect(publishDraft).toHaveBeenCalledWith(draft(rightCreators))
    }),
  )

  it.effect('publishes an edit that already has the authors', () =>
    Effect.gen(function* () {
      const updateDraft = vi.fn<typeof Zenodo.Zenodo.Service.updateDraft>()
      const publishDraft = vi.fn<typeof Zenodo.Zenodo.Service.publishDraft>(() => Effect.void)

      yield* _.SetAuthorsOnRecord(recordId, authors).pipe(
        Effect.provide(
          Layer.mock(Zenodo.Zenodo, {
            getRecord: () => Effect.succeedSome(record(wrongCreators)),
            editRecord: () => Effect.succeed(draft(rightCreators)),
            updateDraft,
            publishDraft,
          }),
        ),
      )

      expect(updateDraft).not.toHaveBeenCalled()
      expect(publishDraft).toHaveBeenCalledWith(draft(rightCreators))
    }),
  )

  it.effect("fails when the record can't be found", () =>
    Effect.gen(function* () {
      const actual = yield* Effect.flip(_.SetAuthorsOnRecord(recordId, authors)).pipe(
        Effect.provide(Layer.mock(Zenodo.Zenodo, { getRecord: () => Effect.succeedNone })),
      )

      expect(actual).toBeInstanceOf(_.FailedToSetAuthorsOnRecord)
    }),
  )
})
