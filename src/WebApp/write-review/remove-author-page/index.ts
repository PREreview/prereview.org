import { Array, Effect, Match, Option, Struct, flow, pipe } from 'effect'
import { format } from 'fp-ts-routing'
import * as E from 'fp-ts/lib/Either.js'
import * as RT from 'fp-ts/lib/ReaderTask.js'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import * as D from 'io-ts/lib/Decoder.js'
import { P, match } from 'ts-pattern'
import { type Form, type FormStore, getForm, saveForm, updateForm } from '../../../Domain/PreprintReviews/index.ts'
import {
  type IndeterminatePreprintId,
  type PreprintTitle,
  type Preprints,
  getPreprintTitle,
} from '../../../Domain/Preprints/index.ts'
import { missingE } from '../../../form.ts'
import type { SupportedLocale } from '../../../locales/index.ts'
import { EffectToFpts } from '../../../RefactoringUtilities/index.ts'
import { writeReviewAddAuthorsMatch, writeReviewMatch } from '../../../routes.ts'
import type { Name } from '../../../types/Name.ts'
import type { User } from '../../../user.ts'
import { havingProblemsPage, pageNotFound } from '../../http-error.ts'
import { type PageResponse, RedirectResponse, type StreamlinePageResponse } from '../../Response/index.ts'
import { ensurePreprintTitleIsNotWithdrawn } from '../preprint-has-been-withdrawn.ts'
import { removeAuthorForm } from './remove-author-form.ts'

export const writeReviewRemoveAuthor = ({
  body,
  id,
  locale,
  method,
  number,
  user,
}: {
  body: unknown
  id: IndeterminatePreprintId
  locale: SupportedLocale
  method: string
  number: number
  user?: User
}): RT.ReaderTask<
  EffectToFpts.EffectEnv<FormStore.Store | Preprints>,
  PageResponse | RedirectResponse | StreamlinePageResponse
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
          RTE.apS('user', RTE.fromNullable('no-session' as const)(user)),
          RTE.let('preprint', () => preprint),
          RTE.let('method', () => method),
          RTE.let('body', () => body),
          RTE.let('number', () => number),
          RTE.apS('locale', RTE.of(locale)),
          RTE.bindW(
            'form',
            flow(
              ({ preprint, user }) => getForm(user.orcid, preprint.id),
              RTE.filterOrElseW(
                form => form.moreAuthors === 'yes',
                () => 'not-found' as const,
              ),
            ),
          ),
          RTE.bindW(
            'author',
            RTE.fromOptionK(() => 'no-author' as const)(
              flow(
                Option.liftNullishOr(({ form }) => form.otherAuthors),
                Option.flatMap(Array.get(number - 1)),
              ),
            ),
          ),
          RTE.matchEW(
            error =>
              RT.of(
                Match.value(error).pipe(
                  Match.literalsExhaustive({
                    'no-author': () =>
                      RedirectResponse({ location: format(writeReviewAddAuthorsMatch.formatter, { id: preprint.id }) }),
                    'no-form': () =>
                      RedirectResponse({ location: format(writeReviewMatch.formatter, { id: preprint.id }) }),
                    'no-session': () =>
                      RedirectResponse({ location: format(writeReviewMatch.formatter, { id: preprint.id }) }),
                    'not-found': () => pageNotFound(locale),
                    'form-unavailable': () => havingProblemsPage(locale),
                  }),
                ),
              ),
            state =>
              match(state)
                .with({ method: 'POST' }, handleRemoveAuthorForm)
                .otherwise(state => RT.of(removeAuthorForm({ ...state, form: { removeAuthor: E.right(undefined) } }))),
          ),
        ),
    ),
  )

const handleRemoveAuthorForm = ({
  author,
  body,
  form,
  number,
  preprint,
  user,
  locale,
}: {
  author: { name: Name }
  body: unknown
  form: Form
  number: number
  preprint: PreprintTitle
  user: User
  locale: SupportedLocale
}) =>
  pipe(
    RTE.Do,
    RTE.let('removeAuthor', () => pipe(RemoveAuthorFieldD.decode(body), E.mapLeft(missingE))),
    RTE.chainEitherK(fields =>
      pipe(
        E.Do,
        E.apS('removeAuthor', fields.removeAuthor),
        E.mapLeft(() => fields),
      ),
    ),
    RTE.chainW(({ removeAuthor }) =>
      Match.value(removeAuthor).pipe(
        Match.literalsExhaustive({
          yes: () =>
            pipe(
              RTE.Do,
              RTE.apS(
                'otherAuthors',
                RTE.fromOption(() => 'form-unavailable' as const)(
                  Option.map(Array.get(form.otherAuthors ?? [], number - 1), () =>
                    Array.remove(form.otherAuthors ?? [], number - 1),
                  ),
                ),
              ),
              RTE.map(updateForm(form)),
              RTE.chainFirst(saveForm(user.orcid, preprint.id)),
            ),
          no: () => RTE.of(form),
        }),
      ),
    ),
    RTE.matchW(
      error =>
        match(error)
          .with('form-unavailable', () => havingProblemsPage(locale))
          .with({ removeAuthor: P.any }, error => removeAuthorForm({ author, form: error, number, preprint, locale }))
          .exhaustive(),
      () => RedirectResponse({ location: format(writeReviewAddAuthorsMatch.formatter, { id: preprint.id }) }),
    ),
  )

const RemoveAuthorFieldD = pipe(
  D.struct({
    removeAuthor: D.literal('yes', 'no'),
  }),
  D.map(Struct.get('removeAuthor')),
)
