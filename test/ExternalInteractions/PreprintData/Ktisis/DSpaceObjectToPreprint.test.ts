import { NodeFileSystem } from '@effect/platform-node'
import { Effect, FileSystem, Layer, pipe } from 'effect'
import { HttpClient, HttpClientResponse } from 'effect/http'
import { KtisisPreprintId, NotAPreprint, Preprint, WithdrawnPreprint } from '../../../../src/Domain/Preprints/index.ts'
import { Ktisis } from '../../../../src/ExternalApis/index.ts'
import { LanguageDetection } from '../../../../src/ExternalInteractions/index.ts'
import * as _ from '../../../../src/ExternalInteractions/PreprintData/Ktisis/DSpaceObjectToPreprint.ts'
import { rawHtml } from '../../../../src/html.ts'
import { OrcidId } from '../../../../src/types/index.ts'
import { Name } from '../../../../src/types/Name.ts'
import { expect, it } from '../../../vitest.ts'

it.effect.each([
  {
    sample: 'preprint',
    expected: Preprint({
      id: new KtisisPreprintId({ value: '20.500.14279/94959' }),
      posted: 2025,
      authors: [{ name: Name('Marios Zervas'), orcid: OrcidId.OrcidId('0000-0002-4466-7910') }],
      title: { language: 'en', text: rawHtml('Do transformative agreements boost open access') },
      abstract: {
        language: 'en',
        text: rawHtml(
          "<p>Open access is becoming increasingly established. This trend was facilitated initially through publications in open access journals and then since 2014 (ESAC Advisory Group, 2023), through publications in hybrid journals which have been enhanced through transformative agreements (Angel Borrego, 2020). This research examines the growth of open access journals for the period 2010-2021 across Scimago's (SCImago Journal &amp; Country Rank, 2023) subject areas and provides a clear picture of which subject areas are experiencing the largest growth. The growth of open access publications (in open access and hybrid journals) from 2010 to 2023 is then examined through Scopus (Scopus, 2023) for the 10 top countries in the Scimago Country Ranking (SCImago Journal &amp; Country Rank, 2023) in these top ten countries the differences between European Union(EU) and non EU countries are evident. The research specifically examines the case of the Netherlands which shows the largest increase in Open Access and it is evident that researchers who used to publish in open access journals are now also publishing in hybrid journals and researchers who were not used to publishing in open access journals are now publishing in hybrid open access journals.</p>",
        ),
      },
      url: new URL('https://hdl.handle.net/20.500.14279/94959'),
    }),
  },
  {
    sample: 'preprint-version',
    expected: Preprint({
      id: new KtisisPreprintId({ value: '20.500.14279/92388.2' }),
      posted: 2026,
      authors: [{ name: Name('Marios Zervas'), orcid: OrcidId.OrcidId('0000-0002-4466-7910') }],
      title: { language: 'en', text: rawHtml('Revised version after PCI review of COAR submit 6') },
      abstract: { language: 'en', text: rawHtml('<p>Coar notify test 6 – resubmit</p>') },
      url: new URL('https://hdl.handle.net/20.500.14279/92388.2'),
    }),
  },
])('can parse an item ($sample)', ({ sample, expected }) =>
  Effect.gen(function* () {
    const item = yield* getSample(sample)

    const actual = yield* _.DSpaceObjectToPreprint(new KtisisPreprintId({ value: item.handle }), item)

    expect(actual).toStrictEqual(expected)
  }).pipe(Effect.provide([NodeFileSystem.layer, LanguageDetection.layerCld])),
)

it.effect.each(['article', 'thesis-greek'])(
  'returns a specific error for an item that is not a preprint (%s)',
  sample =>
    Effect.gen(function* () {
      const item = yield* getSample(sample)

      const actual = yield* Effect.flip(_.DSpaceObjectToPreprint(new KtisisPreprintId({ value: item.handle }), item))

      expect(actual._tag).toStrictEqual('NotAPreprint')
    }).pipe(Effect.provide([NodeFileSystem.layer, LanguageDetection.layerCld])),
)

