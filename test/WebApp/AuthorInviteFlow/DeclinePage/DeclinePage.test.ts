import { Effect, Layer, Option, Struct } from 'effect'
import { Locale } from '../../../../src/Context.ts'
import * as DeclineInvite from '../../../../src/Domain/AuthorInvites/DeclineInvite/Command.ts'
import {
  ReviewIsNotFound,
  ReviewIsUnavailable,
} from '../../../../src/Domain/AuthorInvites/GetReviewForInvitation/index.ts'
import { InvitationNotFound } from '../../../../src/Domain/AuthorInvites/HasInvitationBeenDeclined/Query.ts'
import * as AuthorInvites from '../../../../src/Domain/AuthorInvites/index.ts'
import { PublishedDatasetReview } from '../../../../src/Domain/DatasetReviews/index.ts'
import { AvailablePreprint, PublishedPreprintReview } from '../../../../src/Domain/PreprintReviews/index.ts'
import { BiorxivPreprintId } from '../../../../src/Domain/Preprints/index.ts'
import { PublicPersona } from '../../../../src/Domain/Prereviewers/index.ts'
import * as Commands from '../../../../src/EventSourcing/Commands.ts'
import * as Queries from '../../../../src/EventSourcing/Queries.ts'
import { html } from '../../../../src/html.ts'
import * as Routes from '../../../../src/routes.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import { Doi } from '../../../../src/types/Doi.ts'
import { Name } from '../../../../src/types/Name.ts'
import { OrcidId } from '../../../../src/types/OrcidId.ts'
import * as _ from '../../../../src/WebApp/AuthorInviteFlow/DeclinePage/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('DeclinePage', () => {
  it.effect.prop('when the invitation has been declined', [fc.uuid(), fc.supportedLocale()], ([invitationId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.DeclinePage({ invitationId })

      expect(actual).toStrictEqual({
        _tag: 'StreamlinePageResponse',
        canonical: Routes.AuthorInviteDecline.href({ invitationId }),
        status: StatusCodes.OK,
        title: expect.anything(),
        main: expect.anything(),
        skipToLabel: 'main',
        js: [],
        allowRobots: false,
      })
    }).pipe(
      Effect.provide([
        Layer.mock(AuthorInvites.AuthorInvites, {
          hasInvitationBeenDeclined: () => Effect.succeed(true),
          hasInvitationBeenAcceptedByAnyone: () => Effect.succeed(false),
        }),
        Layer.succeed(Locale, locale),
      ]),
    ),
  )

  it.effect.prop('when the invitation has been accepted', [fc.uuid(), fc.supportedLocale()], ([invitationId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.DeclinePage({ invitationId })

      expect(actual).toStrictEqual({
        _tag: 'PageResponse',
        status: StatusCodes.NotFound,
        title: expect.anything(),
        main: expect.anything(),
        skipToLabel: 'main',
        js: [],
      })
    }).pipe(
      Effect.provide([
        Layer.mock(AuthorInvites.AuthorInvites, {
          hasInvitationBeenDeclined: () => Effect.succeed(false),
          hasInvitationBeenAcceptedByAnyone: () => Effect.succeed(true),
        }),
        Layer.succeed(Locale, locale),
      ]),
    ),
  )

  it.effect.prop(
    'when the invitation has not been declined',
    [fc.uuid(), fc.supportedLocale(), fc.oneof(datasetReview(), fc.constant(preprintReview))],
    ([invitationId, locale, review]) =>
      Effect.gen(function* () {
        const actual = yield* _.DeclinePage({ invitationId })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.OK,
          canonical: Routes.AuthorInviteDecline.href({ invitationId }),
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'form',
          js: [],
          allowRobots: false,
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {
            hasInvitationBeenDeclined: () => Effect.succeed(false),
            hasInvitationBeenAcceptedByAnyone: () => Effect.succeed(false),
            getReviewForInvitation: () => Effect.succeed(review),
          }),
          Layer.succeed(Locale, locale),
        ]),
      ),
  )

  it.effect.prop("when the review can't be found", [fc.uuid(), fc.supportedLocale()], ([invitationId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.DeclinePage({ invitationId })

      expect(actual).toStrictEqual({
        _tag: 'PageResponse',
        status: StatusCodes.NotFound,
        title: expect.anything(),
        main: expect.anything(),
        skipToLabel: 'main',
        js: [],
      })
    }).pipe(
      Effect.provide([
        Layer.mock(AuthorInvites.AuthorInvites, {
          hasInvitationBeenDeclined: () => Effect.succeed(false),
          hasInvitationBeenAcceptedByAnyone: () => Effect.succeed(false),
          getReviewForInvitation: () => new ReviewIsNotFound({}),
        }),
        Layer.succeed(Locale, locale),
      ]),
    ),
  )

  it.effect.prop("when the review can't be loaded", [fc.uuid(), fc.supportedLocale()], ([invitationId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.DeclinePage({ invitationId })

      expect(actual).toStrictEqual({
        _tag: 'PageResponse',
        status: StatusCodes.ServiceUnavailable,
        title: expect.anything(),
        main: expect.anything(),
        skipToLabel: 'main',
        js: [],
      })
    }).pipe(
      Effect.provide([
        Layer.mock(AuthorInvites.AuthorInvites, {
          hasInvitationBeenDeclined: () => Effect.succeed(false),
          hasInvitationBeenAcceptedByAnyone: () => Effect.succeed(false),
          getReviewForInvitation: () => new ReviewIsUnavailable({}),
        }),
        Layer.succeed(Locale, locale),
      ]),
    ),
  )

  it.effect.prop('when the invitation cannot be found', [fc.uuid(), fc.supportedLocale()], ([invitationId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.DeclinePage({ invitationId })

      expect(actual).toStrictEqual({
        _tag: 'PageResponse',
        status: StatusCodes.NotFound,
        title: expect.anything(),
        main: expect.anything(),
        skipToLabel: 'main',
        js: [],
      })
    }).pipe(
      Effect.provide([
        Layer.mock(AuthorInvites.AuthorInvites, {
          hasInvitationBeenDeclined: () => new InvitationNotFound(),
          hasInvitationBeenAcceptedByAnyone: () => Effect.succeed(false),
        }),
        Layer.succeed(Locale, locale),
      ]),
    ),
  )

  it.effect.prop("when the invitation can't be checked", [fc.uuid(), fc.supportedLocale()], ([invitationId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.DeclinePage({ invitationId })

      expect(actual).toStrictEqual({
        _tag: 'PageResponse',
        status: StatusCodes.ServiceUnavailable,
        title: expect.anything(),
        main: expect.anything(),
        skipToLabel: 'main',
        js: [],
      })
    }).pipe(
      Effect.provide([
        Layer.mock(AuthorInvites.AuthorInvites, {
          hasInvitationBeenDeclined: () => new Queries.UnableToQuery({}),
          hasInvitationBeenAcceptedByAnyone: () => Effect.succeed(false),
        }),
        Layer.succeed(Locale, locale),
      ]),
    ),
  )
})

