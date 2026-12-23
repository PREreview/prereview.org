import { pipe } from 'effect'
import { Command } from 'effect/cli'
import { AddDatasetReviewToClub } from './AddDatasetReviewToClub.ts'
import { AddPreprintReviewToClub } from './AddPreprintReviewToClub.ts'
import { CategorizeReviewRequest } from './CategorizeReviewRequest.ts'
import { ImportAuthorInvitesForPreprintReviews } from './ImportAuthorInvitesForPreprintReviews.ts'
import { ImportOrcidRecordConnections } from './ImportOrcidRecordConnections.ts'
import { ImportPreprintReviews } from './ImportPreprintReviews.ts'
import { ImportPreprintReviewWithdrawals } from './ImportPreprintReviewWithdrawals.ts'
import { ImportReviewsOnOrcidRecords } from './ImportReviewsOnOrcidRecords.ts'
import { PopulateRequestEmbeddings } from './PopulateRequestEmbeddings.ts'
import { PrintStatus } from './PrintStatus.ts'
import { ResumeWorkflow } from './ResumeWorkflow.ts'
import { RetryPublishDatasetReview } from './RetryPublishDatasetReview.ts'
import { WithdrawComment } from './WithdrawComment.ts'
import { WithdrawPreprintReview } from './WithdrawPreprintReview.ts'
import { WithdrawReviewRequest } from './WithdrawReviewRequest.ts'

const app = pipe(
  Command.make('prereview', {}),
  Command.withSubcommands([
    PrintStatus,
    WithdrawReviewRequest,
    CategorizeReviewRequest,
    AddDatasetReviewToClub,
    AddPreprintReviewToClub,
    PopulateRequestEmbeddings,
    ImportPreprintReviews,
    ImportPreprintReviewWithdrawals,
    ImportAuthorInvitesForPreprintReviews,
    ImportOrcidRecordConnections,
    ImportReviewsOnOrcidRecords,
    RetryPublishDatasetReview,
    ResumeWorkflow,
    WithdrawComment,
    WithdrawPreprintReview,
  ]),
)

export const Cli = Command.runWith(app, { version: 'latest' })
