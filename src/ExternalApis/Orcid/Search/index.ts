import { Effect, flow } from 'effect'
import { HttpClient } from 'effect/http'
import { SearchResultsAreUnavailable } from '../SearchResults.ts'
import { CreateRequest } from './CreateRequest.ts'
import { HandleResponse } from './HandleResponse.ts'

export const Search = flow(
  CreateRequest,
  Effect.andThen(HttpClient.execute),
  Effect.andThen(HandleResponse),
  Effect.catchTag('HttpClientError', error => new SearchResultsAreUnavailable({ cause: error })),
  Effect.withSpan('Orcid.search'),
)
