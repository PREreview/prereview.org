import { Effect, pipe } from 'effect'
import { Locale } from '../../Context.ts'
import { ServerNames } from '../../Domain/Preprints/index.ts'
import * as Prereviews from '../../Domain/Prereviews/index.ts'
import { ReviewRequests } from '../../Domain/ReviewRequests/index.ts'
import { PublicUrl } from '../../public-url.ts'
import type { PageResponse } from '../Response/index.ts'
import { createPage } from './HomePage.ts'

export const HomePage: Effect.Effect<PageResponse, never, Prereviews.Prereviews | ReviewRequests | Locale | PublicUrl> =
  pipe(
    Effect.all(
      {
        locale: Locale,
        recentPrereviews: Prereviews.getFiveMostRecent,
        recentReviewRequests: ReviewRequests.getFiveMostRecent,
        publicUrl: PublicUrl,
      },
      { concurrency: 'unbounded' },
    ),
    Effect.let('statistics', () => ({ prereviews: 2496, servers: ServerNames.length, users: 5149 })),
    Effect.map(createPage),
    Effect.withSpan('HomePage'),
  )
