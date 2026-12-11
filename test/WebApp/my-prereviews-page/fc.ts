import { RecentDatasetPrereview, RecentPreprintPrereview } from '../../../src/Domain/Prereviews/Prereview.ts'
import type { Prereview } from '../../../src/WebApp/my-prereviews-page/prereviews.ts'
import * as fc from '../../fc.ts'

export * from '../../fc.ts'

export const localPrereview = (): fc.Arbitrary<Prereview> =>
  fc.oneof(
    fc
      .record(
        {
          id: fc.integer(),
          club: fc.clubName(),
          reviewers: fc.record({ named: fc.nonEmptyArray(fc.name()), anonymous: fc.integer({ min: 0 }) }),
          published: fc.plainDate(),
          fields: fc.array(fc.fieldId()),
          subfields: fc.array(fc.subfieldId()),
          preprint: fc.availablePreprint(),
        },
        { requiredKeys: ['id', 'reviewers', 'published', 'fields', 'subfields', 'preprint'] },
      )
      .map(args => new RecentPreprintPrereview(args)),
    fc
      .record({
        id: fc.uuid(),
        club: fc.clubName(),
        doi: fc.doi(),
        author: fc.persona(),
        otherAuthors: fc.array(fc.persona()),
        anonymousAuthors: fc.integer({ min: 0 }),
        published: fc.plainDate(),
        dataset: fc.datasetTitle(),
      })
      .map(args => new RecentDatasetPrereview(args)),
  )
