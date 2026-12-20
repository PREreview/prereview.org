import { Context, type Option, type Redacted } from 'effect'
import type { URL } from 'node:url'

export { PeerReviewInput, PeerReviews } from './PeerReviews.ts'
export { PersonalDetails } from './PersonalDetails.ts'
export type { SearchResults } from './SearchResults.ts'

export class OrcidApi extends Context.Service<OrcidApi, { origin: URL; token: Option.Option<Redacted.Redacted> }>()(
  'OrcidApi',
) {}
