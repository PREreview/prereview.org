import { Effect } from 'effect'
import * as _ from '../../../../src/ExternalApis/Orcid/DeletePeerReview/HandleResponse.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('HandleResponse', () => {
  it.effect.prop(
    'with a 204 status code',
    [fc.httpClientResponse({ status: fc.constant(StatusCodes.NoContent) })],
    ([response]) =>
      Effect.gen(function* () {
        const actual = yield* _.HandleResponse(response)

        expect(actual).toStrictEqual(undefined)
      }),
  )

  describe.each([
    ['401', StatusCodes.Unauthorized, 'PeerReviewsAreUnauthorized'],
    ['403', StatusCodes.Forbidden, 'PeerReviewsAreUnauthorized'],
    ['404', StatusCodes.NotFound, 'PeerReviewIsNotFound'],
    ['409', StatusCodes.Conflict, 'PeerReviewsAreInaccessible'],
  ] as const)('with a %s status code', (_name, status, expected) => {
    it.effect.prop('returns an error', [fc.httpClientResponse({ status: fc.constant(status) })], ([response]) =>
      Effect.gen(function* () {
        const actual = yield* Effect.flip(_.HandleResponse(response))

        expect(actual._tag).toStrictEqual(expected)
        expect(actual.cause).toMatchObject({ _tag: 'HttpClientError', reason: { _tag: 'StatusCodeError', response } })
      }),
    )
  })

  describe('with another status code', () => {
    it.effect.prop(
      'returns an error',
      [
        fc.httpClientResponse({
          status: fc
            .statusCode()
            .filter(
              status =>
                ![
                  StatusCodes.NoContent,
                  StatusCodes.Unauthorized,
                  StatusCodes.Forbidden,
                  StatusCodes.NotFound,
                  StatusCodes.Conflict,
                ].includes(status),
            ),
        }),
      ],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.flip(_.HandleResponse(response))

          expect(actual._tag).toStrictEqual('PeerReviewsAreUnavailable')
          expect(actual.cause).toMatchObject({ _tag: 'HttpClientError', reason: { _tag: 'StatusCodeError', response } })
        }),
    )
  })
})
