import { Array, Effect, Match, Option, pipe, Struct } from 'effect'
import * as RT from 'fp-ts/lib/ReaderTask.js'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import * as TE from 'fp-ts/lib/TaskEither.js'
import type { LanguageCode } from 'iso-639-1'
import * as L from 'logger-fp-ts'
import { createAuthorInvite } from '../../author-invite.ts'
import { Locale } from '../../Context.ts'
import { Email, OpenAlexWorks, ZenodoRecords } from '../../ExternalInteractions/index.ts'
import type { SupportedLocale } from '../../locales/index.ts'
import { EffectToFpts } from '../../RefactoringUtilities/index.ts'
import type { Doi } from '../../types/Doi.ts'
import type { EmailAddress } from '../../types/EmailAddress.ts'
import { Temporal, type OrcidId, type Pseudonym } from '../../types/index.ts'
import type { Name } from '../../types/Name.ts'
import type { Uuid } from '../../types/Uuid.ts'
import { Clubs, type ClubName } from '../Clubs/index.ts'
import { hasDoi, type PreprintTitle } from '../Preprints/index.ts'
import * as Prereviewers from '../Prereviewers/index.ts'
import { ReviewRequests } from '../ReviewRequests/index.ts'
import {
  formToCompetingInterests,
  formToContent,
  formToUseOfAi,
  getLicense,
  guessLanguage,
  type CompletedForm,
} from './legacy-completed-form.ts'
import { PreprintReviews } from './PreprintReviews.ts'
import {
  NotifyCommunitySlackOfPreprintReview,
  NotifyPreprintServerOfReview,
  NotifyReviewRequestersOfReview,
} from './Workflows/index.ts'

export interface NewPrereview {
  conduct: 'yes'
  otherAuthors: ReadonlyArray<{ name: Name; emailAddress: EmailAddress }>
  persona: Prereviewers.Persona
  club: Option.Option<Uuid>
  preprint: PreprintTitle
  content: ReturnType<typeof formToContent>
  competingInterests: ReturnType<typeof formToCompetingInterests>
  useOfAi: ReturnType<typeof formToUseOfAi>
  language: Option.Option<LanguageCode>
  license: 'CC0-1.0' | 'CC-BY-4.0'
  locale: SupportedLocale
  user: { orcidId: OrcidId.OrcidId; pseudonym: Pseudonym.Pseudonym }
}

export interface PublishPrereviewEnv {
  publishPrereview: (newPrereview: NewPrereview) => TE.TaskEither<'unavailable', [Doi, number]>
}

export const completedFormToNewPrereview = ({
  form,
  orcidId,
  preprint,
}: {
  form: CompletedForm
  orcidId: OrcidId.OrcidId
  preprint: PreprintTitle
}) =>
  pipe(
    RTE.Do,
    RTE.apS('locale', EffectToFpts.toReaderTaskEither(Locale)),
    RTE.apS('language', EffectToFpts.toReaderTaskEither(guessLanguage(form))),
    RTE.apSW('persona', EffectToFpts.toReaderTaskEither(Prereviewers.getPersona({ orcidId, persona: form.persona }))),
    RTE.apSW('pseudonymPersona', EffectToFpts.toReaderTaskEither(Prereviewers.getPseudonymPersona(orcidId))),
    RTE.map(
      ({ locale, language, persona, pseudonymPersona }) =>
        ({
          conduct: form.conduct,
          otherAuthors: form.moreAuthors === 'yes' ? form.otherAuthors : [],
          club: Option.fromNullishOr(form.club),
          language,
          license: getLicense(form),
          locale,
          persona,
          preprint,
          content: formToContent(form),
          competingInterests: formToCompetingInterests(form),
          useOfAi: formToUseOfAi(form),
          user: { orcidId, pseudonym: pseudonymPersona.pseudonym },
        }) satisfies NewPrereview,
    ),
  )

