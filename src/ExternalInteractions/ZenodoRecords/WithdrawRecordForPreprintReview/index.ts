import { Array, Data, Effect } from 'effect'
import { Zenodo } from '../../../ExternalApis/index.ts'
import { ZenodoRecordsConfig } from '../ZenodoRecordsConfig.ts'
import { DraftForWithdrawnPreprintReview } from './DraftForWithdrawnPreprintReview.ts'

export class FailedToWithdrawRecordForPreprintReview extends Data.TaggedError(
  'FailedToWithdrawRecordForPreprintReview',
)<{
  cause?: unknown
}> {}

export const WithdrawRecordForPreprintReview = Effect.fn('ZenodoRecords.withdrawRecordForPreprintReview')(
  function* (recordId: number) {
    const { communityId } = yield* ZenodoRecordsConfig

    const draft = yield* Zenodo.editRecord(recordId)

    if (Array.contains(draft.parent.communities.ids ?? [], communityId)) {
      yield* Zenodo.removeRecordFromCommunity({ recordId, communityId })
    }

    const updatedDraft = yield* Zenodo.updateDraft(DraftForWithdrawnPreprintReview(draft))

    yield* Zenodo.publishDraft(updatedDraft)
  },
  Effect.catch(error => new FailedToWithdrawRecordForPreprintReview({ cause: error })),
)
