import { Array, Effect, Equal, flow } from 'effect'
import { HttpClientResponse } from 'effect/http'
import * as StatusCodes from '../../../StatusCodes.ts'
import { SearchResponse, type SearchResults, SearchResultsAreUnavailable } from '../SearchResults.ts'

export const HandleResponse = flow(
  HttpClientResponse.filterStatus(Equal.equals(StatusCodes.OK)),
  Effect.andThen(HttpClientResponse.schemaBodyJson(SearchResponse)),
  Effect.map(({ numFound, result }): SearchResults => ({
    numFound,
    orcidIds: Array.map(result, ({ orcidIdentifier }) => orcidIdentifier.path),
  })),
  Effect.catchTag(['HttpClientError', 'SchemaError'], error => new SearchResultsAreUnavailable({ cause: error })),
)
