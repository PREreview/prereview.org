import { Effect, pipe } from 'effect'
import { HttpClient } from 'effect/http'
import { type TextTopics, TextTopicsAreUnavailable } from '../TextTopics.ts'
import { CreateRequest } from './CreateRequest.ts'
import { HandleResponse } from './HandleResponse.ts'

export const GetTopicsForText = (
  text: Parameters<typeof CreateRequest>[0],
): Effect.Effect<TextTopics, TextTopicsAreUnavailable, HttpClient.HttpClient> =>
  pipe(
    CreateRequest(text),
    Effect.andThen(HttpClient.execute),
    Effect.andThen(HandleResponse),
    Effect.catchTags({
      HttpBodyError: error => new TextTopicsAreUnavailable({ cause: error }),
      HttpClientError: error => new TextTopicsAreUnavailable({ cause: error }),
    }),
    Effect.tapError(error =>
      Effect.logError('Failed to get topics for text from OpenAlex').pipe(Effect.annotateLogs({ error })),
    ),
    Effect.withSpan('OpenAlex.getTopicsForText'),
  )