describe('DeclineSubmission', () => {
  it.effect.prop(
    'when the invitation can be declined',
    [fc.uuid(), fc.supportedLocale(), fc.oneof(fc.uuid(), fc.integer())],
    ([invitationId, locale, reviewId]) =>
      Effect.gen(function* () {
        const actual = yield* _.DeclineSubmission({ invitationId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.AuthorInviteDecline.href({ invitationId }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {
            getReviewIdForInvitation: () => Effect.succeed(reviewId),
            declineInvite: input =>
              Effect.sync(() => {
                expect(input).toStrictEqual({ invitationId, reviewId, declinedAt: expect.anything() })
              }),
          }),
          Layer.succeed(Locale, locale),
        ]),
      ),
  )

  it.effect.prop(
    'when the invitation cannot be found or has been accepted',
    [
      fc.uuid(),
      fc.supportedLocale(),
      fc.constantFrom<Array<Partial<typeof AuthorInvites.AuthorInvites.Service>>>(
        { getReviewIdForInvitation: () => new InvitationNotFound() },
        {
          getReviewIdForInvitation: () => Effect.succeed(12345),
          declineInvite: () => new DeclineInvite.InvitationNotFound(),
        },
        {
          getReviewIdForInvitation: () => Effect.succeed(12345),
          declineInvite: () => new DeclineInvite.InvitationHasBeenAccepted(),
        },
      ),
    ],
    ([invitationId, locale, authorInvites]) =>
      Effect.gen(function* () {
        const actual = yield* _.DeclineSubmission({ invitationId })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.NotFound,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(Effect.provide([Layer.mock(AuthorInvites.AuthorInvites, authorInvites), Layer.succeed(Locale, locale)])),
  )

  it.effect.prop(
    "when the invitation can't be declined",
    [
      fc.uuid(),
      fc.supportedLocale(),
      fc.constantFrom<Array<Partial<typeof AuthorInvites.AuthorInvites.Service>>>(
        { getReviewIdForInvitation: () => new Queries.UnableToQuery({}) },
        {
          getReviewIdForInvitation: () => Effect.succeed(12345),
          declineInvite: () => new Commands.UnableToHandleCommand({}),
        },
      ),
    ],
    ([invitationId, locale, authorInvites]) =>
      Effect.gen(function* () {
        const actual = yield* _.DeclineSubmission({ invitationId })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.ServiceUnavailable,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(Effect.provide([Layer.mock(AuthorInvites.AuthorInvites, authorInvites), Layer.succeed(Locale, locale)])),
  )
})

function datasetReview() {
  return fc.tuple(fc.publishedDatasetReview(), fc.publicPersona(), fc.dataset()).map(
    ([review, author, dataset]) =>
      new PublishedDatasetReview({
        ...Struct.omit(review, ['clubId']),
        author,
        otherAuthors: [],
        anonymousAuthors: 0,
        club: Option.none(),
        dataset,
      }),
  )
}

const preprintReview = new PublishedPreprintReview({
  authors: {
    named: [new PublicPersona({ name: Option.some(Name('Josiah Carberry')), orcidId: OrcidId('0000-0002-1825-0097') })],
    anonymous: 0,
  },
  competingInterests: { _tag: 'NotAnswered' },
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
  doi: Doi('10.5281/zenodo.12345'),
  id: 12345,
  license: 'CC-BY-4.0',
  live: false,
  preprint: new AvailablePreprint({
    id: new BiorxivPreprintId({ value: Doi('10.1101/abcde') }),
    language: 'en',
    title: html`A preprint`,
    url: new URL('https://www.biorxiv.org/content/10.1101/abcde'),
  }),
  published: Temporal.PlainDate.from('2026-11-10'),
  requested: false,
  topics: [],
  useOfAi: { _tag: 'NotAnswered' },
})
