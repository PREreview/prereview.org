import { Effect, Match, Schema } from 'effect'
import { ZenodoRecords } from '../../../ExternalInteractions/ZenodoRecords/index.ts'
import type { OrcidId } from '../../../types/OrcidId.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { DatasetReviewQueries } from '../../DatasetReviews/index.ts'
import { PreprintReviews } from '../../PreprintReviews/index.ts'
import { Prereviewers } from '../../Prereviewers/index.ts'
import { Prereviews } from '../../Prereviews/index.ts'
import { AuthorInvites } from '../AuthorInvites.ts'

export class FailedToAddAuthorToZenodoRecord extends Schema.TaggedError<FailedToAddAuthorToZenodoRecord>()(
  'FailedToAddAuthorToZenodoRecord',
  { cause: Schema.optional(Schema.Defect()) },
) {}

export const AddAuthorToZenodoRecord = Effect.fn('AuthorInvites.addAuthorToZenodoRecord')(
  function* ({ reviewId, orcidId }: { reviewId: Uuid | number; orcidId: OrcidId }) {
    const authorInvites = yield* AuthorInvites

    const personaChoice = yield* authorInvites.getConfirmedPersonaChoice({ reviewId, orcidId })

    const recordId = yield* Effect.flatMap(
      Prereviews.getPrereviewType(reviewId),
      Match.valueTags({
        DatasetReview: ({ id }) => DatasetReviewQueries.use(queries => queries.getZenodoRecordId(id)),
        PreprintReview: ({ id }) => PreprintReviews.getZenodoRecordIdForAPreprintReview(id),
      }),
    )

    const persona = yield* Prereviewers.getPersona({ orcidId, persona: personaChoice })

    yield* ZenodoRecords.addAuthorToRecord(recordId, persona)
  },
  Effect.tapError(error =>
    Effect.logError('Failed to add an author to a Zenodo record').pipe(Effect.annotateLogs({ error })),
  ),
  Effect.catch(error => new FailedToAddAuthorToZenodoRecord({ cause: error })),
)
