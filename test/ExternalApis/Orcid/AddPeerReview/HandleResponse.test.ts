import { Effect } from 'effect'
import * as _ from '../../../../src/ExternalApis/Orcid/AddPeerReview/HandleResponse.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('HandleResponse', () => {
  describe('with a 201 status code', () => {
    describe('with a location', () => {
      it.effect.prop(
        'returns the put-code',
        [
          fc.integer({ min: 1 }).chain(putCode =>
            fc.tuple(
              fc.constant(putCode),
              fc.httpClientResponse({
                status: fc.constant(StatusCodes.Created),
                headers: fc
                  .orcidId()
                  .map(
                    orcidId =>
                      new Headers({ location: `https://api.orcid.org/v3.0/${orcidId}/peer-review/${putCode}` }),
                  ),
              }),
            ),
          ),
        ],
        ([[putCode, response]]) =>
          Effect.gen(function* () {
            const actual = yield* _.HandleResponse(response)

            expect(actual).toStrictEqual(putCode)
          }),
      )
    })

    describe('without a location', () => {
      it.effect.prop(
        'returns an error',
        [fc.httpClientResponse({ status: fc.constant(StatusCodes.Created), headers: fc.constant(new Headers()) })],
        ([response]) =>
          Effect.gen(function* () {
            const actual = yield* Effect.flip(_.HandleResponse(response))

            expect(actual._tag).toStrictEqual('PeerReviewsAreUnavailable')
          }),
      )
    })
  })

  describe('with a 409 status code', () => {
    describe('because the peer review has already been added', () => {
      it.effect.prop(
        'returns an error',
        [
          fc.httpClientResponse({
            status: fc.constant(StatusCodes.Conflict),
            json: fc.constant({
              'response-code': 409,
              'developer-message':
                '409 Conflict: You have already added this activity (matched by external identifiers), please see element with put-code 123. If you are trying to edit the item, please use PUT instead of POST.',
              'user-message': 'There was an error when updating the record. Please try again.',
              'error-code': 9021,
              'more-info': 'https://members.orcid.org/api/resources/troubleshooting',
            }),
          }),
        ],
        ([response]) =>
          Effect.gen(function* () {
            const actual = yield* Effect.flip(_.HandleResponse(response))

            expect(actual._tag).toStrictEqual('PeerReviewAlreadyExists')
          }),
      )
    })

    describe('for another reason', () => {
      it.effect.prop(
        'returns an error',
        [
          fc.httpClientResponse({
            status: fc.constant(StatusCodes.Conflict),
            json: fc.oneof(
              fc.constant({ 'response-code': 409, 'error-code': 9018 }),
              fc.constant({ 'response-code': 409, 'error-code': 9044 }),
              fc.json(),
            ),
          }),
        ],
        ([response]) =>
          Effect.gen(function* () {
            const actual = yield* Effect.flip(_.HandleResponse(response))

            expect(actual._tag).toStrictEqual('PeerReviewsAreInaccessible')
          }),
      )
    })
  })

  describe.each([
    ['401', StatusCodes.Unauthorized, 'PeerReviewsAreUnauthorized'],
    ['403', StatusCodes.Forbidden, 'PeerReviewsAreUnauthorized'],
    ['404', StatusCodes.NotFound, 'PeerReviewsAreNotFound'],
  ] as const)('with a %s status code', (_name, status, expected) => {
    it.effect.prop('returns an error', [fc.httpClientResponse({ status: fc.constant(status) })], ([response]) =>
      Effect.gen(function* () {
        const actual = yield* Effect.flip(_.HandleResponse(response))

        expect(actual._tag).toStrictEqual(expected)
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
                  StatusCodes.Created,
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
        }),
    )
  })
})
