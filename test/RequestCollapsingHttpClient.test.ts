import { Cause, type Duration, Effect, Exit, Fiber, pipe } from 'effect'
import { HttpClient, type HttpClientError, HttpClientResponse } from 'effect/http'
import { TestClock } from 'effect/testing'
import * as _ from '../src/RequestCollapsingHttpClient.ts'
import { describe, expect, it } from './vitest.ts'

describe('requestCollapsingHttpClient', () => {
  it.effect('when the requests are sent in parallel', () =>
    Effect.gen(function* () {
      let responseCount = 0

      const client = yield* pipe(
        _.requestCollapsingHttpClient,
        Effect.provideService(
          HttpClient.HttpClient,
          stubbedClient(() => {
            responseCount++
            return new Response(`response ${responseCount}`)
          }, '30 seconds'),
        ),
      )

      const response1 = yield* Effect.forkChild(
        Effect.andThen(client.get('http://example.com'), response => response.text),
      )
      yield* TestClock.adjust('1 second')
      const response2 = yield* Effect.forkChild(
        Effect.andThen(client.get('http://example.com'), response => response.text),
      )

      yield* TestClock.adjust('30 seconds')

      const actual = yield* Effect.all([Fiber.join(response1), Fiber.join(response2)])

      expect(responseCount).toBe(1)
      expect(actual).toStrictEqual(['response 1', 'response 1'])
    }),
  )

  it.effect('when the first request is interrupted', () =>
    Effect.gen(function* () {
      const client = yield* pipe(
        _.requestCollapsingHttpClient,
        Effect.provideService(
          HttpClient.HttpClient,
          stubbedClient(() => new Response(), '30 seconds'),
        ),
      )

      const response1 = yield* Effect.forkChild(client.get('http://example.com'))
      yield* TestClock.adjust('1 second')
      const response2 = yield* Effect.forkChild(client.get('http://example.com'))

      yield* Effect.forkChild(Fiber.interrupt(response1))
      yield* TestClock.adjust('30 seconds')

      const [actual1, actual2] = yield* Effect.all([Fiber.await(response1), Fiber.await(response2)])

      expect(Exit.hasInterrupts(actual1)).toBeTruthy()
      expect(Exit.isSuccess(actual2)).toBeTruthy()
    }),
  )

  it.effect("doesn't wait for the response when interrupted", () =>
    Effect.gen(function* () {
      const client = yield* pipe(
        _.requestCollapsingHttpClient,
        Effect.provideService(
          HttpClient.HttpClient,
          stubbedClient(() => new Response(), '30 seconds'),
        ),
      )

      const response = yield* Effect.forkChild(Effect.timeout(client.get('http://example.com'), '2 seconds'))
      yield* TestClock.adjust('2 seconds')

      const actual = yield* Fiber.await(response)

      expect(actual).toStrictEqual(Exit.fail(new Cause.TimeoutError("Operation timed out after '2s'")))
    }),
  )

  it.effect('when the requests are sent in serial', () =>
    Effect.gen(function* () {
      let responseCount = 0

      const client = yield* pipe(
        _.requestCollapsingHttpClient,
        Effect.provideService(
          HttpClient.HttpClient,
          stubbedClient(() => {
            responseCount++
            return new Response(`response ${responseCount}`)
          }, '30 seconds'),
        ),
      )

      const response1 = yield* Effect.forkChild(
        Effect.andThen(client.get('http://example.com'), response => response.text),
      )
      yield* TestClock.adjust('30 seconds')
      const response2 = yield* Effect.forkChild(
        Effect.andThen(client.get('http://example.com'), response => response.text),
      )

      yield* TestClock.adjust('30 seconds')
      const actual = yield* Effect.all([Fiber.join(response1), Fiber.join(response2)])

      expect(responseCount).toBe(2)
      expect(actual).toStrictEqual(['response 1', 'response 2'])
    }),
  )

  it.effect('when a request immediately follows another', () =>
    Effect.gen(function* () {
      let responseCount = 0

      const client = yield* pipe(
        _.requestCollapsingHttpClient,
        Effect.provideService(
          HttpClient.HttpClient,
          HttpClient.makeWith<never, never, HttpClientError.HttpClientError, never>(
            Effect.andThen(request => {
              responseCount++
              return Effect.succeed(HttpClientResponse.fromWeb(request, new Response(`response ${responseCount}`)))
            }),
            Effect.succeed,
          ),
        ),
      )

      const response1 = yield* client.get('http://example.com')
      const response2 = yield* client.get('http://example.com')

      expect(responseCount).toBe(2)
      expect(response2).not.toBe(response1)
    }),
  )

  it.effect('when the requests are different', () =>
    Effect.gen(function* () {
      let responseCount = 0

      const client = yield* pipe(
        _.requestCollapsingHttpClient,
        Effect.provideService(
          HttpClient.HttpClient,
          stubbedClient(() => {
            responseCount++
            return new Response(`response ${responseCount}`)
          }, '30 seconds'),
        ),
      )

      const response1 = yield* Effect.forkChild(
        Effect.andThen(client.get('http://example.com'), response => response.text),
      )
      yield* TestClock.adjust('1 second')
      const response2 = yield* Effect.forkChild(
        Effect.andThen(client.get('http://not-example.com/'), response => response.text),
      )

      yield* TestClock.adjust('30 seconds')
      const actual = yield* Effect.all([Fiber.join(response1), Fiber.join(response2)])

      expect(responseCount).toBe(2)
      expect(actual).toStrictEqual(['response 1', 'response 2'])
    }),
  )
})

const stubbedClient = (response: () => Response, responseDelay: Duration.Input = 0): HttpClient.HttpClient =>
  HttpClient.makeWith<never, never, HttpClientError.HttpClientError, never>(
    Effect.andThen(request =>
      Effect.delay(
        Effect.sync(() => HttpClientResponse.fromWeb(request, response())),
        responseDelay,
      ),
    ),
    Effect.succeed,
  )
