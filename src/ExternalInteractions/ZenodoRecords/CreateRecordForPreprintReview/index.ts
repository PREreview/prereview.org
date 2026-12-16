import { Data, Effect, Exit } from 'effect'
import { Zenodo } from '../../../ExternalApis/index.ts'
import { PublicUrl } from '../../../public-url.ts'
import * as Routes from '../../../routes.ts'
import { Temporal, type Uuid } from '../../../types/index.ts'
import {
  type PreprintReview,
  PreprintReviewToTitle,
  PreprintReviewToZenodoRecord,
} from './PreprintReviewToZenodoRecord.ts'

export type { PreprintReview } from './PreprintReviewToZenodoRecord.ts'

export class FailedToCreateRecordForPreprintReview extends Data.TaggedError('FailedToCreateRecordForPreprintReview')<{
  cause?: unknown
}> {}

export const CreateRecordForPreprintReview = Effect.fn('ZenodoRecords.createRecordForPreprintReview')(
  function* (review: Omit<PreprintReview, 'publicationDate'> & { readonly preprintReviewId?: Uuid.Uuid }) {
    const publicationDate = yield* Temporal.currentPlainDate
    const publicUrl = yield* PublicUrl

    return yield* Effect.acquireUseRelease(
      Zenodo.createDraft({
        access: { record: 'public', files: 'public' },
        files: { enabled: true },
        metadata: {
          resource_type: { id: 'publication-peerreview' },
          title: PreprintReviewToTitle(review),
          publication_date: publicationDate.toString(),
        },
      }),
      Effect.fnUntraced(function* (draft) {
        const record = PreprintReviewToZenodoRecord(
          { ...review, publicationDate },
          new URL(Routes.Review.href({ id: review.preprintReviewId ?? draft.id }), publicUrl),
        )

        const updatedDraft = yield* Zenodo.updateDraft({
          ...draft,
          metadata: record.metadata,
          custom_fields: record.customFields,
        })

        const doi = yield* Zenodo.reserveDoi(updatedDraft)

        yield* Zenodo.startDraftFileUpload({ draft: updatedDraft, key: record.file.name })
        yield* Zenodo.uploadDraftFileContent({ draft: updatedDraft, file: record.file })
        yield* Zenodo.commitDraftFile({ draft: updatedDraft, key: record.file.name })

        return { recordId: draft.id, doi }
      }),
      (draft, exit) =>
        Exit.match(exit, {
          onSuccess: () => Effect.void,
          onFailure: () =>
            Effect.ignore(Zenodo.deleteDraft(draft), {
              log: 'Warn',
              message: 'Unable to delete draft for preprint review',
            }),
        }),
    )
  },
  Effect.catchTag(
    ['HttpClientError', 'HttpBodyError', 'SchemaError'],
    error => new FailedToCreateRecordForPreprintReview({ cause: error }),
  ),
)
