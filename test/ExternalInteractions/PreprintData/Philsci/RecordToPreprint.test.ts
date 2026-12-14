import { NodeFileSystem } from '@effect/platform-node'
import { Effect, FileSystem, Layer, pipe } from 'effect'
import { HttpClient, HttpClientResponse } from 'effect/http'
import { PhilsciPreprintId, Preprint, WithdrawnPreprint } from '../../../../src/Domain/Preprints/index.ts'
import { Philsci } from '../../../../src/ExternalApis/index.ts'
import * as _ from '../../../../src/ExternalInteractions/PreprintData/Philsci/RecordToPreprint.ts'
import { rawHtml } from '../../../../src/html.ts'
import { Name } from '../../../../src/types/Name.ts'
import { expect, it } from '../../../vitest.ts'

it.effect.each([
  {
    response: 'pittpreprint',
    id: new PhilsciPreprintId({ value: 23254 }),
    expected: Preprint({
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>Imagination is extremely important for science, yet very little is known about how scientists actually use it. Are scientists taught to imagine? What do they value imagination for? How do social and disciplinary factors shape it? How is the labor of imagining distributed? These questions should be high priority for anyone who studies or practices science, and this paper argues that the best methods for addressing them are qualitative. I summarize a few preliminary findings derived from recent interview-based and observational qualitative studies that I have performed. These finding include: (i) imagination is only valued for use in addressing maximally specific problems, and only when all else fails; (ii) younger scientists and scientists who are members of underrepresented groups express less positive views about imagination in general, and have less confidence in their own imaginations; (iii) while scientists seem to employ various epistemological frameworks to evaluate imaginings, overall they appear to be epistemic consequentialists about imagination, and this holds also for their evaluations of the tools they use to extend the power of their imaginations. I close by discussing the epistemic and ethical consequences of these findings, and then suggesting a few research avenues that could be explored next as we move forward in the study of scientific imagination.</p>',
        ),
      },
      authors: [{ name: Name('Michael T. Stuart') }],
      id: new PhilsciPreprintId({ value: 23254 }),
      posted: 2024,
      title: {
        language: 'en',
        text: rawHtml('The Qualitative Study of Scientific Imagination'),
      },
      url: new URL('https://philsci-archive.pitt.edu/id/eprint/23254'),
    }),
  },
  {
    response: 'pittpreprint-no-date',
    id: new PhilsciPreprintId({ value: 8590 }),
    expected: Preprint({
      abstract: {
        language: 'en',
        text: rawHtml(
          '<p>The publication of the EPR paper in 1935 prompted Heisenberg to draft a manuscript on the question of the completability of quantum mechanics (which was published only posthumously). We give here the English translation of this manuscript with a brief introduction and bibliography.</p>',
        ),
      },
      authors: [{ name: Name('Elise Crull') }, { name: Name('Guido Bacciagaluppi') }],
      id: new PhilsciPreprintId({ value: 8590 }),
      posted: Temporal.PlainDate.from('2011-05-04'),
      title: {
        language: 'en',
        text: rawHtml(
          'Translation of: W. Heisenberg, ‘Ist eine deterministische Ergänzung der Quantenmechanik möglich?’',
        ),
      },
      url: new URL('https://philsci-archive.pitt.edu/id/eprint/8590'),
    }),
  },
])('can parse a record ($response)', ({ response, id, expected }) =>
  Effect.gen(function* () {
    const record = yield* getSample(response)

    const actual = yield* Effect.fromResult(_.RecordToPreprint(id, record))

    expect(actual).toStrictEqual(expected)
  }).pipe(Effect.provide(NodeFileSystem.layer)),
)

it.effect.each(['other', 'published-article'])('returns a specific error for non-Preprint record (%s)', response =>
  Effect.gen(function* () {
    const record = yield* getSample(response)

    const actual = yield* Effect.flip(
      Effect.fromResult(_.RecordToPreprint(new PhilsciPreprintId({ value: 1 }), record)),
    )

    expect(actual._tag).toStrictEqual('NotAPreprint')
  }).pipe(Effect.provide(NodeFileSystem.layer)),
)

it.effect('only uses authors', () =>
  Effect.gen(function* () {
    const record = yield* getSample('pittpreprint')

    const actual = yield* Effect.fromResult(
      _.RecordToPreprint(
        new PhilsciPreprintId({ value: 23254 }),
        new Philsci.Record({
          ...record,
          metadata: {
            ...record.metadata,
            names: [
              { given: 'Josiah', family: 'Carberry', roles: ['editor'] },
              { family: 'Stuart', roles: ['author'] },
            ],
          },
        }),
      ),
    )

    expect(actual.authors).toStrictEqual([{ name: Name('Stuart') }])
  }).pipe(Effect.provide(NodeFileSystem.layer)),
)

it.effect('when there are no authors', () =>
  Effect.gen(function* () {
    const record = yield* getSample('pittpreprint')

    const actual = yield* Effect.flip(
      Effect.fromResult(
        _.RecordToPreprint(
          new PhilsciPreprintId({ value: 23254 }),
          new Philsci.Record({ ...record, metadata: { ...record.metadata, names: [] } }),
        ),
      ),
    )

    expect(actual._tag).toStrictEqual('PreprintIsUnavailable')
  }).pipe(Effect.provide(NodeFileSystem.layer)),
)

it.effect('when the record has been deleted', () =>
  Effect.gen(function* () {
    const record = yield* getRecord('deleted')

    const actual = yield* Effect.fromResult(_.RecordToPreprint(new PhilsciPreprintId({ value: 8598 }), record))

    expect(actual).toStrictEqual(WithdrawnPreprint({ id: new PhilsciPreprintId({ value: 8598 }) }))
  }).pipe(Effect.provide(NodeFileSystem.layer)),
)

const getRecord = (name: string) =>
  pipe(
    FileSystem.FileSystem,
    Effect.andThen(fs => fs.readFileString(`test/ExternalApis/Philsci/RecordSamples/${name}.xml`)),
    Effect.andThen(body =>
      pipe(
        Philsci.getRecord(1),
        Effect.provide(
          Layer.provide(
            Philsci.layer,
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

const getSample = (name: string) =>
  Effect.andThen(getRecord(name), record =>
    record._tag === 'Record' ? Effect.succeed(record) : Effect.die(new Error('not a record')),
  )
