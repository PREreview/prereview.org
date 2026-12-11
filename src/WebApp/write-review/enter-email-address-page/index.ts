import { Effect, Match, Option, String, Struct, flow, pipe } from 'effect'
import { format } from 'fp-ts-routing'
import * as E from 'fp-ts/lib/Either.js'
import * as RT from 'fp-ts/lib/ReaderTask.js'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import * as D from 'io-ts/lib/Decoder.js'
import { P, match } from 'ts-pattern'
import type { Locale } from '../../../Context.ts'
import {
  ContactEmailAddresses,
  type UnverifiedContactEmailAddress,
} from '../../../Domain/ContactEmailAddresses/index.ts'
import { type FormStore, getForm, nextFormPath } from '../../../Domain/PreprintReviews/index.ts'
import {
  type IndeterminatePreprintId,
  type PreprintTitle,
  type Preprints,
  getPreprintTitle,
} from '../../../Domain/Preprints/index.ts'
import { type InvalidE, type MissingE, getInput, invalidE, missingE } from '../../../form.ts'
import type { SupportedLocale } from '../../../locales/index.ts'
import { EffectToFpts } from '../../../RefactoringUtilities/index.ts'
import { writeReviewMatch, writeReviewNeedToVerifyEmailAddressMatch, writeReviewPublishMatch } from '../../../routes.ts'
import { type EmailAddress, EmailAddressC } from '../../../types/EmailAddress.ts'
import type { User } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { havingProblemsPage, pageNotFound } from '../../http-error.ts'
import { type PageResponse, RedirectResponse, type StreamlinePageResponse } from '../../Response/index.ts'
import { ensurePreprintTitleIsNotWithdrawn } from '../preprint-has-been-withdrawn.ts'
import { enterEmailAddressPage } from './enter-email-address-page.ts'

export const writeReviewEnterEmailAddress = ({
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
  EffectToFpts.EffectEnv<FormStore.Store | ContactEmailAddresses | Locale | Preprints>,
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
          RTE.bindW(
            'contactEmailAddress',
            EffectToFpts.toReaderTaskEitherK(
              Effect.fnUntraced(
                function* ({ user }) {
                  const contactEmailAddresses = yield* ContactEmailAddresses
                  return yield* contactEmailAddresses.getContactEmailAddress(user.orcid)
                },
                Effect.catchTag('ContactEmailAddressIsNotFound', () => Effect.succeed(undefined)),
              ),
            ),
          ),
          RTE.let('method', () => method),
          RTE.let('body', () => body),
          RTE.matchEW(
            error =>
              RT.of(
                Match.value(error).pipe(
                  Match.tag('UnableToQuery', () => havingProblemsPage(locale)),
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
                .with({ contactEmailAddress: { _tag: 'VerifiedContactEmailAddress' } }, state =>
                  RT.of(RedirectResponse({ location: nextFormPath({ form: state.form, preprintId: preprint.id }) })),
                )
                .with(
                  {
                    contactEmailAddress: P.union({ _tag: 'UnverifiedContactEmailAddress' }, undefined),
                    method: 'POST',
                  },
                  handleEnterEmailAddressForm,
                )
                .with({ contactEmailAddress: P.union({ _tag: 'UnverifiedContactEmailAddress' }, undefined) }, state =>
                  RT.of(showEnterEmailAddressForm(state)),
                )
                .exhaustive(),
          ),
        ),
    ),
  )

const showEnterEmailAddressForm = ({
  contactEmailAddress,
  locale,
  preprint,
}: {
  contactEmailAddress?: UnverifiedContactEmailAddress
  locale: SupportedLocale
  preprint: PreprintTitle
}) => enterEmailAddressPage(preprint, { emailAddress: E.right(contactEmailAddress?.value) }, locale)

const handleEnterEmailAddressForm = ({
  body,
  locale,
  preprint,
  user,
}: {
  body: unknown
  locale: SupportedLocale
  preprint: PreprintTitle
  user: User
}) =>
  pipe(
    RTE.fromEither(EmailAddressFieldD.decode(body)),
    RTE.mapLeft(error => ({
      emailAddress: match(getInput('emailAddress')(error))
        .returnType<E.Either<MissingE | InvalidE, never>>()
        .with(P.union(P.when(Option.isNone), { value: '' }), () => pipe(missingE(), E.left))
        .with({ value: P.select() }, flow(invalidE, E.left))
        .exhaustive(),
    })),
    RTE.matchEW(
      form => RT.of(enterEmailAddressPage(preprint, form, locale)),
      EffectToFpts.toReaderTaskK(
        Effect.fnUntraced(
          function* (emailAddress: EmailAddress) {
            const contactEmailAddresses = yield* ContactEmailAddresses

            yield* contactEmailAddresses.startVerificationOfContactEmailAddress({
              orcidId: user.orcid,
              emailAddress,
              resumeAt: format(writeReviewPublishMatch.formatter, { id: preprint.id }) as `/${string}`,
            })

            return RedirectResponse({
              location: format(writeReviewNeedToVerifyEmailAddressMatch.formatter, { id: preprint.id }),
            })
          },
          Effect.catchTags({
            UnableToHandleCommand: () => HavingProblemsPage,
            ContactEmailAddressHasAlreadyBeenVerified: () =>
              Effect.succeed(
                RedirectResponse({ location: format(writeReviewPublishMatch.formatter, { id: preprint.id }) }),
              ),
          }),
        ),
      ),
    ),
  )

const EmailAddressFieldD = pipe(
  D.struct({ emailAddress: pipe(D.string, D.map(String.trim), D.compose(EmailAddressC)) }),
  D.map(Struct.get('emailAddress')),
)
