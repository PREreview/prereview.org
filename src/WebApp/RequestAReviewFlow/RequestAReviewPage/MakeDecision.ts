import { Array, Effect, Match, Option, Result, flow, identity, pipe } from 'effect'
import type { UrlParams } from 'effect/http'
import * as Datasets from '../../../Domain/Datasets/index.ts'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import * as Decision from './Decision.ts'
import * as RequestAReviewForm from './RequestAReviewForm.ts'

export const makeDecision = ({
  body,
  method,
}: {
  body: UrlParams.UrlParams
  method: string
}): Effect.Effect<Decision.Decision, never, Preprints.Preprints> =>
  pipe(
    Effect.Do,
    Effect.filterOrFail(
      () => method === 'POST',
      () => Decision.ShowEmptyForm,
    ),
    Effect.andThen(RequestAReviewForm.fromBody(body)),
    Effect.andThen(form =>
      form._tag === 'CompletedForm' ? Effect.succeed(form) : Effect.fail(Decision.ShowFormWithErrors(form)),
    ),
    Effect.andThen(({ whichPreprint }) =>
      pipe(
        extractPreprintId(whichPreprint),
        Effect.andThen(resolvePreprintId),
        Effect.map(Decision.BeginFlow),
        Effect.catchTag(['ShowNotAPreprint', 'ShowUnsupportedDoi', 'ShowUnsupportedUrl'], decision =>
          Option.match(findDatasetId(whichPreprint), {
            onNone: () => Effect.fail(decision),
            onSome: dataset => Effect.succeed(Decision.BeginFlowForADataset(dataset)),
          }),
        ),
      ),
    ),
    Effect.match({ onFailure: identity, onSuccess: identity }),
  )

const resolvePreprintId = (
  preprintIds: Array.NonEmptyReadonlyArray<Preprints.IndeterminatePreprintId>,
): Effect.Effect<
  Preprints.PreprintId,
  Decision.ShowNotAPreprint | Decision.ShowUnknownPreprint | Decision.ShowError,
  Preprints.Preprints
> =>
  pipe(
    Preprints.resolvePreprintId(...preprintIds),
    Effect.catchTags({
      NotAPreprint: () => Effect.fail(Decision.ShowNotAPreprint),
      PreprintIsNotFound: () => Effect.fail(Decision.ShowUnknownPreprint(Array.headNonEmpty(preprintIds))),
      PreprintIsUnavailable: () => Effect.fail(Decision.ShowError),
    }),
  )

const extractPreprintId: (
  whichPreprint: RequestAReviewForm.CompletedForm['whichPreprint'],
) => Effect.Effect<
  Array.NonEmptyReadonlyArray<Preprints.IndeterminatePreprintId>,
  Decision.ShowUnsupportedDoi | Decision.ShowUnsupportedUrl
> = flow(
  Match.value,
  Match.when(
    Match.string,
    flow(
      Preprints.parsePreprintDoi,
      Option.andThen(Array.of),
      Result.fromOption(() => Decision.ShowUnsupportedDoi),
    ),
  ),
  Match.when(
    Match.instanceOfUnsafe(URL),
    flow(
      Preprints.fromUrl,
      Array.match({ onEmpty: () => Result.fail(Decision.ShowUnsupportedUrl), onNonEmpty: Result.succeed }),
    ),
  ),
  Match.exhaustive,
  Effect.fromResult,
)

const findDatasetId: (
  whichPreprint: RequestAReviewForm.CompletedForm['whichPreprint'],
) => Option.Option<Datasets.DatasetId> = flow(
  Match.value,
  Match.when(Match.string, Datasets.parseDatasetDoi),
  Match.when(Match.instanceOfUnsafe(URL), Datasets.fromUrl),
  Match.exhaustive,
)
