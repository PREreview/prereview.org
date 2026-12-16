import { Array, Match, Option, String, flow, identity, pipe } from 'effect'
import * as R from 'fp-ts/lib/Reader.js'
import type * as RT from 'fp-ts/lib/ReaderTask.js'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import type * as T from 'fp-ts/lib/Task.js'
import type * as TE from 'fp-ts/lib/TaskEither.js'
import * as D from 'io-ts/lib/Decoder.js'
import * as L from 'logger-fp-ts'
import type { URL } from 'node:url'
import { P, match } from 'ts-pattern'
import {
  type DepositMetadata,
  type EmptyDeposition,
  type ZenodoAuthenticatedEnv,
  createEmptyDeposition,
  publishDeposition,
  updateDeposition,
  uploadFile,
} from 'zenodo-ts'
import type { ClubName } from '../../Domain/Clubs/index.ts'
import type { NewPrereview } from '../../Domain/PreprintReviews/index.ts'
import type { IndeterminatePreprintId, PreprintId } from '../../Domain/Preprints/index.ts'
import { plainText } from '../../html.ts'
import { type PublicUrlEnv, toUrl } from '../../public-url.ts'
import * as Routes from '../../routes.ts'
import { type Doi, isDoi } from '../../types/Doi.ts'
import type { Name } from '../../types/Name.ts'

export interface GetPreprintSubjectsEnv {
  getPreprintSubjects: (preprint: PreprintId) => T.Task<ReadonlyArray<{ id: URL; name: Name }>>
}

export interface IsReviewRequestedEnv {
  isReviewRequested: (preprint: PreprintId) => TE.TaskEither<'unavailable', boolean>
}

const getPreprintSubjects = (
  preprint: PreprintId,
): RT.ReaderTask<GetPreprintSubjectsEnv, ReadonlyArray<{ id: URL; name: Name }>> =>
  R.asks(({ getPreprintSubjects }) => getPreprintSubjects(preprint))

const isReviewRequested = (preprint: PreprintId): RTE.ReaderTaskEither<IsReviewRequestedEnv, 'unavailable', boolean> =>
  R.asks(({ isReviewRequested }) => isReviewRequested(preprint))

export const createRecordOnZenodo: (
  newPrereview: Omit<NewPrereview, 'club'> & { club: Option.Option<ClubName> },
) => RTE.ReaderTaskEither<
  PublicUrlEnv & ZenodoAuthenticatedEnv & GetPreprintSubjectsEnv & IsReviewRequestedEnv & L.LoggerEnv,
  'unavailable',
  [Doi, number]
> = newPrereview =>
  pipe(
    createEmptyDeposition(),
    RTE.bindTo('deposition'),
    RTE.apSW('subjects', RTE.rightReaderTask(getPreprintSubjects(newPrereview.preprint.id))),
    RTE.apSW('requested', isReviewRequested(newPrereview.preprint.id)),
    RTE.bindW(
      'metadata',
      RTE.fromReaderK(({ subjects, deposition, requested }) =>
        createDepositMetadata(deposition, newPrereview, subjects, requested),
      ),
    ),
    RTE.chainW(({ deposition, metadata }) => updateDeposition(metadata, deposition)),
    RTE.chainFirstW(
      uploadFile({
        name: 'review.html',
        content: newPrereview.review.toString(),
      }),
    ),
    RTE.chainW(publishDeposition),
    RTE.orElseFirstW(
      RTE.fromReaderIOK(
        flow(
          error => ({
            error: match(error)
              .with(P.instanceOf(Error), error => error.message)
              .with({ status: P.number }, response => `${response.status} ${response.statusText}`)
              .with({ _tag: P.string }, D.draw)
              .with(P.string, identity)
              .exhaustive(),
          }),
          L.errorP('Unable to create record on Zenodo'),
        ),
      ),
    ),
    RTE.bimap(
      () => 'unavailable',
      deposition => [deposition.metadata.doi, deposition.id],
    ),
  )

function createDepositMetadata(
  deposition: EmptyDeposition,
  newPrereview: Omit<NewPrereview, 'club'> & { club: Option.Option<ClubName> },
  subjects: ReadonlyArray<{ id: URL; name: Name }>,
  requested: boolean,
) {
  return pipe(
    toUrl(Routes.Review, { id: deposition.id }),
    R.map(
      url =>
        ({
          upload_type: 'publication',
          publication_type: 'peerreview',
          title: plainText`${newPrereview.structured ? 'Structured ' : ''}PREreview of “${
            newPrereview.preprint.title
          }”`.toString(),
          creators: pipe(
            Array.of(
              Match.valueTags(newPrereview.persona, {
                PublicPersona: persona => ({ name: persona.displayName, orcid: persona.orcidId }),
                PseudonymPersona: persona => ({ name: persona.pseudonym }),
              }),
            ),
            Array.appendAll(
              match(newPrereview.otherAuthors.length)
                .with(P.number.gt(1), anonymous => [{ name: `${anonymous} other authors` }])
                .with(1, () => [{ name: '1 other author' }])
                .otherwise(() => []),
            ),
          ),
          contributors: Option.match(newPrereview.club, {
            onSome: club => [{ name: club.name, type: 'ResearchGroup' }],
            onNone: () => undefined,
          }),
          language: Option.getOrUndefined(newPrereview.language),
          description: `<p><strong>This Zenodo record is a permanently preserved version of a ${
            newPrereview.structured ? 'Structured ' : ''
          }PREreview. You can view the complete PREreview at <a href="${url.href}">${url.href}</a>.</strong></p>

${newPrereview.review.toString()}`,
          license: match(newPrereview.license)
            .with('CC-BY-4.0', () => 'cc-by-4.0')
            .with('CC0-1.0', () => 'cc-zero')
            .exhaustive(),
          communities: [{ identifier: 'prereview-reviews' }],
          keywords: pipe(
            [
              requested ? 'Requested PREreview' : undefined,
              newPrereview.structured ? 'Structured PREreview' : undefined,
            ],
            Array.filter(String.isString),
            Array.match({ onEmpty: () => undefined, onNonEmpty: value => [...value] }),
          ),
          related_identifiers: [
            {
              ...toExternalIdentifier(newPrereview.preprint.id),
              relation: 'reviews',
              resource_type: 'publication-preprint',
            },
            {
              identifier: url.href,
              relation: 'isIdenticalTo',
              resource_type: 'publication-peerreview',
              scheme: 'url',
            },
          ],
          subjects: pipe(
            [...subjects],
            Array.match({
              onEmpty: () => undefined,
              onNonEmpty: Array.map(({ id, name }) => ({ term: name, identifier: id.href, scheme: 'url' })),
            }),
          ),
        }) satisfies DepositMetadata,
    ),
  )
}

export function toExternalIdentifier(preprint: IndeterminatePreprintId) {
  return match(preprint)
    .with({ _tag: 'KtisisPreprintId' }, preprint => ({
      scheme: 'handle',
      identifier: preprint.value,
    }))
    .with({ _tag: 'PhilsciPreprintId' }, preprint => ({
      scheme: 'url',
      identifier: `https://philsci-archive.pitt.edu/${preprint.value}/`,
    }))
    .with({ value: P.when(isDoi) }, preprint => ({
      scheme: 'doi',
      identifier: preprint.value,
    }))
    .exhaustive()
}
