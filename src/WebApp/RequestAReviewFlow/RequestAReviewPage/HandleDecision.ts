import { Effect, Match } from 'effect'
import { Locale } from '../../../Context.ts'
import * as Routes from '../../../routes.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import * as Response from '../../Response/index.ts'
import type * as Decision from './Decision.ts'
import { NotAPreprintPage } from './NotAPreprintPage.ts'
import { RequestAPrereviewPage } from './RequestAPrereviewPage.ts'
import * as RequestAReviewForm from './RequestAReviewForm.ts'
import { UnknownDatasetPage } from './UnknownDatasetPage.ts'
import { UnknownPreprintOrDatasetPage } from './UnknownPreprintOrDatasetPage.ts'
import { UnknownPreprintPage } from './UnknownPreprintPage.ts'
import { UnsupportedDoiPage } from './UnsupportedDoiPage.ts'
import { UnsupportedHandlePage } from './UnsupportedHandlePage.ts'
import { UnsupportedUrlPage } from './UnsupportedUrlPage.ts'

export const handleDecision = Match.typeTags<Decision.Decision, Effect.Effect<Response.Response, never, Locale>>()({
  BeginFlow: ({ preprint }) =>
    Effect.succeed(
      Response.RedirectResponse({ location: Routes.RequestAReviewOfThisPreprint.href({ preprintId: preprint }) }),
    ),
  BeginFlowForADataset: ({ dataset }) =>
    Effect.succeed(
      Response.RedirectResponse({ location: Routes.RequestAReviewOfThisDataset.href({ datasetId: dataset }) }),
    ),
  ShowError: () => HavingProblemsPage,
  ShowFormWithErrors: ({ form }) => Locale.useSync(locale => RequestAPrereviewPage(form, locale)),
  ShowNotAPreprint: () => Locale.useSync(locale => NotAPreprintPage(locale)),
  ShowUnknownPreprint: ({ preprint }) => Locale.useSync(locale => UnknownPreprintPage(preprint, locale)),
  ShowUnknownDataset: ({ dataset }) => Locale.useSync(locale => UnknownDatasetPage(dataset, locale)),
  ShowUnknownPreprintOrDataset: ({ dataset }) =>
    Locale.useSync(locale => UnknownPreprintOrDatasetPage(dataset, locale)),
  ShowUnsupportedDoi: () => Locale.useSync(UnsupportedDoiPage),
  ShowUnsupportedHandle: () => Locale.useSync(UnsupportedHandlePage),
  ShowUnsupportedUrl: () => Locale.useSync(UnsupportedUrlPage),
  ShowEmptyForm: () => Locale.useSync(locale => RequestAPrereviewPage(new RequestAReviewForm.EmptyForm(), locale)),
})
