import { Array, Context, Effect, Layer, Match, pipe, Scope, Struct } from 'effect'
import * as CachingHttpClient from '../../CachingHttpClient/index.ts'
import * as Preprints from '../../Domain/Preprints/index.ts'
import type { Crossref, Datacite, JapanLinkCenter, Ktisis, OpenAlex, Philsci } from '../../ExternalApis/index.ts'
import type * as LanguageDetection from '../LanguageDetection/index.ts'
import { getPreprintFromCrossref, isCrossrefPreprintId } from './Crossref/index.ts'
import { getPreprintFromDatacite, isDatacitePreprintId } from './Datacite/index.ts'
import { getPreprintFromJapanLinkCenter, isJapanLinkCenterPreprintId } from './JapanLinkCenter/index.ts'
import { getPreprintFromKtisis } from './Ktisis/index.ts'
import { getPreprintFromOpenAlex } from './OpenAlex/index.ts'
import { getPreprintFromPhilsci } from './Philsci/index.ts'

export const layer = Layer.effect(
  Preprints.Preprints,
  Effect.gen(function* () {
    const context = yield* Effect.map(
      Effect.context<
        | Crossref.Crossref
        | Datacite.Datacite
        | JapanLinkCenter.JapanLinkCenter
        | Ktisis.Ktisis
        | OpenAlex.OpenAlex
        | Philsci.Philsci
        | LanguageDetection.LanguageDetection
      >(),
      Context.omit(Scope.Scope),
    )

    const getPreprintFromSource = pipe(
      Match.type<Preprints.IndeterminatePreprintId>(),
      Match.tag('KtisisPreprintId', getPreprintFromKtisis),
      Match.tag('PhilsciPreprintId', getPreprintFromPhilsci),
      Match.when(isCrossrefPreprintId, getPreprintFromCrossref),
      Match.when(isDatacitePreprintId, id =>
        pipe(
          getPreprintFromDatacite(id),
          Effect.catchTag('PreprintIsNotFound', error =>
            pipe(
              getPreprintFromOpenAlex(id),
              Effect.catchTag('NotAPreprint', () => Effect.fail(error)),
            ),
          ),
        ),
      ),
      Match.when(isJapanLinkCenterPreprintId, getPreprintFromJapanLinkCenter),
      Match.tag('LifecycleJournalPreprintId', Effect.die),
      Match.exhaustive,
    )

    return {
      getPreprint: id =>
        pipe(
          getPreprintFromSource(id),
          Effect.catchTag('NotAPreprint', error => new Preprints.PreprintIsNotFound({ cause: error })),
          Effect.provide(context),
          Effect.withSpan('Preprints.getPreprint', { attributes: { id } }),
        ),
      getPreprintTitle: id =>
        pipe(
          getPreprintFromSource(id),
          Effect.map(
            Match.valueTags({
              Preprint: preprint =>
                Preprints.PreprintTitle({
                  id: preprint.id,
                  language: preprint.title.language,
                  title: preprint.title.text,
                }),
              WithdrawnPreprint: preprint =>
                Preprints.WithdrawnPreprintTitle({ id: preprint.id, title: preprint.title }),
            }),
          ),
          Effect.catchTag('NotAPreprint', error => new Preprints.PreprintIsNotFound({ cause: error })),
          Effect.provide(context),
          Effect.withSpan('Preprints.getPreprintTitle', { attributes: { id } }),
        ),
      resolvePreprintId: (...ids: Array.NonEmptyReadonlyArray<Preprints.IndeterminatePreprintId>) =>
        pipe(
          Array.map(ids, id =>
            pipe(
              getPreprintFromSource(id),
              Effect.catchTag('NotAPreprint', error =>
                isZenodoRecord(id)
                  ? Effect.provideService(getPreprintFromSource(id), CachingHttpClient.RequireFreshResponse, true)
                  : Effect.fail(error),
              ),
            ),
          ),
          Effect.raceAll,
          Effect.map(Struct.get('id')),
          Effect.provide(context),
          Effect.withSpan('Preprints.resolvePreprintId', { attributes: { ids } }),
        ),
      getPreprintId: pipe(
        Match.type<Preprints.IndeterminatePreprintId>(),
        Match.tag('BiorxivOrMedrxivPreprintId', 'OsfOrLifecycleJournalPreprintId', 'ZenodoOrAfricarxivPreprintId', id =>
          pipe(
            getPreprintFromSource(id),
            Effect.map(Struct.get('id')),
            Effect.provide(context),
            Effect.withSpan('Preprints.getPreprintId', { attributes: { id } }),
          ),
        ),
        Match.orElse(id => Effect.succeed(id)),
      ),
    }
  }),
)

// People often publish on Zenodo without marking the record as a preprint, then fix it and try again.
const isZenodoRecord = (id: Preprints.IndeterminatePreprintId) =>
  id._tag === 'ZenodoOrAfricarxivPreprintId' ||
  id._tag === 'ZenodoPreprintId' ||
  id._tag === 'AfricarxivZenodoPreprintId'
