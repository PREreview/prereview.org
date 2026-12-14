import { Data, Effect, flow, Option, pipe, Result, Schema } from 'effect'
import { Url, type UrlParams } from 'effect/http'
import { Doi, Handle, NonEmptyString } from '../../../types/index.ts'

export type RequestAReviewForm = IncompleteForm | CompletedForm

export type IncompleteForm = EmptyForm | InvalidForm

export class Invalid extends Data.TaggedError('Invalid')<{
  value: string
}> {}

export class Missing extends Data.TaggedError('Missing') {}

export class EmptyForm extends Data.TaggedClass('EmptyForm') {}

export class InvalidForm extends Data.TaggedClass('InvalidForm')<{
  whichPreprint: Result.Result<never, Invalid | Missing>
}> {}

export class CompletedForm extends Data.TaggedClass('CompletedForm')<{
  whichPreprint: Doi.Doi | Handle.Handle | URL
}> {}

export const fromBody = Effect.fnUntraced(
  function* (body: UrlParams.UrlParams) {
    const { whichPreprint } = yield* Schema.decodeEffect(WhichPreprintSchema)(body)

    return Option.match(
      pipe(
        Doi.parse(whichPreprint),
        Option.orElse<Doi.Doi | Handle.Handle>(() => parseHandleWithNumericPrefix(whichPreprint)),
        Option.orElse<Doi.Doi | Handle.Handle | URL>(() => Result.getSuccess(Url.fromString(whichPreprint))),
      ),
      {
        onNone: () => new InvalidForm({ whichPreprint: Result.fail(new Invalid({ value: whichPreprint })) }),
        onSome: whichPreprint => new CompletedForm({ whichPreprint }),
      },
    )
  },
  Effect.catchTag('SchemaError', () => Effect.succeed(new InvalidForm({ whichPreprint: Result.fail(new Missing()) }))),
)

// Handles can have almost any prefix, but treating anything with a slash as one would confuse people who mistyped.
const parseHandleWithNumericPrefix = flow(
  Handle.parse,
  Option.filter(handle => /^\d+(?:\.\d+)*$/.test(Handle.getPrefix(handle))),
)

const WhichPreprintSchema = Schema.RecordFromUrlParams.pipe(
  Schema.decodeTo(
    Schema.Struct({
      whichPreprint: NonEmptyString.NonEmptyStringSchema,
    }),
  ),
)
