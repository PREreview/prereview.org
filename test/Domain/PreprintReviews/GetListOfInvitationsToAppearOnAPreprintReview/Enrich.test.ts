import { Effect, Layer } from 'effect'
import * as _ from '../../../../src/Domain/PreprintReviews/GetListOfInvitationsToAppearOnAPreprintReview/Enrich.ts'
import type { InvitationsToAppearDetails } from '../../../../src/Domain/PreprintReviews/GetListOfInvitationsToAppearOnAPreprintReview/Query.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as Prereviewers from '../../../../src/Domain/Prereviewers/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi, EmailAddress, Name, OrcidId, Pseudonym, Uuid } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'

const preprintId = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/abcde') })

const details = {
  author: { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'pseudonym' },
  preprintId: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/abcde') }),
  invitations: [
    {
      invitationId: Uuid.Uuid('4f8076fc-2219-49fc-be5f-6682ca7cc009'),
      name: Name.Name('Jean-Baptiste Botul'),
      emailAddress: EmailAddress.EmailAddress('jbbotul@example.com'),
    },
  ],
} satisfies InvitationsToAppearDetails

const persona = new Prereviewers.PseudonymPersona({ pseudonym: Pseudonym.Pseudonym('Orange Panda') })

const preprintTitle = Preprints.PreprintTitle({ id: preprintId, language: 'pt', title: html`Um preprint` })

const layers = ({
  getPseudonymPersona = () => Effect.succeed(persona),
  getPreprintTitle = () => Effect.succeed(preprintTitle),
}: {
  getPseudonymPersona?: typeof Prereviewers.Prereviewers.Service.getPseudonymPersona
  getPreprintTitle?: typeof Preprints.Preprints.Service.getPreprintTitle
} = {}) =>
  Layer.mergeAll(
    Layer.mock(Prereviewers.Prereviewers, { getPseudonymPersona }),
    Layer.mock(Preprints.Preprints, { getPreprintTitle }),
  )

describe('Enrich', () => {
  it.effect('enriches the details', () =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich(details).pipe(Effect.provide(layers()))

      expect(actual).toStrictEqual({
        inviter: persona,
        subject: { language: 'pt', title: html`Um preprint` },
        invitations: details.invitations,
      })
    }),
  )

  it.effect('uses the title that survives of a withdrawn preprint', () =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich(details).pipe(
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

      expect(actual.subject).toStrictEqual({ language: 'en', title: html`A withdrawn preprint` })
    }),
  )

  it.effect("fails when a withdrawn preprint's title is unknown", () =>
    Effect.gen(function* () {
      const actual = yield* Effect.flip(_.Enrich(details)).pipe(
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

      const actual = yield* Effect.flip(_.Enrich(details)).pipe(
        Effect.provide(layers({ getPseudonymPersona: () => Effect.fail(error) })),
      )

      expect(actual).toStrictEqual(error)
    }),
  )
})
