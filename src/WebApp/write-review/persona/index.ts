import { Effect, Match, Struct, pipe } from 'effect'
import { format } from 'fp-ts-routing'
import * as E from 'fp-ts/lib/Either.js'
import * as RT from 'fp-ts/lib/ReaderTask.js'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import * as D from 'io-ts/lib/Decoder.js'
import { P, match } from 'ts-pattern'
import {
  type Form,
  type FormStore,
  getForm,
  nextFormPath,
  saveForm,
  updateForm,
} from '../../../Domain/PreprintReviews/index.ts'
import {
  type IndeterminatePreprintId,
  type PreprintTitle,
  type Preprints,
  getPreprintTitle,
} from '../../../Domain/Preprints/index.ts'
import * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import { missingE } from '../../../form.ts'
import type { SupportedLocale } from '../../../locales/index.ts'
import { EffectToFpts } from '../../../RefactoringUtilities/index.ts'
import { writeReviewMatch } from '../../../routes.ts'
import type { User } from '../../../user.ts'
import { havingProblemsPage, pageNotFound } from '../../http-error.ts'
import { type PageResponse, RedirectResponse, type StreamlinePageResponse } from '../../Response/index.ts'
import { ensurePreprintTitleIsNotWithdrawn } from '../preprint-has-been-withdrawn.ts'
import { type PersonaForm, personaForm } from './persona-form.ts'

export const writeReviewPersona = ({
  body,
  id,
  locale,
  method,
  user,
}: {
  body: unknown
  id: IndeterminatePreprintId
  locale: SupportedLocale
  method: string
  user?: User
}): RT.ReaderTask<
  EffectToFpts.EffectEnv<FormStore.Store | Prereviewers.Prereviewers | Preprints>,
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
          RTE.let('locale', () => locale),
          RTE.let('preprint', () => preprint),
          RTE.apS('user', RTE.fromNullable('no-session' as const)(user)),
          RTE.bindW('form', ({ user }) => getForm(user.orcid, preprint.id)),
          RTE.let('method', () => method),
          RTE.let('body', () => body),
          RTE.bindW(
            'publicPersona',
            EffectToFpts.toReaderTaskEitherK(({ user }) => Prereviewers.getPublicPersona(user.orcid)),
          ),
          RTE.bindW(
            'pseudonymPersona',
            EffectToFpts.toReaderTaskEitherK(({ user }) => Prereviewers.getPseudonymPersona(user.orcid)),
          ),
          RTE.matchE(
            error =>
              RT.of(
                Match.value(error).pipe(
                  Match.tag('UnableToGetPersona', () => havingProblemsPage(locale)),
                  Match.literalsExhaustive({
                    'no-form': () =>
                      RedirectResponse({ location: format(writeReviewMatch.formatter, { id: preprint.id }) }),
                    'no-session': () =>
                      RedirectResponse({ location: format(writeReviewMatch.formatter, { id: preprint.id }) }),
                    'form-unavailable': () => havingProblemsPage(locale),
                  }),
                ),
              ),
            state =>
              match(state)
                .returnType<
                  RT.ReaderTask<
                    EffectToFpts.EffectEnv<FormStore.Store | Prereviewers.Prereviewers | Preprints>,
                    PageResponse | RedirectResponse | StreamlinePageResponse
                  >
                >()
                .with({ method: 'POST' }, handlePersonaForm)
                .otherwise(state => RT.of(showPersonaForm(state))),
          ),
        ),
    ),
  )

const showPersonaForm = ({
  form,
  locale,
  preprint,
  publicPersona,
  pseudonymPersona,
}: {
  form: Form
  locale: SupportedLocale
  preprint: PreprintTitle
  publicPersona: Prereviewers.PublicPersona
  pseudonymPersona: Prereviewers.PseudonymPersona
}) =>
  personaForm(preprint, { persona: E.right(form.persona) }, form.reviewType, publicPersona, pseudonymPersona, locale)

const showPersonaErrorForm = ({
  form,
  preprint,
  publicPersona,
  pseudonymPersona,
  originalForm,
  locale,
}: {
  form: PersonaForm
  preprint: PreprintTitle
  publicPersona: Prereviewers.PublicPersona
  pseudonymPersona: Prereviewers.PseudonymPersona
  originalForm: Form
  locale: SupportedLocale
}) => personaForm(preprint, form, originalForm.reviewType, publicPersona, pseudonymPersona, locale)

const handlePersonaForm = ({
  body,
  form,
  locale,
  preprint,
  user,
  publicPersona,
  pseudonymPersona,
}: {
  body: unknown
  form: Form
  locale: SupportedLocale
  preprint: PreprintTitle
  user: User
  publicPersona: Prereviewers.PublicPersona
  pseudonymPersona: Prereviewers.PseudonymPersona
}) =>
  pipe(
    RTE.right({ persona: pipe(PersonaFieldD.decode(body), E.mapLeft(missingE)) }),
    RTE.chainEitherK(fields =>
      pipe(
        E.Do,
        E.apS('persona', fields.persona),
        E.mapLeft(() => fields),
      ),
    ),
    RTE.map(updateForm(form)),
    RTE.chainFirstW(saveForm(user.orcid, preprint.id)),
    RTE.matchW(
      error =>
        match(error)
          .with('form-unavailable', () => havingProblemsPage(locale))
          .with({ persona: P.any }, thisForm =>
            showPersonaErrorForm({
              form: thisForm,
              preprint,
              publicPersona,
              pseudonymPersona,
              originalForm: form,
              locale,
            }),
          )
          .exhaustive(),
      form => RedirectResponse({ location: nextFormPath({ form, preprintId: preprint.id }) }),
    ),
  )

const PersonaFieldD = pipe(
  D.struct({
    persona: D.literal('public', 'pseudonym'),
  }),
  D.map(Struct.get('persona')),
)
