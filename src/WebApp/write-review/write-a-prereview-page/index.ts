import { Effect, flow, Match, pipe } from 'effect'
import * as RT from 'fp-ts/lib/ReaderTask.js'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import { type IndeterminatePreprintId, type Preprints, getPreprint } from '../../../Domain/Preprints/index.ts'
import type { SupportedLocale } from '../../../locales/index.ts'
import { EffectToFpts } from '../../../RefactoringUtilities/index.ts'
import { writeReviewMatch } from '../../../routes.ts'
import type { User } from '../../../user.ts'
import { havingProblemsPage, pageNotFound } from '../../http-error.ts'
import type { PageResponse } from '../../Response/index.ts'
import { ownPreprintPage } from '../own-preprint-page.ts'
import { ensurePreprintIsNotWithdrawn } from '../preprint-has-been-withdrawn.ts'
import { ensureUserIsNotAnAuthor } from '../user-is-author.ts'
import { withdrawnPreprintPage } from '../withdrawn-preprint-page.ts'
import { startPage } from './write-a-prereview-page.ts'

export const writeReview = ({
  id,
  locale,
  user,
}: {
  id: IndeterminatePreprintId
  locale: SupportedLocale
  user?: User
}): RT.ReaderTask<EffectToFpts.EffectEnv<Preprints>, PageResponse> =>
  pipe(
    EffectToFpts.toReaderTaskEither(Effect.flatMap(getPreprint(id), ensurePreprintIsNotWithdrawn)),
    RTE.matchEW(
      Match.valueTags({
        PreprintIsNotFound: () => RT.of(pageNotFound(locale)),
        PreprintHasBeenWithdrawn: ({ id }) => RT.of(withdrawnPreprintPage(id, writeReviewMatch.formatter, locale)),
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
          RTE.matchW(
            error =>
              Match.value(error).pipe(
                Match.tag('IsAuthor', () => ownPreprintPage(preprint.id, writeReviewMatch.formatter, locale)),
                Match.literalsExhaustive({
                  'no-session': () => startPage(preprint, locale, false),
                }),
              ),
            () => startPage(preprint, locale, true),
          ),
        ),
    ),
  )
