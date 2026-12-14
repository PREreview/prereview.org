import { Effect, Result } from 'effect'
import { type HttpClientError, HttpClientRequest, HttpClientResponse } from 'effect/http'
import * as fs from 'node:fs'
import * as _ from '../../../../src/ExternalApis/Philsci/GetRecord/HandleResponse.ts'
import { DeletedRecord, IdDoesNotExist, OaiPmhError, Record } from '../../../../src/ExternalApis/Philsci/Record.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('HandleResponse', () => {
  describe('with a 200 status code', () => {
    it.effect.prop(
      'decodes every record',
      [
        fc.httpClientResponse({
          body: fc.fileInDirectory('test/ExternalApis/Philsci/RecordSamples'),
          status: fc.constant(StatusCodes.OK),
        }),
      ],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.result(_.HandleResponse(response))

          expect(actual).toStrictEqual(Result.succeed(expect.anything()))
        }),
    )

    it.effect('decodes a record', () =>
      Effect.gen(function* () {
        const actual = yield* _.HandleResponse(sample('RecordSamples/pittpreprint.xml'))

        expect(actual).toStrictEqual(
          new Record({
            header: {
              datestamp: Temporal.Instant.from('2024-04-05T06:43:17Z'),
              setSpecs: [
                'subjects=spec:biology',
                'subjects=spec:earth-sciences',
                'subjects=gen:ethical-issues',
                'subjects=gen:experimentation',
                'subjects=spec:mathematics',
                'subjects=gen:models-and-idealization',
                'subjects=spec:physics',
                'subjects=gen:science-education',
                'subjects=gen:social-epistemology-of-science',
                'subjects=spec:sociology',
                'subjects=gen:thought-experiments',
                'types=pittpreprint',
              ],
            },
            metadata: {
              title: 'The Qualitative Study of Scientific Imagination',
              names: [{ given: 'Michael T.', family: 'Stuart', roles: ['author'] }],
              abstract:
                'Imagination is extremely important for science, yet very little is known about how scientists actually use it. Are scientists taught to imagine? What do they value imagination for? How do social and disciplinary factors shape it? How is the labor of imagining distributed? These questions should be high priority for anyone who studies or practices science, and this paper argues that the best methods for addressing them are qualitative. I summarize a few preliminary findings derived from recent interview-based and observational qualitative studies that I have performed. These finding include: (i) imagination is only valued for use in addressing maximally specific problems, and only when all else fails; (ii) younger scientists and scientists who are members of underrepresented groups express less positive views about imagination in general, and have less confidence in their own imaginations; (iii) while scientists seem to employ various epistemological frameworks to evaluate imaginings, overall they appear to be epistemic consequentialists about imagination, and this holds also for their evaluations of the tools they use to extend the power of their imaginations. I close by discussing the epistemic and ethical consequences of these findings, and then suggesting a few research avenues that could be explored next as we move forward in the study of scientific imagination.',
              dateIssued: 2024,
            },
          }),
        )
      }),
    )

    it.effect('decodes a record without a date', () =>
      Effect.gen(function* () {
        const actual = yield* _.HandleResponse(sample('RecordSamples/pittpreprint-no-date.xml'))

        expect(actual).toStrictEqual(
          new Record({
            header: {
              datestamp: Temporal.Instant.from('2011-05-04T11:24:56Z'),
              setSpecs: ['subjects=spec:physics:quantum-mechanics', 'types=pittpreprint'],
            },
            metadata: {
              title:
                'Translation of: W. Heisenberg, ‘Ist eine deterministische Ergänzung der Quantenmechanik möglich?’',
              names: [
                { given: 'Elise', family: 'Crull', roles: ['author'] },
                { given: 'Guido', family: 'Bacciagaluppi', roles: ['author'] },
              ],
              abstract:
                'The publication of the EPR paper in 1935 prompted Heisenberg to draft a manuscript on the question of the completability of quantum mechanics (which was published only posthumously). We give here the English translation of this manuscript with a brief introduction and bibliography.',
            },
          }),
        )
      }),
    )

    it.effect('decodes a deleted record', () =>
      Effect.gen(function* () {
        const actual = yield* _.HandleResponse(sample('RecordSamples/deleted.xml'))

        expect(actual).toStrictEqual(
          new DeletedRecord({
            header: {
              datestamp: Temporal.Instant.from('2026-06-10T14:40:23Z'),
              setSpecs: [],
            },
          }),
        )
      }),
    )

    it.effect('when the record does not exist', () =>
      Effect.gen(function* () {
        const actual = yield* Effect.flip(_.HandleResponse(sample('ErrorSamples/id-does-not-exist.xml')))

        expect(actual).toStrictEqual(
          new IdDoesNotExist({
            message: "'oai:philsci-archive.pitt.edu:99999999' is not a valid item in this repository",
          }),
        )
      }),
    )

    it.effect('with another OAI-PMH error', () =>
      Effect.gen(function* () {
        const actual = yield* Effect.flip(
          _.HandleResponse(
            response(
              '<?xml version="1.0" encoding="UTF-8"?><OAI-PMH xmlns="http://www.openarchives.org/OAI/2.0/"><error code="cannotDisseminateFormat">Not available</error></OAI-PMH>',
            ),
          ),
        )

        expect(actual).toStrictEqual(new OaiPmhError({ code: 'cannotDisseminateFormat', message: 'Not available' }))
      }),
    )

    it.effect.prop(
      'with unexpected XML',
      [
        fc.httpClientResponse({
          status: fc.constant(StatusCodes.OK),
          body: fc.constant('<?xml version="1.0" encoding="UTF-8"?><OAI-PMH><foo/></OAI-PMH>'),
        }),
      ],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.flip(_.HandleResponse(response))

          expect(actual._tag).toStrictEqual('SchemaError')
        }),
    )

    it.effect.prop(
      'with a body that is not XML',
      [fc.httpClientResponse({ status: fc.constant(StatusCodes.OK), body: fc.constant('<html><hea') })],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.flip(_.HandleResponse(response))

          expect(actual._tag).toStrictEqual('XmlError')
        }),
    )
  })

  describe('with another status code', () => {
    it.effect.prop(
      'returns an error',
      [fc.httpClientResponse({ status: fc.statusCode().filter(status => status !== StatusCodes.OK) })],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.flip(_.HandleResponse(response))

          expect(actual._tag).toStrictEqual('HttpClientError')
          expect((actual as HttpClientError.HttpClientError).reason._tag).toStrictEqual('StatusCodeError')
        }),
    )
  })
})

const sample = (path: string) => response(fs.readFileSync(`test/ExternalApis/Philsci/${path}`))

const response = (body: BodyInit) =>
  HttpClientResponse.fromWeb(
    HttpClientRequest.get('https://philsci-archive.pitt.edu/cgi/oai2'),
    new Response(body, { status: StatusCodes.OK }),
  )
