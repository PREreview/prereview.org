import { Data, Effect } from 'effect'
import type * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import { Zenodo } from '../../../ExternalApis/index.ts'
import { DraftWithAddedAuthor } from './DraftWithAddedAuthor.ts'

export class FailedToAddAuthorToRecord extends Data.TaggedError('FailedToAddAuthorToRecord')<{
  cause?: unknown
}> {}

export const AddAuthorToRecord = Effect.fn('ZenodoRecords.addAuthorToRecord')(
  function* (recordId: number, persona: Prereviewers.Persona) {
    const draft = yield* Zenodo.editRecord(recordId)

    const updatedDraft = yield* Zenodo.updateDraft(DraftWithAddedAuthor(draft, persona))

    yield* Zenodo.publishDraft(updatedDraft)
  },
  Effect.catch(error => new FailedToAddAuthorToRecord({ cause: error })),
)
