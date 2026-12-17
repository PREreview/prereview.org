import { Data, Effect, Option } from 'effect'
import { Zenodo } from '../../../ExternalApis/index.ts'
import { type Authors, DraftWithAuthors, HasTheAuthors } from './DraftWithAuthors.ts'

export type { Authors } from './DraftWithAuthors.ts'

export class FailedToSetAuthorsOnRecord extends Data.TaggedError('FailedToSetAuthorsOnRecord')<{
  cause?: unknown
}> {}

export const SetAuthorsOnRecord = Effect.fn('ZenodoRecords.setAuthorsOnRecord')(
  function* (recordId: number, authors: Authors) {
    const record = yield* Effect.flatMap(Zenodo.getRecord(recordId), Effect.fromOption)

    if (HasTheAuthors(record.metadata.creators ?? [], authors)) {
      return
    }

    const draft = yield* Zenodo.editRecord(recordId)

    const updatedDraft = yield* Option.match(DraftWithAuthors(draft, authors), {
      onNone: () => Effect.succeed(draft),
      onSome: Zenodo.updateDraft,
    })

    yield* Zenodo.publishDraft(updatedDraft)
  },
  Effect.catch(error => new FailedToSetAuthorsOnRecord({ cause: error })),
)
