import { Data, Effect } from 'effect'
import type {
  Preprint,
  PreprintId,
  PreprintTitle,
  WithdrawnPreprint,
  WithdrawnPreprintTitle,
} from '../../Domain/Preprints/index.ts'

export class PreprintHasBeenWithdrawn extends Data.TaggedError('PreprintHasBeenWithdrawn')<{
  id: PreprintId
}> {}

export const ensurePreprintIsNotWithdrawn = (
  preprint: Preprint | WithdrawnPreprint,
): Effect.Effect<Preprint, PreprintHasBeenWithdrawn> =>
  preprint._tag === 'WithdrawnPreprint' ? new PreprintHasBeenWithdrawn({ id: preprint.id }) : Effect.succeed(preprint)

export const ensurePreprintTitleIsNotWithdrawn = (
  title: PreprintTitle | WithdrawnPreprintTitle,
): Effect.Effect<PreprintTitle, PreprintHasBeenWithdrawn> =>
  title._tag === 'WithdrawnPreprintTitle' ? new PreprintHasBeenWithdrawn({ id: title.id }) : Effect.succeed(title)
