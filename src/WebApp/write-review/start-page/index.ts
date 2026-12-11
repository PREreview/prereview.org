import { Effect, flow, Match, pipe } from 'effect'
import { format } from 'fp-ts-routing'
import * as RT from 'fp-ts/lib/ReaderTask.js'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import { type FormStore, getForm } from '../../../Domain/PreprintReviews/index.ts'
import {
  getPreprint,
  type IndeterminatePreprintId,
  type Preprints,
  PreprintTitle,
} from '../../../Domain/Preprints/index.ts'
import type { SupportedLocale } from '../../../locales/index.ts'
import { EffectToFpts } from '../../../RefactoringUtilities/index.ts'
import { writeReviewMatch, writeReviewReviewTypeMatch, writeReviewStartMatch } from '../../../routes.ts'
import type { User } from '../../../user.ts'
import { havingProblemsPage, pageNotFound } from '../../http-error.ts'
import { LogInResponse, type PageResponse, RedirectResponse } from '../../Response/index.ts'
import { ownPreprintPage } from '../own-preprint-page.ts'
import { ensurePreprintIsNotWithdrawn } from '../preprint-has-been-withdrawn.ts'
import { ensureUserIsNotAnAuthor } from '../user-is-author.ts'
import { carryOnPage } from './carry-on-page.ts'

export const writeReviewStart = ({
  id,
  locale,
  user,
}: {
  id: IndeterminatePreprintId
  locale: SupportedLocale
  user?: User
}): RT.ReaderTask<
  EffectToFpts.EffectEnv<FormStore.Store | Preprints>,
  PageResponse | RedirectResponse | LogInResponse
> =>
  pipe(
    EffectToFpts.toReaderTaskEither(Effect.flatMap(getPreprint(id), ensurePreprintIsNotWithdrawn)),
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
          RTE.apS(
            'user',
            pipe(
              RTE.fromNullable('no-session' as const)(user),
              RTE.chainEitherKW(flow(ensureUserIsNotAnAuthor(preprint), EffectToFpts.either)),
            ),
          ),
          RTE.bindW('form', ({ user }) => getForm(user.orcid, preprint.id)),
          RTE.apS('locale', RTE.of(locale)),
          RTE.matchW(
            error =>
              Match.value(error).pipe(
                Match.tag('IsAuthor', () => ownPreprintPage(preprint.id, writeReviewStartMatch.formatter, locale)),
                Match.literalsExhaustive({
                  'no-form': () =>
                    RedirectResponse({ location: format(writeReviewReviewTypeMatch.formatter, { id: preprint.id }) }),
                  'no-session': () =>
                    LogInResponse({ location: format(writeReviewStartMatch.formatter, { id: preprint.id }) }),
                  'form-unavailable': () => havingProblemsPage(locale),
                }),
              ),
            ({ form, locale }) =>
              carryOnPage(
                PreprintTitle({ id: preprint.id, language: preprint.title.language, title: preprint.title.text }),
                form,
                locale,
              ),
          ),
        ),
    ),
  )
