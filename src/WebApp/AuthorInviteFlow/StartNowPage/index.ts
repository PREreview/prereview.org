import { Effect, Option } from 'effect'
import { Locale } from '../../../Context.ts'
import { AuthorInvites } from '../../../Domain/AuthorInvites/index.ts'
import { DatasetReviewQueries } from '../../../Domain/DatasetReviews/index.ts'
import { Datasets } from '../../../Domain/Datasets/index.ts'
import * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { LoggedInUser } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { RedirectResponse, type Response } from '../../Response/index.ts'
import { renderStartNowPage, type ViewModel } from './StartNowPage.ts'

export const StartNowPage: (input: {
  invitationId: Uuid
}) => Effect.Effect<
  Response,
  never,
  AuthorInvites | Locale | Datasets | DatasetReviewQueries | Prereviewers.Prereviewers
> = Effect.fn('AuthorInviteFlow.StartNowPage')(
  function* ({ invitationId }) {
    const authorInvites = yield* AuthorInvites
    const locale = yield* Locale
    const user = yield* Effect.serviceOption(LoggedInUser)
    const datasets = yield* Datasets
    const datasetReviewQueries = yield* DatasetReviewQueries

    const hasBeenDeclined = yield* authorInvites.hasInvitationBeenDeclined(invitationId)

    if (hasBeenDeclined) {
      return RedirectResponse({ location: Routes.AuthorInviteDecline.href({ invitationId }) })
    }

    const datasetReviewForInvite = yield* datasetReviewQueries.getDatasetReviewForInvite(invitationId)

    const { author, otherAuthors, dataset } = yield* Effect.all(
      {
        author: Prereviewers.getPersona(datasetReviewForInvite.author),
        otherAuthors: Effect.forEach(datasetReviewForInvite.otherAuthors, Prereviewers.getPersona, {
          concurrency: 'unbounded',
        }),
        dataset: datasets.getDataset(datasetReviewForInvite.dataset),
      },
      { concurrency: 'unbounded' },
    )

    const viewModel = {
      ...datasetReviewForInvite,
      invitationId,
      author,
      otherAuthors,
      dataset: { id: dataset.id, title: dataset.title.text, language: dataset.title.language, url: dataset.url },
    } satisfies ViewModel

    return renderStartNowPage({ locale, isLoggedIn: Option.isSome(user), viewModel })
  },
  Effect.catchTags({
    InvitationNotFound: () => PageNotFound,
    DatasetReviewInvitationNotInList: () => PageNotFound,
    DatasetReviewHasNotBeenPublished: () => PageNotFound,
    DatasetIsNotFound: () => HavingProblemsPage,
    UnableToGetPersona: () => HavingProblemsPage,
    DatasetIsUnavailable: () => HavingProblemsPage,
    UnableToQuery: () => HavingProblemsPage,
  }),
)
