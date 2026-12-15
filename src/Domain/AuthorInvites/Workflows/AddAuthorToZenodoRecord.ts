import { Data, Effect, Option, Schema } from 'effect'
import { ZenodoRecords } from '../../../ExternalInteractions/ZenodoRecords/index.ts'
import type { OrcidId } from '../../../types/OrcidId.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { DatasetReviewQueries } from '../../DatasetReviews/index.ts'
import { Prereviewers } from '../../Prereviewers/index.ts'
import { AuthorInvites } from '../AuthorInvites.ts'

export class FailedToAddAuthorToZenodoRecord extends Schema.TaggedError<FailedToAddAuthorToZenodoRecord>()(
  'FailedToAddAuthorToZenodoRecord',
  { cause: Schema.optional(Schema.Defect()) },
) {}

class PersonaHasNotBeenChosen extends Data.TaggedError('PersonaHasNotBeenChosen') {}

export const AddAuthorToZenodoRecord = Effect.fn('AuthorInvites.addAuthorToZenodoRecord')(
  function* ({ reviewId, orcidId }: { reviewId: Uuid | number; orcidId: OrcidId }) {
    const authorInvites = yield* AuthorInvites

    const personaChoice = yield* authorInvites.getPersonaChoice({ reviewId, orcidId })

    if (Option.isNone(personaChoice)) {
      return yield* new PersonaHasNotBeenChosen()
    }

    const recordId =
      typeof reviewId === 'number'
        ? reviewId
        : yield* DatasetReviewQueries.use(queries => queries.getZenodoRecordId(reviewId))

    const persona = yield* Prereviewers.getPersona({ orcidId, persona: personaChoice.value })

    yield* ZenodoRecords.addAuthorToRecord(recordId, persona)
  },
  Effect.tapError(error =>
    Effect.logError('Failed to add an author to a Zenodo record').pipe(Effect.annotateLogs({ error })),
  ),
  Effect.catch(error => new FailedToAddAuthorToZenodoRecord({ cause: error })),
)
