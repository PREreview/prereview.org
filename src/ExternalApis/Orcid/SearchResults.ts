import { Data, identity, Schema, SchemaTransformation } from 'effect'
import { OrcidId } from '../../types/index.ts'

const Result = Schema.Array(
  Schema.Struct({ orcidIdentifier: Schema.Struct({ path: OrcidId.OrcidIdSchema }) }).pipe(
    Schema.encodeKeys({ orcidIdentifier: 'orcid-identifier' }),
  ),
)

export const SearchResponse = Schema.Struct({
  numFound: Schema.Int,
  // ORCID sends null rather than an empty list when nothing matches.
  result: Schema.NullOr(Result).pipe(
    Schema.decodeTo(
      Schema.toType(Result),
      SchemaTransformation.transform({ decode: result => result ?? [], encode: identity }),
    ),
  ),
}).pipe(Schema.encodeKeys({ numFound: 'num-found' }))

export interface SearchResults {
  readonly numFound: number
  readonly orcidIds: ReadonlyArray<OrcidId.OrcidId>
}

export class SearchResultsAreUnavailable extends Data.TaggedError('SearchResultsAreUnavailable')<{ cause?: unknown }> {}
