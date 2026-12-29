import { Effect, Layer, Option } from 'effect'
import { type ClubName, Clubs } from '../../../../src/Domain/Clubs/index.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/GetDataForZenodoRecord/Enrich.ts'
import type { DataForZenodoRecordDetails } from '../../../../src/Domain/PreprintReviews/GetDataForZenodoRecord/Query.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as Prereviewers from '../../../../src/Domain/Prereviewers/index.ts'
import { ReviewRequests } from '../../../../src/Domain/ReviewRequests/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi, Name, OrcidId, Pseudonym, Slug, Uuid } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'

const clubId = Uuid.Uuid('4f8076fc-2219-49fc-be5f-6682ca7cc009')

const preprintId = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/abcde') })

const data = {
  author: { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'pseudonym' },
  anonymousAuthors: 2,
  clubId: Option.some(clubId),
  language: 'pt',
  topics: ['11251', '10009'],
  content: { _tag: 'Full', text: html`<p>Olá</p>` },
  competingInterests: { _tag: 'No' },
  useOfAi: { _tag: 'No' },
  license: 'CC-BY-4.0',
  preprintId: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/abcde') }),
} satisfies DataForZenodoRecordDetails

const persona = new Prereviewers.PseudonymPersona({ pseudonym: Pseudonym.Pseudonym('Orange Panda') })

const club = {
  id: clubId,
  language: 'en',
  name: Name.Name('A club'),
  slug: Slug.Slug('a-club'),
} satisfies ClubName

const preprintTitle = Preprints.PreprintTitle({ id: preprintId, language: 'en', title: html`A preprint` })

const layers = ({
  getPseudonymPersona = () => Effect.succeed(persona),
  getClubName = () => Effect.succeed(club),
  getPreprintTitle = () => Effect.succeed(preprintTitle),
}: {
  getPseudonymPersona?: typeof Prereviewers.Prereviewers.Service.getPseudonymPersona
  getClubName?: typeof Clubs.Service.getClubName
  getPreprintTitle?: typeof Preprints.Preprints.Service.getPreprintTitle
} = {}) =>
  Layer.mergeAll(
    Layer.mock(Prereviewers.Prereviewers, { getPseudonymPersona }),
    Layer.mock(Clubs, { getClubName }),
    Layer.mock(Preprints.Preprints, { getPreprintTitle }),
    Layer.mock(ReviewRequests, { doesAPreprintHaveAReviewRequest: () => Effect.succeed(true) }),
  )

describe('Enrich', () => {
  it.effect('enriches the data', () =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich(data).pipe(Effect.provide(layers()))

      expect(actual).toStrictEqual({
        persona,
        anonymousAuthors: 2,
        club: Option.some(club),
        language: 'pt',
        content: data.content,
        competingInterests: data.competingInterests,
        useOfAi: data.useOfAi,
        license: data.license,
        requested: true,
        preprint: { id: preprintId, title: preprintTitle.title },
        subjects: [
          { id: new URL('https://openalex.org/T11251'), name: Name.Name('Meningioma and schwannoma management') },
          { id: new URL('https://openalex.org/subfields/2728'), name: Name.Name('Clinical Neurology') },
          { id: new URL('https://openalex.org/fields/27'), name: Name.Name('Medicine') },
          { id: new URL('https://openalex.org/domains/4'), name: Name.Name('Health Sciences') },
          { id: new URL('https://openalex.org/T10009'), name: Name.Name('Dementia and Cognitive Impairment Research') },
          { id: new URL('https://openalex.org/subfields/2738'), name: Name.Name('Psychiatry and Mental health') },
        ],
      })
    }),
  )

  it.effect('without a club', () =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich({ ...data, clubId: Option.none() }).pipe(Effect.provide(layers()))

      expect(actual.club).toStrictEqual(Option.none())
    }),
  )

  it.effect('uses the title that survives of a withdrawn preprint', () =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich(data).pipe(
        Effect.provide(
          layers({
            getPreprintTitle: () =>
              Effect.succeed<Preprints.WithdrawnPreprintTitle>({
                _tag: 'WithdrawnPreprintTitle',
                id: preprintId,
                title: { language: 'en', text: html`A withdrawn preprint` },
              }),
          }),
        ),
      )

      expect(actual.preprint).toStrictEqual({ id: preprintId, title: html`A withdrawn preprint` })
    }),
  )

  it.effect("fails when a withdrawn preprint's title is unknown", () =>
    Effect.gen(function* () {
      const actual = yield* Effect.flip(_.Enrich(data)).pipe(
        Effect.provide(
          layers({
            getPreprintTitle: () =>
              Effect.succeed<Preprints.WithdrawnPreprintTitle>({ _tag: 'WithdrawnPreprintTitle', id: preprintId }),
          }),
        ),
      )

      expect(actual).toStrictEqual(new _.PreprintTitleIsUnavailable())
    }),
  )

  it.effect("fails when the persona can't be found", () =>
    Effect.gen(function* () {
      const error = new Prereviewers.UnableToGetPersona({})

      const actual = yield* Effect.flip(_.Enrich(data)).pipe(
        Effect.provide(layers({ getPseudonymPersona: () => Effect.fail(error) })),
      )

      expect(actual).toStrictEqual(error)
    }),
  )
})
