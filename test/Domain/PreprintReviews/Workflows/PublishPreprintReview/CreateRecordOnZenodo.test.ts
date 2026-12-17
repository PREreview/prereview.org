import { Effect, Layer, Option, Result } from 'effect'
import type { ClubName } from '../../../../../src/Domain/Clubs/index.ts'
import type { DataForZenodoRecord } from '../../../../../src/Domain/PreprintReviews/GetDataForZenodoRecord/index.ts'
import { UnknownPreprintReview } from '../../../../../src/Domain/PreprintReviews/GetDataForZenodoRecord/Query.ts'
import * as PreprintReviews from '../../../../../src/Domain/PreprintReviews/index.ts'
import { PreprintReviewAlreadyHasAZenodoRecord } from '../../../../../src/Domain/PreprintReviews/MarkRecordCreatedOnZenodo/Command.ts'
import * as _ from '../../../../../src/Domain/PreprintReviews/Workflows/PublishPreprintReview/CreateRecordOnZenodo.ts'
import * as Preprints from '../../../../../src/Domain/Preprints/index.ts'
import * as Prereviewers from '../../../../../src/Domain/Prereviewers/index.ts'
import { ZenodoRecords } from '../../../../../src/ExternalInteractions/index.ts'
import { html } from '../../../../../src/html.ts'
import { Doi, Name, Pseudonym, Slug, Uuid } from '../../../../../src/types/index.ts'
import { describe, expect, it, vi } from '../../../../vitest.ts'

const preprintReviewId = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const club = {
  id: Uuid.Uuid('4f8076fc-2219-49fc-be5f-6682ca7cc009'),
  language: 'en',
  name: Name.Name('A club'),
  slug: Slug.Slug('a-club'),
} satisfies ClubName

const data = {
  persona: new Prereviewers.PseudonymPersona({ pseudonym: Pseudonym.Pseudonym('Orange Panda') }),
  anonymousAuthors: 2,
  club: Option.some(club),
  language: 'pt',
  content: { _tag: 'Full', text: html`<p>Olá</p>` },
  competingInterests: { _tag: 'No' },
  useOfAi: { _tag: 'No' },
  license: 'CC-BY-4.0',
  requested: true,
  preprint: { id: new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/abcde') }), title: html`A preprint` },
  subjects: [{ id: new URL('https://openalex.org/T11251'), name: Name.Name('A topic') }],
} satisfies DataForZenodoRecord

const record = { recordId: 67890, doi: Doi.Doi('10.5281/zenodo.67890') }

describe('CreateRecordOnZenodo', () => {
  it.effect('creates and records the record', () =>
    Effect.gen(function* () {
      const createRecordForPreprintReview = vi.fn<
        typeof ZenodoRecords.ZenodoRecords.Service.createRecordForPreprintReview
      >(() => Effect.succeed(record))
      const markRecordCreatedOnZenodo = vi.fn<typeof PreprintReviews.PreprintReviews.Service.markRecordCreatedOnZenodo>(
        () => Effect.void,
      )

      const actual = yield* _.CreateRecordOnZenodo(preprintReviewId).pipe(
        Effect.provide(
          Layer.mergeAll(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getZenodoRecordIdForAPreprintReview: () => new PreprintReviews.PreprintReviewNotFound({}),
              getDataForZenodoRecord: () => Effect.succeed(data),
              markRecordCreatedOnZenodo,
            }),
            Layer.mock(ZenodoRecords.ZenodoRecords, { createRecordForPreprintReview }),
          ),
        ),
      )

      expect(actual).toStrictEqual(record)
      expect(createRecordForPreprintReview).toHaveBeenCalledWith({
        ...data,
        language: Option.some('pt'),
        preprintReviewId,
      })
      expect(markRecordCreatedOnZenodo).toHaveBeenCalledWith({ preprintReviewId, recordId: record.recordId })
    }),
  )

  it.effect('reuses a record that has already been created', () =>
    Effect.gen(function* () {
      const actual = yield* _.CreateRecordOnZenodo(preprintReviewId).pipe(
        Effect.provide(
          Layer.mergeAll(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getZenodoRecordIdForAPreprintReview: () => Effect.succeed(record.recordId),
            }),
            Layer.mock(ZenodoRecords.ZenodoRecords, { getReservedDoi: () => Effect.succeed(record.doi) }),
          ),
        ),
      )

      expect(actual).toStrictEqual(record)
    }),
  )

  it.effect("fails when an existing record's DOI can't be found", () =>
    Effect.gen(function* () {
      const actual = yield* Effect.result(_.CreateRecordOnZenodo(preprintReviewId)).pipe(
        Effect.provide(
          Layer.mergeAll(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getZenodoRecordIdForAPreprintReview: () => Effect.succeed(record.recordId),
            }),
            Layer.mock(ZenodoRecords.ZenodoRecords, {
              getReservedDoi: () => new ZenodoRecords.FailedToGetReservedDoi({}),
            }),
          ),
        ),
      )

      expect(Result.isFailure(actual) && actual.failure._tag).toBe('FailedToCreateRecordOnZenodo')
    }),
  )

  it.effect.each([
    [
      "the data isn't available",
      {
        getDataForZenodoRecord: () => new UnknownPreprintReview(),
        createRecordForPreprintReview: () => Effect.succeed(record),
        markRecordCreatedOnZenodo: () => Effect.void,
      },
    ],
    [
      "the record can't be created",
      {
        getDataForZenodoRecord: () => Effect.succeed(data),
        createRecordForPreprintReview: () => new ZenodoRecords.FailedToCreateRecordForPreprintReview({}),
        markRecordCreatedOnZenodo: () => Effect.void,
      },
    ],
    [
      "the record can't be recorded",
      {
        getDataForZenodoRecord: () => Effect.succeed(data),
        createRecordForPreprintReview: () => Effect.succeed(record),
        markRecordCreatedOnZenodo: () => new PreprintReviewAlreadyHasAZenodoRecord(),
      },
    ],
  ] as const)(
    'fails when %s',
    ([, { getDataForZenodoRecord, createRecordForPreprintReview, markRecordCreatedOnZenodo }]) =>
      Effect.gen(function* () {
        const actual = yield* Effect.result(_.CreateRecordOnZenodo(preprintReviewId)).pipe(
          Effect.provide(
            Layer.mergeAll(
              Layer.mock(PreprintReviews.PreprintReviews, {
                getZenodoRecordIdForAPreprintReview: () => new PreprintReviews.PreprintReviewNotFound({}),
                getDataForZenodoRecord,
                markRecordCreatedOnZenodo,
              }),
              Layer.mock(ZenodoRecords.ZenodoRecords, { createRecordForPreprintReview }),
            ),
          ),
        )

        expect(Result.isFailure(actual) && actual.failure._tag).toBe('FailedToCreateRecordOnZenodo')
      }),
  )
})
