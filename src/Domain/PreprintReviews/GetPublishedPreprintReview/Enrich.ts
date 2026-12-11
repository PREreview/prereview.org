import { Effect, Match, pipe, Struct, UndefinedOr } from 'effect'
import { Clubs } from '../../Clubs/index.ts'
import type { Queries } from '../../Events/index.ts'
import { Preprints } from '../../Preprints/index.ts'
import { Prereviewers, type UnableToGetPersona } from '../../Prereviewers/index.ts'
import type { PublishedPreprintReviewDetails } from './Query.ts'
import { AvailablePreprint, NoLongerAvailablePreprint, PublishedPreprintReview, WithdrawnPreprint } from './Types.ts'
import type { WasAReviewRequested } from './WasAReviewRequested.ts'

export const Enrich = (wasAReviewRequested: Queries.FromStatefulQuery<typeof WasAReviewRequested>) =>
  Effect.fn('PreprintReviews.getPublishedPreprintReview.Enrich')(function* (
    publishedPreprintReview: PublishedPreprintReviewDetails,
  ) {
    const preprints = yield* Preprints

    const { preprint, namedAuthors, club, requested } = yield* Effect.all(
      {
        preprint: pipe(
          preprints.getPreprint(publishedPreprintReview.preprintId),
          Effect.map(
            Match.valueTags({
              Preprint: preprint =>
                new AvailablePreprint({
                  id: preprint.id,
                  url: preprint.url,
                  title: preprint.title.text,
                  language: preprint.title.language,
                }),
              WithdrawnPreprint: preprint => new WithdrawnPreprint({ id: preprint.id, title: preprint.title }),
            }),
          ),
          Effect.catchTag('PreprintIsNotFound', () =>
            Effect.succeed(new NoLongerAvailablePreprint({ id: publishedPreprintReview.preprintId })),
          ),
        ),
        namedAuthors: getNamedAuthors(publishedPreprintReview.authors.named),
        club: getClubName(publishedPreprintReview.clubId),
        requested: wasAReviewRequested({
          preprintId: publishedPreprintReview.preprintId,
          published: publishedPreprintReview.published,
        }),
      },
      { concurrency: 'unbounded' },
    )

    return new PublishedPreprintReview({
      ...Struct.omit(publishedPreprintReview, ['preprintId', 'clubId']),
      preprint,
      authors: { named: namedAuthors, anonymous: publishedPreprintReview.authors.anonymous },
      club,
      requested,
    })
  })

const getNamedAuthors: (
  authors: PublishedPreprintReviewDetails['authors']['named'],
) => Effect.Effect<PublishedPreprintReview['authors']['named'], UnableToGetPersona, Prereviewers> = Effect.forEach(
  Prereviewers.getPersona,
  { concurrency: 'unbounded' },
)

const getClubName = UndefinedOr.match({
  onUndefined: () => Effect.undefined,
  onDefined: Clubs.getClubName,
})
