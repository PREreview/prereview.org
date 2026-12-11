import { Array, Effect, flow, Match, Option, pipe } from 'effect'
import { format } from 'fp-ts-routing'
import * as RT from 'fp-ts/lib/ReaderTask.js'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import { match } from 'ts-pattern'
import { type Form, type FormStore, getForm, nextFormPath } from '../../../Domain/PreprintReviews/index.ts'
import {
  getPreprintTitle,
  type IndeterminatePreprintId,
  type Preprints,
  type PreprintTitle,
} from '../../../Domain/Preprints/index.ts'
import type { SupportedLocale } from '../../../locales/index.ts'
import { EffectToFpts } from '../../../RefactoringUtilities/index.ts'
import { writeReviewAddAuthorMatch, writeReviewMatch } from '../../../routes.ts'
import type { User } from '../../../user.ts'
import { havingProblemsPage, pageNotFound } from '../../http-error.ts'
import {
  type LogInResponse,
  type PageResponse,
  RedirectResponse,
  type StreamlinePageResponse,
} from '../../Response/index.ts'
import { ensurePreprintTitleIsNotWithdrawn } from '../preprint-has-been-withdrawn.ts'
import { addAuthorsForm } from './add-authors-form.ts'

export const writeReviewAddAuthors = ({
  id,
  locale,
  method,
  user,
}: {
  id: IndeterminatePreprintId
  locale: SupportedLocale
  method: string
  user?: User
}): RT.ReaderTask<
  EffectToFpts.EffectEnv<FormStore.Store | Preprints>,
  LogInResponse | PageResponse | RedirectResponse | StreamlinePageResponse
> =>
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
          RTE.apS('user', pipe(RTE.fromNullable('no-session' as const)(user))),
          RTE.apS('locale', RTE.of(locale)),
          RTE.let('preprint', () => preprint),
          RTE.let('method', () => method),
          RTE.bindW('form', ({ preprint, user }) => getForm(user.orcid, preprint.id)),
          RTE.let(
            'authors',
            flow(
              Option.liftNullishOr(({ form }) => form.otherAuthors),
              Option.filter(Array.isReadonlyArrayNonEmpty),
            ),
          ),
          RTE.matchW(
            error =>
              Match.value(error).pipe(
                Match.literalsExhaustive({
                  'no-form': () =>
                    RedirectResponse({ location: format(writeReviewMatch.formatter, { id: preprint.id }) }),
                  'no-session': () =>
                    RedirectResponse({ location: format(writeReviewMatch.formatter, { id: preprint.id }) }),
                  'form-unavailable': () => havingProblemsPage(locale),
                }),
              ),
            state =>
              match(state)
                .with({ form: { moreAuthors: 'yes' }, authors: { _tag: 'None' } }, () =>
                  RedirectResponse({ location: format(writeReviewAddAuthorMatch.formatter, { id: preprint.id }) }),
                )
                .with({ form: { moreAuthors: 'yes' }, authors: { _tag: 'Some' }, method: 'POST' }, handleAddAuthorsForm)
                .with({ form: { moreAuthors: 'yes' }, authors: { _tag: 'Some' } }, state =>
                  addAuthorsForm({
                    ...state,
                    authors: state.authors.value,
                    locale: state.locale,
                  }),
                )
                .otherwise(({ locale }) => pageNotFound(locale)),
          ),
        ),
    ),
  )

const handleAddAuthorsForm = ({ form, preprint }: { form: Form; preprint: PreprintTitle }) =>
  RedirectResponse({
    location: nextFormPath({ form, preprintId: preprint.id }),
  })
