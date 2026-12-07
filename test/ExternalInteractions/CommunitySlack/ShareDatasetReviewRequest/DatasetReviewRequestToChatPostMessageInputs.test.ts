import { Array, Effect, Option } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import type { Slack } from '../../../../src/ExternalApis/index.ts'
import * as _ from '../../../../src/ExternalInteractions/CommunitySlack/ShareDatasetReviewRequest/DatasetReviewRequestToChatPostMessageInputs.ts'
import { html, rawHtml } from '../../../../src/html.ts'
import { PublicUrl } from '../../../../src/public-url.ts'
import { Doi, Name, NonEmptyString, OrcidId, Temporal } from '../../../../src/types/index.ts'
import { expect, it } from '../../../vitest.ts'

it.effect.each<
  [string, _.DatasetReviewRequestWithThread, Array.NonEmptyReadonlyArray<Slack.ChatPostMessageInput['blocks']>]
>([
  [
    'with abstract',
    {
      author: Option.some(NonEmptyString.NonEmptyString('Josiah Carberry')),
      dataset: new Datasets.Dataset({
        abstract: {
          text: html`<p>
            The submitted dataset contains the metadata collected from 500 articles in the field of ecology and
            evolution.
          </p>`,
          language: 'en',
        },
        authors: [{ name: Name.Name('Jesse Wolf') }, { name: Name.Name('Rebekah Oomen') }],
        id: new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') }),
        posted: Temporal.PlainDate.from('2022-09-02'),
        title: {
          text: html`Metadata collected from 500 articles in the field of ecology and evolution`,
          language: 'en',
        },
        url: new URL('https://datadryad.org/dataset/doi:10.5061/dryad.wstqjq2n3'),
      }),
      thread: {
        main: "Here's the main",
        detail: "Here's the detail",
        abstract: Option.some("Here's the abstract"),
        callToAction: "Here's the call to action",
      },
    },
    [
      [{ type: 'markdown', text: "Here's the main" }],
      [{ type: 'markdown', text: "Here's the detail" }],
      [
        { type: 'markdown', text: "Here's the abstract" },
        {
          type: 'rich_text',
          elements: [
            {
              type: 'rich_text_quote',
              elements: [
                {
                  type: 'text',
                  text: 'The submitted dataset contains the metadata collected from 500 articles in the field of ecology and evolution.',
                },
              ],
            },
          ],
        },
      ],
      [
        { type: 'markdown', text: "Here's the call to action" },
        {
          type: 'actions',
          elements: [
            {
              type: 'button',
              text: { type: 'plain_text', text: 'Write a PREreview' },
              style: 'primary',
              url: new URL('http://example.com/datasets/doi-10.5061-dryad.wstqjq2n3/review-this-dataset'),
            },
          ],
        },
      ],
    ],
  ],
  [
    'without abstract',
    {
      author: Option.some(NonEmptyString.NonEmptyString('Jean-Baptiste Botul')),
      dataset: new Datasets.Dataset({
        authors: [{ name: Name.Name('Rowan Cockett'), orcid: OrcidId.OrcidId('0000-0002-7859-8394') }],
        id: new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.9ghx3ffhb') }),
        posted: Temporal.PlainDate.from({ year: 2024, month: 5, day: 11 }),
        title: { language: 'en', text: rawHtml('Embracing Reuse in Scientific Communication') },
        url: new URL('https://datadryad.org/dataset/doi:10.5061/dryad.9ghx3ffhb'),
      }),
      thread: {
        main: 'This is the main',
        detail: 'This is the detail',
        abstract: Option.none(),
        callToAction: 'This is the call to action',
      },
    },
    [
      [{ type: 'markdown', text: 'This is the main' }],
      [{ type: 'markdown', text: 'This is the detail' }],
      [
        { type: 'markdown', text: 'This is the call to action' },
        {
          type: 'actions',
          elements: [
            {
              type: 'button',
              text: { type: 'plain_text', text: 'Write a PREreview' },
              style: 'primary',
              url: new URL('http://example.com/datasets/doi-10.5061-dryad.9ghx3ffhb/review-this-dataset'),
            },
          ],
        },
      ],
    ],
  ],
])('DatasetReviewRequestToChatPostMessageInputs (%s)', ([, reviewRequest, expectedBlocks]) =>
  Effect.gen(function* () {
    const actual = yield* _.DatasetReviewRequestToChatPostMessageInputs(reviewRequest)

    expect(actual).toStrictEqual(
      Array.map(expectedBlocks, blocks => ({ blocks, unfurlLinks: false, unfurlMedia: false })),
    )
  }).pipe(Effect.provideService(PublicUrl, new URL('http://example.com'))),
)
