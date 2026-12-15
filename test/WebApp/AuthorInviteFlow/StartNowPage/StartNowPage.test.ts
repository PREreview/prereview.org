import { Effect, Layer, Option, Struct } from 'effect'
import { Locale } from '../../../../src/Context.ts'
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
import * as Queries from '../../../../src/EventSourcing/Queries.ts'
import { html } from '../../../../src/html.ts'
import * as Routes from '../../../../src/routes.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import { Doi } from '../../../../src/types/Doi.ts'
import { Name } from '../../../../src/types/Name.ts'
import { OrcidId } from '../../../../src/types/OrcidId.ts'
import * as _ from '../../../../src/WebApp/AuthorInviteFlow/StartNowPage/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('StartNowPage', () => {
  it.effect.prop(
    'when the invitation is for a dataset review',
    [fc.uuid(), fc.supportedLocale(), datasetReview()],
    ([invitationId, locale, review]) =>
      Effect.gen(function* () {
        const actual = yield* _.StartNowPage({ invitationId })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.OK,
          canonical: Routes.AuthorInviteStartNow.href({ invitationId }),
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
          allowRobots: false,
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {
            hasInvitationBeenDeclined: () => Effect.succeed(false),
            getReviewForInvitation: () => Effect.succeed(review),
          }),
          Layer.succeed(Locale, locale),
        ]),
      ),
  )

  it.effect.prop(
    'when the invitation is for a preprint review',
    [fc.uuid(), fc.supportedLocale()],
    ([invitationId, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.StartNowPage({ invitationId })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.OK,
          canonical: Routes.AuthorInviteStartNow.href({ invitationId }),
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
          allowRobots: false,
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {
            hasInvitationBeenDeclined: () => Effect.succeed(false),
            getReviewForInvitation: () => Effect.succeed(preprintReview),
          }),
          Layer.succeed(Locale, locale),
        ]),
      ),
  )

  it.effect.prop('when the invitation has been declined', [fc.uuid(), fc.supportedLocale()], ([invitationId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.StartNowPage({ invitationId })

      expect(actual).toStrictEqual({
        _tag: 'RedirectResponse',
        status: StatusCodes.SeeOther,
        location: Routes.AuthorInviteDecline.href({ invitationId }),
      })
    }).pipe(
      Effect.provide([
        Layer.mock(AuthorInvites.AuthorInvites, { hasInvitationBeenDeclined: () => Effect.succeed(true) }),
        Layer.succeed(Locale, locale),
      ]),
    ),
  )

  it.effect.prop(
    'when the invitation cannot be found',
    [
      fc.uuid(),
      fc.supportedLocale(),
      fc.constantFrom<Array<Partial<typeof AuthorInvites.AuthorInvites.Service>>>(
        { hasInvitationBeenDeclined: () => new InvitationNotFound() },
        {
          hasInvitationBeenDeclined: () => Effect.succeed(false),
          getReviewForInvitation: () => new InvitationNotFound(),
        },
      ),
    ],
    ([invitationId, locale, authorInvites]) =>
      Effect.gen(function* () {
        const actual = yield* _.StartNowPage({ invitationId })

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

  it.effect.prop("when the review can't be found", [fc.uuid(), fc.supportedLocale()], ([invitationId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.StartNowPage({ invitationId })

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
          getReviewForInvitation: () => new ReviewIsNotFound({}),
        }),
        Layer.succeed(Locale, locale),
      ]),
    ),
  )

  it.effect.prop(
    "when the invitation or review can't be loaded",
    [
      fc.uuid(),
      fc.supportedLocale(),
      fc.constantFrom<Array<Partial<typeof AuthorInvites.AuthorInvites.Service>>>(
        { hasInvitationBeenDeclined: () => new Queries.UnableToQuery({}) },
        {
          hasInvitationBeenDeclined: () => Effect.succeed(false),
          getReviewForInvitation: () => new ReviewIsUnavailable({}),
        },
      ),
    ],
    ([invitationId, locale, authorInvites]) =>
      Effect.gen(function* () {
        const actual = yield* _.StartNowPage({ invitationId })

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
