import { Effect, Schema } from 'effect'
import { type OrcidId, Temporal, Uuid } from '../../types/index.ts'
import type { IndeterminatePreprintId } from '../Preprints/index.ts'
import {
  type CompletedForm,
  formToCompetingInterests,
  formToContent,
  formToUseOfAi,
  getLicense,
} from './legacy-completed-form.ts'
import { PreprintReviews } from './PreprintReviews.ts'

export interface Input {
  readonly form: CompletedForm
  readonly preprintId: IndeterminatePreprintId
  readonly authorId: OrcidId.OrcidId
}

export class FailedToRequestPublicationOfNewPrereview extends Schema.TaggedError<FailedToRequestPublicationOfNewPrereview>()(
  'FailedToRequestPublicationOfNewPrereview',
  { cause: Schema.optional(Schema.Defect()) },
) {}

export const RequestPublicationOfNewPrereview = Effect.fn('PreprintReviews.requestPublicationOfNewPrereview')(
  function* ({ form, preprintId, authorId }: Input) {
    const preprintReviewId = yield* Uuid.v4()

    yield* PreprintReviews.importUnpublishedPreprintReview({
      preprintReviewId,
      authorId,
      persona: form.persona,
      ...(typeof form.club === 'string' ? { club: form.club } : {}),
      preprintId,
      license: getLicense(form),
      useOfAi: formToUseOfAi(form),
      competingInterests: formToCompetingInterests(form),
      content: formToContent(form),
    })

    yield* Effect.forEach(
      form.moreAuthors === 'yes' ? form.otherAuthors : [],
      Effect.fnUntraced(function* ({ name, emailAddress }) {
        const invitationId = yield* Uuid.v4()

        yield* PreprintReviews.addInvitationToAppearOnAPreprintReview({
          preprintReviewId,
          invitationId,
          name,
          emailAddress,
        })
      }),
      { discard: true },
    )

    yield* PreprintReviews.requestPublicationOfPreprintReview({
      preprintReviewId,
      requestedAt: yield* Temporal.currentInstant,
    })

    return preprintReviewId
  },
  Effect.catch(error => new FailedToRequestPublicationOfNewPrereview({ cause: error })),
)