it.effect.each(['collection', 'community', 'site'] as const)(
  'returns a specific error for a DSpace object that is not an item (%s)',
  type =>
    Effect.gen(function* () {
      const actual = yield* Effect.flip(
        _.DSpaceObjectToPreprint(new KtisisPreprintId({ value: '20.500.14279/19515' }), { type }),
      )

      expect(actual).toStrictEqual(new NotAPreprint({ cause: { type } }))
    }).pipe(Effect.provide(LanguageDetection.layerCld)),
)

it.effect('when the item has been withdrawn', () =>
  Effect.gen(function* () {
    const item = yield* getSample('preprint')

    const actual = yield* _.DSpaceObjectToPreprint(
      new KtisisPreprintId({ value: item.handle }),
      new Ktisis.Item({ ...item, withdrawn: true }),
    )

    expect(actual).toStrictEqual(
      WithdrawnPreprint({
        id: new KtisisPreprintId({ value: '20.500.14279/94959' }),
        title: { language: 'en', text: rawHtml('Do transformative agreements boost open access') },
      }),
    )
  }).pipe(Effect.provide([NodeFileSystem.layer, LanguageDetection.layerCld])),
)

it.effect('matches ORCID iDs to authors, skipping placeholders', () =>
  Effect.gen(function* () {
    const item = yield* getSample('article')

    const actual = yield* _.DSpaceObjectToPreprint(
      new KtisisPreprintId({ value: item.handle }),
      new Ktisis.Item({ ...item, metadata: { ...item.metadata, 'dc.type': [{ value: 'preprint' }] } }),
    )

    expect(actual._tag === 'Preprint' ? actual.authors : undefined).toStrictEqual([
      { name: Name('Loukia Aristidou'), orcid: OrcidId.OrcidId('0000-0003-2708-1851') },
      { name: Name('Meropi Mpouzika') },
      { name: Name('Elizabeth Papathanassoglou'), orcid: OrcidId.OrcidId('0000-0002-7439-1492') },
      { name: Name('Maria Karanikola'), orcid: OrcidId.OrcidId('0000-0001-7730-940X') },
    ])
  }).pipe(Effect.provide([NodeFileSystem.layer, LanguageDetection.layerCld])),
)

it.effect('detects a Greek title', () =>
  Effect.gen(function* () {
    const item = yield* getSample('thesis-greek')

    const actual = yield* _.DSpaceObjectToPreprint(
      new KtisisPreprintId({ value: item.handle }),
      new Ktisis.Item({ ...item, metadata: { ...item.metadata, 'dc.type': [{ value: 'preprint' }] } }),
    )

    expect(actual._tag === 'Preprint' ? actual.title.language : undefined).toStrictEqual('el')
  }).pipe(Effect.provide([NodeFileSystem.layer, LanguageDetection.layerCld])),
)

it.effect.each([
  ['no authors', 'dc.contributor.author'],
  ['no date', 'dc.date.issued'],
  ['no title', 'dc.title'],
] as const)('when there is %s', ([, field]) =>
  Effect.gen(function* () {
    const item = yield* getSample('preprint')

    const actual = yield* Effect.flip(
      _.DSpaceObjectToPreprint(
        new KtisisPreprintId({ value: item.handle }),
        new Ktisis.Item({ ...item, metadata: { ...item.metadata, [field]: [] } }),
      ),
    )

    expect(actual._tag).toStrictEqual('PreprintIsUnavailable')
  }).pipe(Effect.provide([NodeFileSystem.layer, LanguageDetection.layerCld])),
)

const getSample = (name: string) =>
  pipe(
    FileSystem.FileSystem,
    Effect.andThen(fs => fs.readFileString(`test/ExternalApis/Ktisis/ItemSamples/${name}.json`)),
    Effect.andThen(body =>
      pipe(
        Ktisis.Ktisis.getItem('248c1631-2416-4bcd-9052-6ee27d935824'),
        Effect.provide(
          Layer.provide(
            Ktisis.layer,
            Layer.succeed(
              HttpClient.HttpClient,
              HttpClient.make(request => Effect.succeed(HttpClientResponse.fromWeb(request, new Response(body)))),
            ),
          ),
        ),
      ),
    ),
    Effect.orDie,
  )
