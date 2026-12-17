import { Effect, Layer } from 'effect'
import * as _ from '../../../../../src/Domain/DatasetReviews/Queries/GetDataForAuthorInviteEmails/Enrich.ts'
import type { InvitationsToAppearDetails } from '../../../../../src/Domain/DatasetReviews/Queries/GetDataForAuthorInviteEmails/Query.ts'
import * as Datasets from '../../../../../src/Domain/Datasets/index.ts'
import * as Prereviewers from '../../../../../src/Domain/Prereviewers/index.ts'
import { Doi, EmailAddress, Name, OrcidId, Pseudonym, Uuid } from '../../../../../src/types/index.ts'
import * as fc from '../../../../fc.ts'
import { describe, expect, it } from '../../../../vitest.ts'

const details = {
  author: { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'pseudonym' },
  datasetId: new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') }),
  invitations: [
    {
      invitationId: Uuid.Uuid('4f8076fc-2219-49fc-be5f-6682ca7cc009'),
      name: Name.Name('Jean-Baptiste Botul'),
      emailAddress: EmailAddress.EmailAddress('jbbotul@example.com'),
    },
  ],
} satisfies InvitationsToAppearDetails

const persona = new Prereviewers.PseudonymPersona({ pseudonym: Pseudonym.Pseudonym('Orange Panda') })

describe('Enrich', () => {
  it.effect.prop('enriches the details', [fc.dataset()], ([dataset]) =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich(details)

      expect(actual).toStrictEqual({
        inviter: persona,
        subject: { language: dataset.title.language, title: dataset.title.text },
        invitations: details.invitations,
      })
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          Layer.mock(Prereviewers.Prereviewers, { getPseudonymPersona: () => Effect.succeed(persona) }),
          Layer.mock(Datasets.Datasets, { getDataset: () => Effect.succeed(dataset) }),
        ),
      ),
    ),
  )

  it.effect.prop("fails when the persona can't be found", [fc.dataset()], ([dataset]) =>
    Effect.gen(function* () {
      const error = new Prereviewers.UnableToGetPersona({})

      const actual = yield* Effect.flip(_.Enrich(details))

      expect(actual).toStrictEqual(error)
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          Layer.mock(Prereviewers.Prereviewers, {
            getPseudonymPersona: () => Effect.fail(new Prereviewers.UnableToGetPersona({})),
          }),
          Layer.mock(Datasets.Datasets, { getDataset: () => Effect.succeed(dataset) }),
        ),
      ),
    ),
  )

  it.effect("fails when the dataset can't be found", () =>
    Effect.gen(function* () {
      const error = new Datasets.DatasetIsNotFound({ datasetId: details.datasetId })

      const actual = yield* Effect.flip(_.Enrich(details))

      expect(actual).toStrictEqual(error)
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          Layer.mock(Prereviewers.Prereviewers, { getPseudonymPersona: () => Effect.succeed(persona) }),
          Layer.mock(Datasets.Datasets, {
            getDataset: () => Effect.fail(new Datasets.DatasetIsNotFound({ datasetId: details.datasetId })),
          }),
        ),
      ),
    ),
  )
})
