import { Data, Effect, Option } from 'effect'
import { Zenodo } from '../../../ExternalApis/index.ts'

export class FailedToGetReservedDoi extends Data.TaggedError('FailedToGetReservedDoi')<{
  cause?: unknown
}> {}

export const GetReservedDoi = Effect.fn('ZenodoRecords.getReservedDoi')(
  function* (recordId: number) {
    const draft = yield* Zenodo.getDraft(recordId)

    return yield* Effect.fromOption(Option.fromUndefinedOr(draft.pids.doi?.identifier))
  },
  Effect.catch(error => new FailedToGetReservedDoi({ cause: error })),
)
