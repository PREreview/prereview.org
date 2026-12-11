import { Array, Effect, Match, Option, String, Struct, flow, pipe } from 'effect'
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
import { getInput, invalidE, missingE } from '../../../form.ts'
import type { SupportedLocale } from '../../../locales/index.ts'
import { EffectToFpts } from '../../../RefactoringUtilities/index.ts'
import { writeReviewAddAuthorsMatch, writeReviewMatch } from '../../../routes.ts'
import { EmailAddressC } from '../../../types/EmailAddress.ts'
import { type Name, NameC } from '../../../types/Name.ts'
import type { User } from '../../../user.ts'
import { havingProblemsPage, pageNotFound } from '../../http-error.ts'
import { type PageResponse, RedirectResponse, type StreamlinePageResponse } from '../../Response/index.ts'
import { ensurePreprintTitleIsNotWithdrawn } from '../preprint-has-been-withdrawn.ts'
import { changeAuthorForm } from './change-author-form.ts'

export const writeReviewChangeAuthor = ({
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
          RTE.apS('locale', RTE.of(locale)),
          RTE.let('preprint', () => preprint),
          RTE.let('method', () => method),
          RTE.let('body', () => body),
          RTE.let('number', () => number),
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
              Match.value(state).pipe(
                Match.when({ method: 'POST' }, handleChangeAuthorForm),
                Match.orElse(state =>
                  RT.of(
                    changeAuthorForm({
                      ...state,
                      form: {
                        name: E.right(state.author.name),
                        emailAddress: E.right(state.author.emailAddress),
                      },
                    }),
                  ),
                ),
              ),
          ),
        ),
    ),
  )

const handleChangeAuthorForm = ({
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
    RTE.let('name', () => pipe(NameFieldD.decode(body), E.mapLeft(missingE))),
    RTE.let('emailAddress', () =>
      pipe(
        EmailAddressFieldD.decode(body),
        E.mapLeft(error =>
          match(getInput('emailAddress')(error))
            .with(P.union(P.when(Option.isNone), { value: '' }), () => missingE())
            .with({ value: P.select() }, invalidE)
            .exhaustive(),
        ),
      ),
    ),
    RTE.chainEitherK(fields =>
      pipe(
        E.Do,
        E.apS('name', fields.name),
        E.apS('emailAddress', fields.emailAddress),
        E.mapLeft(() => fields),
      ),
    ),
    RTE.chainW(author =>
      pipe(
        RTE.Do,
        RTE.apS(
          'otherAuthors',
          RTE.fromOption(() => 'form-unavailable' as const)(Array.replace(form.otherAuthors ?? [], number - 1, author)),
        ),
        RTE.map(updateForm(form)),
        RTE.chainFirst(saveForm(user.orcid, preprint.id)),
      ),
    ),
    RTE.matchW(
      error =>
        match(error)
          .with('form-unavailable', () => havingProblemsPage(locale))
          .with({ name: P.any }, error => changeAuthorForm({ author, form: error, number, preprint, locale }))
          .exhaustive(),
      () => RedirectResponse({ location: format(writeReviewAddAuthorsMatch.formatter, { id: preprint.id }) }),
    ),
  )

const NameFieldD = pipe(D.struct({ name: NameC }), D.map(Struct.get('name')))

const EmailAddressFieldD = pipe(
  D.struct({ emailAddress: pipe(D.string, D.map(String.trim), D.compose(EmailAddressC)) }),
  D.map(Struct.get('emailAddress')),
)
