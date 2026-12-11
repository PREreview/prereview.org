import { Match, Struct, flow, pipe } from 'effect'
import { format } from 'fp-ts-routing'
import * as E from 'fp-ts/lib/Either.js'
import * as RT from 'fp-ts/lib/ReaderTask.js'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import * as D from 'io-ts/lib/Decoder.js'
import { P, match } from 'ts-pattern'
import {
  type Form,
  type FormStore,
  createForm,
  getForm,
  nextFormPath,
  saveForm,
  updateForm,
} from '../../../Domain/PreprintReviews/index.ts'
import {
  type IndeterminatePreprintId,
  type PreprintTitle,
  type Preprints,
  getPreprint,
} from '../../../Domain/Preprints/index.ts'
import { missingE } from '../../../form.ts'
import type { SupportedLocale } from '../../../locales/index.ts'
import { EffectToFpts } from '../../../RefactoringUtilities/index.ts'
import { writeReviewMatch, writeReviewReviewTypeMatch } from '../../../routes.ts'
import type { User } from '../../../user.ts'
import { havingProblemsPage, pageNotFound } from '../../http-error.ts'
import {
  LogInResponse,
  type PageResponse,
  RedirectResponse,
  type StreamlinePageResponse,
} from '../../Response/index.ts'
import { ownPreprintPage } from '../own-preprint-page.ts'
import { ensureUserIsNotAnAuthor } from '../user-is-author.ts'
import { withdrawnPreprintPage } from '../withdrawn-preprint-page.ts'
import { reviewTypeForm } from './review-type-form.ts'

export const writeReviewReviewType = ({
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
  EffectToFpts.EffectEnv<FormStore.Store | Preprints>,
  PageResponse | StreamlinePageResponse | RedirectResponse | LogInResponse
> =>
  pipe(
    EffectToFpts.toReaderTaskEither(getPreprint(id)),
    RTE.matchEW(
      Match.valueTags({
        PreprintIsNotFound: () => RT.of(pageNotFound(locale)),
        PreprintIsUnavailable: () => RT.of(havingProblemsPage(locale)),
      }),
      Match.valueTags({
        WithdrawnPreprint: preprint =>
          RT.of(withdrawnPreprintPage(preprint.id, writeReviewReviewTypeMatch.formatter, locale)),
        Preprint: preprint =>
          pipe(
            RTE.Do,
            RTE.let(
              'preprint',
              () =>
                ({
                  id: preprint.id,
                  title: preprint.title.text,
                  language: preprint.title.language,
                }) satisfies PreprintTitle,
            ),
            RTE.apS(
              'user',
              pipe(
                RTE.fromNullable('no-session' as const)(user),
                RTE.chainEitherKW(flow(ensureUserIsNotAnAuthor(preprint), EffectToFpts.either)),
              ),
            ),
            RTE.bindW(
              'form',
              flow(
                ({ user }) => getForm(user.orcid, preprint.id),
                RTE.orElse(() => RTE.of(createForm())),
              ),
            ),
            RTE.let('body', () => body),
            RTE.let('method', () => method),
            RTE.let('locale', () => locale),
            RTE.matchEW(
              error =>
                RT.of(
                  Match.value(error).pipe(
                    Match.tag('IsAuthor', () =>
                      ownPreprintPage(preprint.id, writeReviewReviewTypeMatch.formatter, locale),
                    ),
                    Match.literalsExhaustive({
                      'no-session': () =>
                        LogInResponse({ location: format(writeReviewMatch.formatter, { id: preprint.id }) }),
                    }),
                  ),
                ),
              state =>
                match(state)
                  .returnType<
                    RT.ReaderTask<
                      EffectToFpts.EffectEnv<FormStore.Store>,
                      PageResponse | StreamlinePageResponse | RedirectResponse
                    >
                  >()
                  .with({ method: 'POST' }, handleReviewTypeForm)
                  .otherwise(state => RT.of(showReviewTypeForm(state))),
            ),
          ),
      }),
    ),
  )

const showReviewTypeForm = ({
  form,
  locale,
  preprint,
}: {
  form: Form
  locale: SupportedLocale
  preprint: PreprintTitle
}) =>
  reviewTypeForm(
    preprint,
    { reviewType: E.right(form.alreadyWritten === 'yes' ? 'already-written' : form.reviewType) },
    locale,
  )

const handleReviewTypeForm = ({
  body,
  form,
  locale,
  preprint,
  user,
}: {
  body: unknown
  form: Form
  locale: SupportedLocale
  preprint: PreprintTitle
  user: User
}) =>
  pipe(
    RTE.right({ reviewType: pipe(ReviewTypeFieldD.decode(body), E.mapLeft(missingE)) }),
    RTE.chainEitherK(fields =>
      pipe(
        E.Do,
        E.apS('reviewType', fields.reviewType),
        E.mapLeft(() => fields),
      ),
    ),
    RTE.map(
      flow(
        fields =>
          Match.value(fields.reviewType).pipe(
            Match.withReturnType<Form>(),
            Match.literalsExhaustive({
              questions: reviewType => ({ alreadyWritten: 'no', reviewType }),
              freeform: reviewType => ({ alreadyWritten: 'no', reviewType }),
              'already-written': () => ({ alreadyWritten: 'yes', reviewType: undefined }),
            }),
          ),
        updateForm(form),
      ),
    ),
    RTE.chainFirstW(saveForm(user.orcid, preprint.id)),
    RTE.matchW(
      error =>
        match(error)
          .with('form-unavailable', () => havingProblemsPage(locale))
          .with({ reviewType: P.any }, form => reviewTypeForm(preprint, form, locale))
          .exhaustive(),
      form => RedirectResponse({ location: nextFormPath({ form, preprintId: preprint.id }) }),
    ),
  )

const ReviewTypeFieldD = pipe(
  D.struct({
    reviewType: D.literal('questions', 'freeform', 'already-written'),
  }),
  D.map(Struct.get('reviewType')),
)
