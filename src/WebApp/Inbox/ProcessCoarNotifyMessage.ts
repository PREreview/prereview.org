import { Effect, Option } from 'effect'
import * as Datasets from '../../Domain/Datasets/index.ts'
import * as Preprints from '../../Domain/Preprints/index.ts'
import { ReviewRequests } from '../../Domain/ReviewRequests/index.ts'
import type { CoarNotify } from '../../ExternalApis/index.ts'
import { Doi, type Handle, type Temporal, type Uuid } from '../../types/index.ts'
import { ActorToRequester } from './ActorToRequester.ts'
import * as Errors from './Errors.ts'

export const ProcessCoarNotifyMessage = Effect.fn('Inbox.ProcessCoarNotifyMessage')(
  function* ({
    message,
    messageId,
    receivedAt,
  }: {
    message: CoarNotify.RequestReview
    messageId: Uuid.Uuid
    receivedAt: Temporal.Instant
  }) {
    const subject = message.object['ietf:cite-as']

    if (!isSupportedSubject(subject)) {
      return yield* new Errors.RejectedRequestReview({
        cause: `not a preprint or dataset DOI, or a preprint handle: ${subject}`,
      })
    }

    yield* ReviewRequests.receiveReviewRequest({
      receivedAt,
      receivedFrom: message.origin.id,
      subject,
      reviewRequestId: messageId,
      requester: ActorToRequester(message.actor),
    })
  },
  Effect.catchTag('UnableToHandleCommand', error => new Errors.FailedToProcessRequestReview({ cause: error })),
)

const isSupportedSubject = (subject: Doi.Doi | Handle.Handle): boolean =>
  Doi.isDoi(subject)
    ? Preprints.isPreprintDoi(subject) || Datasets.isDatasetDoi(subject)
    : Option.isSome(Preprints.parsePreprintHandle(subject))
