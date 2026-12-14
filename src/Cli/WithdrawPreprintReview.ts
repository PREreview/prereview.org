import { Array, Console, Effect, Match, Option, pipe, Schema } from 'effect'
import { Command, Prompt } from 'effect/cli'
import { PreprintReviews, type Prereview } from '../Domain/PreprintReviews/index.ts'
import { plainText } from '../html.ts'
import * as Doi from '../types/Doi.ts'
import { Temporal } from '../types/index.ts'

const describePreprint = Match.typeTags<Prereview['preprint'], string>()({
  AvailablePreprint: preprint => plainText(preprint.title).toString(),
  NoLongerAvailablePreprint: preprint => `${preprint.id.value} (no longer available)`,
  WithdrawnPreprint: preprint =>
    `${preprint.title === undefined ? preprint.id.value : plainText(preprint.title.text).toString()} (withdrawn)`,
})

const describePrereview = (prereview: Prereview): string => {
  const authors = Array.map(prereview.authors.named, author => author.name)
  const anonymous = prereview.authors.anonymous > 0 ? [`${prereview.authors.anonymous} anonymous`] : []

  return [
    `Preprint:  ${describePreprint(prereview.preprint)}`,
    `Authors:   ${[...authors, ...anonymous].join(', ')}`,
    `Published: ${prereview.published.toString()}`,
    `DOI:       ${prereview.doi}`,
  ].join('\n')
}

const PreprintReviewIdOrDoiSchema = Schema.Trim.pipe(
  Schema.decodeTo(
    Schema.Union([
      Schema.FiniteFromString.check(Schema.isInt(), Schema.isGreaterThan(0)),
      Doi.DoiSchema,
      Doi.DoiFromUrlSchema,
    ]),
  ),
)

const program = Effect.fnUntraced(function* () {
  const preprintReviews = yield* PreprintReviews

  const preprintReviewIds: Array<number> = []

  const findPreprintReviewId = (input: string) => {
    const idOrDoi = Schema.decodeOption(PreprintReviewIdOrDoiSchema)(input)

    if (Option.isNone(idOrDoi)) {
      return Effect.as(Console.log('Not an ID or DOI'), Option.none())
    }

    if (typeof idOrDoi.value === 'number') {
      return Effect.succeedSome(idOrDoi.value)
    }

    return pipe(
      preprintReviews.getPreprintReviewIdForADoi(idOrDoi.value),
      Effect.map(Option.some),
      Effect.catchTags({
        PrereviewIsNotFound: () => Effect.as(Console.log('Not found'), Option.none()),
        UnableToQuery: () => Effect.as(Console.log('Unable to look it up'), Option.none()),
      }),
    )
  }

  yield* Effect.gen(function* () {
    const input = yield* Prompt.String({ message: 'Which PREreview (ID or DOI)?' })

    const preprintReviewId = yield* findPreprintReviewId(input)

    if (Option.isNone(preprintReviewId)) {
      return
    }

    if (Array.contains(preprintReviewIds, preprintReviewId.value)) {
      return yield* Console.log('Already selected')
    }

    yield* pipe(
      preprintReviews.getPreprintReview(preprintReviewId.value),
      Effect.tap(prereview => Console.log(`\n${describePrereview(prereview)}\n`)),
      Effect.tap(() => Effect.sync(() => preprintReviewIds.push(preprintReviewId.value))),
      Effect.catchTags({
        PrereviewIsNotFound: () => Console.log('Not found'),
        PrereviewWasRemoved: () => Console.log('Already removed'),
      }),
    )
  }).pipe(Effect.repeat({ while: () => Prompt.Confirm({ message: 'Add another PREreview?' }) }))

  if (!Array.isArrayNonEmpty(preprintReviewIds)) {
    return
  }

  const reason = yield* Prompt.Select({
    message: 'Why?',
    choices: [{ title: 'Requested by the author', value: 'requested-by-author' }],
  })

  const confirmed = yield* Prompt.Confirm({
    message: `Withdraw ${preprintReviewIds.length === 1 ? 'this PREreview' : `these ${preprintReviewIds.length} PREreviews`}?`,
  })

  if (!confirmed) {
    return
  }

  const withdrawnAt = yield* Temporal.currentInstant

  yield* Effect.forEach(
    preprintReviewIds,
    preprintReviewId => preprintReviews.withdrawPreprintReview({ preprintReviewId, withdrawnAt, reason }),
    { discard: true },
  )
})

export const WithdrawPreprintReview = Command.make('withdraw-preprint-review', {}, program)