export const publishPrereview = (newPrereview: NewPrereview) =>
  pipe(
    EffectToFpts.toReaderTaskEither(
      Effect.gen(function* () {
        const clubs = yield* Clubs

        const club = yield* Effect.transposeOption(Option.map(newPrereview.club, clubs.getClubName))

        return { ...newPrereview, club }
      }).pipe(Effect.catchTag('ClubNotFound', () => Effect.fail('unavailable' as const))),
    ),
    RTE.chainW(newPrereview => EffectToFpts.toReaderTaskEither(createAndPublishRecord(newPrereview))),
    RTE.chainFirstW(([doi, id]) => EffectToFpts.toReaderTaskEither(importPublishedPrereview(newPrereview, doi, id))),
    RTE.chainFirstReaderTaskKW(([, review]) =>
      RT.asksReaderTaskW((env: EffectToFpts.EffectEnv<Locale | Email.Email> & L.LoggerEnv) =>
        pipe(
          newPrereview.otherAuthors,
          RT.traverseSeqArray(otherAuthor =>
            pipe(
              createAuthorInvite({ status: 'open', emailAddress: otherAuthor.emailAddress, review }),
              RTE.chainTaskEitherK(authorInviteId =>
                pipe(
                  EffectToFpts.toTaskEither(
                    Email.inviteAuthor({
                      person: otherAuthor,
                      authorInviteId,
                      newPrereview: {
                        ...newPrereview,
                        author: Prereviewers.getPersonaName(newPrereview.persona),
                      },
                    }),
                    env.runtime,
                  ),
                  TE.mapLeft(() => 'unavailable' as const),
                ),
              ),
              RTE.matchEW(
                () => RT.fromReaderIO(L.error('Failed to invite author to a review')),
                () => RT.of(undefined),
              ),
            ),
          ),
        ),
      ),
    ),
    RTE.chainFirstReaderTaskKW(([, reviewId]) =>
      EffectToFpts.toReaderTaskEither(
        Effect.all(
          [
            NotifyCommunitySlackOfPreprintReview.execute({ reviewId }, { discard: true }),
            NotifyPreprintServerOfReview.execute({ reviewId }, { discard: true }),
            NotifyReviewRequestersOfReview.execute({ reviewId }, { discard: true }),
          ],
          { concurrency: 'unbounded' },
        ),
      ),
    ),
  )

const importPublishedPrereview = (newPrereview: NewPrereview, doi: Doi, id: number) =>
  Effect.gen(function* () {
    const preprintReviews = yield* PreprintReviews
    const language = yield* Effect.fromOption(newPrereview.language)
    const topics = hasDoi(newPrereview.preprint.id)
      ? yield* OpenAlexWorks.OpenAlexWorks.getTopics(newPrereview.preprint.id)
      : []
    const published = yield* Temporal.currentInstant

    yield* preprintReviews.importPreprintReview({
      id,
      doi,
      authors: [
        Prereviewers.matchPersona(newPrereview.persona, {
          onPublic: persona => ({
            _tag: 'PublicPersona' as const,
            name: Option.some(persona.displayName),
            orcidId: persona.orcidId,
          }),
          onPseudonym: () => ({ _tag: 'PseudonymPersona' as const, orcidId: newPrereview.user.orcidId }),
        }),
      ],
      otherAuthors: newPrereview.otherAuthors.length,
      ...Option.match(newPrereview.club, { onNone: () => ({}), onSome: club => ({ club }) }),
      language,
      topics,
      published,
      license: newPrereview.license,
      preprint: newPrereview.preprint.id,
      live: false,
      useOfAi: newPrereview.useOfAi,
      competingInterests: newPrereview.competingInterests,
      content: newPrereview.content,
    })
  }).pipe(Effect.ignore({ message: 'Failed to import preprint review after publication', log: 'Error' }))

const createAndPublishRecord = (newPrereview: Omit<NewPrereview, 'club'> & { club: Option.Option<ClubName> }) =>
  pipe(
    Effect.gen(function* () {
      const subjects = yield* pipe(
        hasDoi(newPrereview.preprint.id) ? OpenAlexWorks.getCategories(newPrereview.preprint.id) : Effect.succeed([]),
        Effect.match({
          onFailure: () => [],
          onSuccess: Array.map(category => ({ id: category.id, name: category.display_name })),
        }),
      )
      const requested = yield* ReviewRequests.doesAPreprintHaveAReviewRequest(newPrereview.preprint.id)

      const { recordId, doi } = yield* ZenodoRecords.createRecordForPreprintReview({
        persona: newPrereview.persona,
        anonymousAuthors: newPrereview.otherAuthors.length,
        club: newPrereview.club,
        language: newPrereview.language,
        content: Match.valueTags(newPrereview.content, {
          Full: content => content,
          Structured: content => ({ _tag: 'Structured' as const, questions: Struct.omit(content, ['_tag']) }),
        }),
        competingInterests: newPrereview.competingInterests,
        useOfAi: newPrereview.useOfAi,
        license: newPrereview.license,
        requested,
        preprint: { id: newPrereview.preprint.id, title: newPrereview.preprint.title },
        subjects,
      })

      yield* ZenodoRecords.publishRecordForPreprintReview(recordId)

      return [doi, recordId] as [Doi, number]
    }),
    Effect.tapError(error => Effect.logError('Unable to create record on Zenodo').pipe(Effect.annotateLogs({ error }))),
    Effect.catch(() => Effect.fail('unavailable' as const)),
  )
