import { Effect, Match, pipe } from 'effect'
import { format } from 'fp-ts-routing'
import * as R from 'fp-ts/lib/Reader.js'
import * as RT from 'fp-ts/lib/ReaderTask.js'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import {
  getPreprintTitle,
  type IndeterminatePreprintId,
  type Preprints,
  type PreprintTitle,
} from '../../../Domain/Preprints/index.ts'
import type { SupportedLocale } from '../../../locales/index.ts'
import { toUrl, type PublicUrlEnv } from '../../../public-url.ts'
import { EffectToFpts } from '../../../RefactoringUtilities/index.ts'
import * as Routes from '../../../routes.ts'
import { writeReviewMatch } from '../../../routes.ts'
import type { User } from '../../../user.ts'
import { havingProblemsPage, pageNotFound } from '../../http-error.ts'
import { RedirectResponse, type PageResponse, type Response } from '../../Response/index.ts'
import type { PopFromSessionEnv } from '../../session.ts'
import { ensurePreprintTitleIsNotWithdrawn } from '../preprint-has-been-withdrawn.ts'
import { popPublishedReview, type PublishedReview } from '../published-review.ts'
import { publishedPage } from './published-page.ts'

export const writeReviewPublished = ({
  id,
  locale,
  user,
}: {
  id: IndeterminatePreprintId
  locale: SupportedLocale
  user?: User
}): RT.ReaderTask<EffectToFpts.EffectEnv<Preprints> & PopFromSessionEnv & PublicUrlEnv, Response> =>
  pipe(
    EffectToFpts.toReaderTaskEither(Effect.flatMap(getPreprintTitle(id), ensurePreprintTitleIsNotWithdrawn)),
    RTE.matchEW(
      Match.valueTags({
        PreprintIsNotFound: () => RT.of(pageNotFound(locale)),
        PreprintHasBeenWithdrawn: ({ id }) =>
          RT.of<unknown, PageResponse | RedirectResponse>(
            RedirectResponse({ location: format(writeReviewMatch.formatter, { id }) }),
          ),
        PreprintIsUnavailable: () => RT.of(havingProblemsPage(locale)),
      }),
      preprint =>
        pipe(
          RTE.Do,
          RTE.let('preprint', () => preprint),
          RTE.apS('user', pipe(RTE.fromNullable('no-session' as const)(user))),
          RTE.let('locale', () => locale),
          RTE.bindW('review', () => popPublishedReview),
          RTE.matchEW(
            error =>
              RT.of(
                Match.value(error).pipe(
                  Match.literalsExhaustive({
                    'no-published-review': () =>
                      RedirectResponse({ location: format(writeReviewMatch.formatter, { id: preprint.id }) }),
                    'no-session': () =>
                      RedirectResponse({ location: format(writeReviewMatch.formatter, { id: preprint.id }) }),
                  }),
                ),
              ),
            RT.fromReaderK(showSuccessMessage),
          ),
        ),
    ),
  )

const showSuccessMessage = ({
  review,
  preprint,
  user,
  locale,
}: {
  review: PublishedReview
  preprint: PreprintTitle
  user: User
  locale: SupportedLocale
}) =>
  pipe(
    R.of({ review, preprint, user, locale }),
    R.apS('url', toUrl(Routes.Review, { id: review.id })),
    R.map(publishedPage),
  )
