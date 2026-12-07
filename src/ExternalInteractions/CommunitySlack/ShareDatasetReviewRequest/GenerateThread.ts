import { Array, Boolean, Data, Effect, Option, pipe, Schema, Struct } from 'effect'
import { LanguageModel } from 'effect/ai'
import * as Datasets from '../../../Domain/Datasets/index.ts'
import { renderDateString } from '../../../time.ts'

import { Doi, type NonEmptyString } from '../../../types/index.ts'

export interface DatasetReviewRequest {
  readonly author: Option.Option<NonEmptyString.NonEmptyString>
  readonly dataset: Datasets.Dataset
}

export type Thread = typeof ThreadSchema.Type

const ThreadSchema = Schema.Struct({
  main: Schema.NonEmptyString,
  detail: Schema.NonEmptyString,
  abstract: Schema.OptionFromNullOr(Schema.NonEmptyString),
  callToAction: Schema.NonEmptyString,
})

export class FailedToGenerateThreadForADatasetReviewRequest extends Data.TaggedError(
  'FailedToGenerateThreadForADatasetReviewRequest',
)<{
  cause?: unknown
}> {}

export const GenerateThread = Effect.fn('CommunitySlack.generateThread')(
  function* ({ author, dataset }: DatasetReviewRequest) {
    const hasAbstract = Option.isSome(Option.fromNullishOr(dataset.abstract))

    const response = yield* LanguageModel.generateObject({
      prompt: [
        {
          role: 'system',
          content: `
Write in friendly, simple, natural language.
Write in the active voice.
Write in US English (en-US).
You can include emojis.
Do not include hashtags.
Be positive, but ensure you don't discourage those who might feel marginalized or suffer from something like imposter syndrome from participating.
Don't use hyperbole.
Use objective vocabulary.
Don't repeat terms.
Use Markdown formatting.
Use 'PREreview' instead of 'review' or 'peer review'.
        `,
        },
        {
          role: 'user',
          content: `
Someone has requested a review of a research dataset. The requester is not reviewing the dataset themselves; they might be an author.

Write a series of posts to form a thread on Slack.

${Option.match(Option.fromNullishOr(dataset.abstract), {
  onSome: () => `
For the opening post, write a sentence of about 16 words using the most important keywords, disciplines and topics mentioned in the abstract, saying that the requester is looking for people to review the dataset. Highlight the terms in bold. Include a prompt to see more details by opening the thread and looking at the replies.
`,
  onNone: () => `
For the opening post, write a sentence of about 16 words using 1 or 2 important keywords, disciplines and topics mentioned in the title, saying that the requester is looking for people to review the dataset. Highlight the terms in bold. Include a prompt to see more details by opening the thread and looking at the replies.
`,
})}

In the first reply, thank the reader and provide them with details about the dataset.

${Option.match(Option.fromNullishOr(dataset.abstract), {
  onSome: () => `
In the second reply, prompt the user to read the abstract. We will append the abstract itself.
`,
  onNone: () => `
In the second reply, leave it null as the dataset does not have an abstract.
`,
})}

In the final reply, provide a call to action to write the review or to pass on the request. We will append a button to write the review.
        `,
        },
        {
          role: 'user',
          content: `
${Option.match(author, {
  onNone: () => 'Requester: Unknown',
  onSome: author => `Requester: """${author}"""`,
})}

Title: """${dataset.title.text.toString()}"""

${Array.match(dataset.authors, {
  onEmpty: () => '',
  onNonEmpty: authors => `Authors: """${formatList(Array.map(authors, Struct.get('name')))}"""`,
})}

Repository: """${Datasets.getRepositoryName(dataset.id)}"""

DOI: """${Doi.toUrl(dataset.id.value).href}"""

Posted: """${renderDateString('en')(dataset.posted)}"""

${Option.match(Option.fromNullishOr(dataset.abstract), {
  onSome: abstract => `
Abstract: """
${abstract.text.toString()}
"""
  `,
  onNone: () => '',
})}
  `,
        },
        {
          role: 'user',
          content: `
Here are ${Array.length(examples)} examples from previous requests:

${pipe(
  Boolean.match(hasAbstract, {
    onTrue: () => examples,
    onFalse: () => Array.map(examples, Struct.evolve({ abstract: () => null })),
  }),
  Array.map(
    exampleThread => `
\`\`\`json
${JSON.stringify(exampleThread)}
\`\`\`
`,
  ),
  Array.join('\n'),
)}
    `,
        },
      ],
      schema: ThreadSchema,
    })

    return response.value
  },
  Effect.catch(error => new FailedToGenerateThreadForADatasetReviewRequest({ cause: error })),
)

function formatList(list: ReadonlyArray<string>) {
  const formatter = new Intl.ListFormat('en')

  return formatter.format(list)
}

const examples: Array.NonEmptyReadonlyArray<Schema.Codec.Encoded<typeof ThreadSchema>> = [
  {
    main: '🦋 Chris Wilkinson needs your help with reviews of a dataset all about **authorship**, **early-career researchers**, and publishing in **ecology and evolution**. I’ll reply to this post with more details. 💬',
    detail:
      '🙌 Thanks for taking a look. The dataset is:\n\n**[Metadata collected from 500 articles in the field of ecology and evolution](https://doi.org/10.5061/dryad.wstqjq2n3)**\nby Jesse Wolf, Layla MacKay, Sarah Haworth, and others\n\n**Posted**\nSeptember 2, 2022\n\n**Repository**\nDryad',
    abstract: 'Looks interesting? Have a look at the abstract: 🔍',
    callToAction:
      'Still with me? Great stuff. 👏\n\nPlease do help Chris Wilkinson with a PREreview, or pass this on to someone who could.',
  },
  {
    main: 'Someone is looking for PREreviews of a dataset on 📚 **article metadata** and the **career stage** of authors in **ecology and evolution**. See in the replies for more.',
    detail:
      '👏 Thanks for checking this out! The dataset is **[Metadata collected from 500 articles in the field of ecology and evolution](https://doi.org/10.5061/dryad.wstqjq2n3)** by Jesse Wolf, Layla MacKay, Sarah Haworth, and others.\n\n**Posted**\nSeptember 2, 2022\n\n**Repository**\nDryad',
    abstract: 'Excited to learn more? Here’s the abstract:',
    callToAction:
      'Thanks for taking a look. 🚀\n\nPlease help by writing a PREreview or share this request with others who may be interested.',
  },
]
