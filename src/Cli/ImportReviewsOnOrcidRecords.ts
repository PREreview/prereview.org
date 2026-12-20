import { Array, Config, Console, Effect, Option, pipe, Result } from 'effect'
import { Command } from 'effect/cli'
import { Prereviewers } from '../Domain/Prereviewers/index.ts'
import { Prereviews } from '../Domain/Prereviews/index.ts'
import { Orcid } from '../ExternalApis/index.ts'
import { Doi, type OrcidId } from '../types/index.ts'

interface Entry {
  readonly putCode: number
  readonly doi: Option.Option<Doi.Doi>
  readonly addedAt: Temporal.Instant
}

const getOurEntries = (peerReviews: Orcid.PeerReviews, clientId: string): ReadonlyArray<Entry> =>
  pipe(
    peerReviews.group,
    Array.flatMap(group => group.peerReviewGroup),
    Array.flatMap(item => item.peerReviewSummary),
    Array.filter(
      summary =>
        summary.reviewGroupId === 'orcid-generated:prereview' && summary.source.sourceClientId?.path === clientId,
    ),
    Array.map(summary => ({
      putCode: summary.putCode,
      doi: pipe(
        Array.findFirst(summary.externalIds.externalId, id => id.type === 'doi' && id.relationship === 'self'),
        Option.map(id => id.value),
        Option.filter(Doi.isDoi),
      ),
      addedAt: summary.createdDate,
    })),
  )

const importRecord = Effect.fnUntraced(function* (orcidId: OrcidId.OrcidId, clientId: string) {
  const prereviewers = yield* Prereviewers
  const prereviews = yield* Prereviews
  const orcid = yield* Orcid.Orcid

  // Our own token can read the entries we added, so this works whether or not the PREreviewer is still connected.
  const peerReviews = yield* orcid.getPeerReviews(orcidId)

  const results = yield* Effect.forEach(getOurEntries(peerReviews, clientId), entry =>
    Option.match(entry.doi, {
      onNone: () => Effect.succeed(Result.fail(`put-code ${entry.putCode} has no review DOI`)),
      onSome: doi =>
        pipe(
          prereviews.getIdForADoi(doi),
          Effect.andThen(reviewId =>
            prereviewers.importReviewOnAnOrcidRecord({
              orcidId,
              reviewId,
              putCode: entry.putCode,
              addedAt: entry.addedAt,
            }),
          ),
          Effect.as(Result.succeed(entry.putCode)),
          Effect.catchTag('PrereviewIsNotFound', () => Effect.succeed(Result.fail(`${doi} isn't a known PREreview`))),
        ),
    }),
  )

  return Array.separate(results)
})

// ORCID's search only covers public entries, so this finds most but not all records with our entries.
const findRecordsWithPrereviewEntries = Effect.gen(function* () {
  const orcid = yield* Orcid.Orcid
  const query = 'peer-review-group-id:"orcid-generated\\:prereview"'
  const rows = 1000

  const firstPage = yield* orcid.search(query, { start: 0, rows })
  const numberOfPages = Math.ceil(firstPage.numFound / rows)
  const otherPages = yield* Effect.forEach(numberOfPages > 1 ? Array.range(1, numberOfPages - 1) : [], page =>
    orcid.search(query, { start: page * rows, rows }),
  )

  return Array.flatMap([firstPage, ...otherPages], page => page.orcidIds)
})

const program = Effect.fnUntraced(function* () {
  const prereviewers = yield* Prereviewers
  const clientId = yield* Config.String('ORCID_CLIENT_ID')

  const connectedOrcidIds = pipe(
    yield* prereviewers.listAllPrereviewersForStats(),
    Array.filter(prereviewer => prereviewer.orcidRecord !== 'not-connected'),
    Array.map(prereviewer => prereviewer.orcidId),
  )

  const foundOrcidIds = yield* findRecordsWithPrereviewEntries

  const orcidIds = Array.dedupe(Array.appendAll(connectedOrcidIds, foundOrcidIds))

  yield* Console.log(
    `importing PREreviews on ${Array.length(orcidIds)} ORCID records (${Array.length(connectedOrcidIds)} connected now or before, ${Array.length(foundOrcidIds)} found by searching)`,
  )

  const results = yield* Effect.forEach(orcidIds, orcidId =>
    pipe(
      importRecord(orcidId, clientId),
      Effect.result,
      Effect.map(
        Result.mapBoth({
          onSuccess: result => ({ orcidId, ...toCounts(result) }),
          onFailure: error => ({ orcidId, error }),
        }),
      ),
    ),
  )

  const [successes, failures] = Array.separate(results)

  yield* Console.log(
    `imported ${Array.reduce(successes, 0, (total, { imported }) => total + imported)} PREreviews from ${Array.length(successes)} ORCID records`,
  )

  const unmatched = Array.flatMap(successes, ({ orcidId, unmatched }) =>
    Array.map(unmatched, reason => `  ${orcidId}: ${reason}`),
  )

  if (Array.isArrayNonEmpty(unmatched)) {
    yield* Console.error(`couldn't match ${Array.length(unmatched)} entries:`)
    yield* Effect.forEach(unmatched, line => Console.error(line))
  }

  if (Array.isArrayNonEmpty(failures)) {
    yield* Console.error(`failed to import from ${Array.length(failures)} ORCID records:`)
    yield* Effect.forEach(failures, ({ orcidId, error }) => Console.error(`  ${orcidId}: ${error._tag}`))
  }
})

const toCounts = ([imported, unmatched]: [ReadonlyArray<number>, ReadonlyArray<string>]) => ({
  imported: Array.length(imported),
  unmatched,
})

export const ImportReviewsOnOrcidRecords = Command.make('import-reviews-on-orcid-records', {}, program)
