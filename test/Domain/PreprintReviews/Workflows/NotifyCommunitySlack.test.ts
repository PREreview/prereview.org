import { Effect, Layer, Option, pipe, Result } from 'effect'
import * as PreprintReviews from '../../../../src/Domain/PreprintReviews/index.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/Workflows/NotifyCommunitySlack.ts'
import { BiorxivPreprintId } from '../../../../src/Domain/Preprints/index.ts'
import { PublicPersona } from '../../../../src/Domain/Prereviewers/index.ts'
import { CommunitySlack } from '../../../../src/ExternalInteractions/index.ts'
import { html } from '../../../../src/html.ts'
import { PublicUrl } from '../../../../src/public-url.ts'
import { Doi } from '../../../../src/types/Doi.ts'
import { Name } from '../../../../src/types/Name.ts'
import { OrcidId } from '../../../../src/types/OrcidId.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

const review = (id: PreprintReviews.PublishedPreprintReview['id']) =>
  new PreprintReviews.PublishedPreprintReview({
    authors: {
      named: [
        new PublicPersona({ name: Option.some(Name('Josiah Carberry')), orcidId: OrcidId('0000-0002-1825-0097') }),
      ],
      anonymous: 0,
    },
    competingInterests: { _tag: 'NotAnswered' },
    content: { _tag: 'Full', text: html`<p>Hello</p>` },
    doi: Doi('10.5281/zenodo.12345'),
    id,
    license: 'CC-BY-4.0',
    live: false,
    preprint: new PreprintReviews.AvailablePreprint({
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

const preprintReviewId = () => fc.oneof(fc.integer(), fc.uuid())

describe('NotifyCommunitySlack', () => {
  it.effect.prop('when the Slack can be notified', [preprintReviewId(), fc.origin()], ([preprintReviewId, publicUrl]) =>
    Effect.gen(function* () {
      const sharePreprintReview = vi.fn<typeof CommunitySlack.CommunitySlack.Service.sharePreprintReview>(
        () => Effect.void,
      )

      const actual = yield* pipe(_.NotifyCommunitySlack(preprintReviewId), Effect.result).pipe(
        Effect.provide(Layer.mock(CommunitySlack.CommunitySlack, { sharePreprintReview })),
      )

      expect(actual).toStrictEqual(Result.void)
      expect(sharePreprintReview).toHaveBeenCalledWith({
        author: Name('Josiah Carberry'),
        url: new URL(`/reviews/${preprintReviewId}`, publicUrl),
      })
    }).pipe(
      Effect.provide([
        Layer.mock(PreprintReviews.PreprintReviews, {
          getPublishedPreprintReview: id => Effect.succeed(review(id)),
        }),
        Layer.succeed(PublicUrl, publicUrl),
      ]),
    ),
  )

  it.effect.prop(
    "when the Slack can't be notified",
    [
      preprintReviewId(),
      fc.origin(),
      fc.anything().map(cause => new CommunitySlack.FailedToSharePreprintReview({ cause })),
    ],
    ([preprintReviewId, publicUrl, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.NotifyCommunitySlack(preprintReviewId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new PreprintReviews.FailedToNotifyCommunitySlack({})))
      }).pipe(
        Effect.provide([
          Layer.mock(CommunitySlack.CommunitySlack, { sharePreprintReview: () => error }),
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPublishedPreprintReview: id => Effect.succeed(review(id)),
          }),
          Layer.succeed(PublicUrl, publicUrl),
        ]),
      ),
  )

  it.effect.prop(
    "when the published review can't be loaded",
    [
      preprintReviewId(),
      fc.origin(),
      fc.constantFrom(
        new PreprintReviews.PrereviewIsNotFound(),
        new PreprintReviews.PrereviewIsUnavailable({}),
        new PreprintReviews.PrereviewWasRemoved(),
      ),
    ],
    ([preprintReviewId, publicUrl, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.NotifyCommunitySlack(preprintReviewId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new PreprintReviews.FailedToNotifyCommunitySlack({})))
      }).pipe(
        Effect.provide([
          Layer.mock(CommunitySlack.CommunitySlack, {}),
          Layer.mock(PreprintReviews.PreprintReviews, { getPublishedPreprintReview: () => error }),
          Layer.succeed(PublicUrl, publicUrl),
        ]),
      ),
  )
})
