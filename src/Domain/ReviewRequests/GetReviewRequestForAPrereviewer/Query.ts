import { Array, Match, Option, Result, Schema, type Types } from 'effect'
import { OrcidId, Uuid } from '../../../types/index.ts'
import type * as Datasets from '../../Datasets/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import type * as Preprints from '../../Preprints/index.ts'
import * as Errors from '../Errors.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({ reviewRequestId: Uuid.UuidSchema, requesterId: OrcidId.OrcidIdSchema })

export interface ReviewRequestForAPrereviewer {
  readonly subject: Preprints.IndeterminatePreprintId | Datasets.DatasetId
  readonly persona: Option.Option<'public' | 'pseudonym'>
  readonly published: boolean
}

export type Result = Result.Result<ReviewRequestForAPrereviewer, Errors.UnknownReviewRequest>

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasStarted',
      'ReviewRequestForADatasetWasStarted',
      'PersonaForAReviewRequestWasChosen',
      'ReviewRequestWasPublished',
      'ReviewRequestWasWithdrawn',
    ],
    predicates: { reviewRequestId: input.reviewRequestId },
  })

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result =>
  Result.gen(function* () {
    const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

    const started = yield* Result.fromOption(
      Array.findLast(
        filteredEvents,
        hasTag('ReviewRequestForAPreprintWasStarted', 'ReviewRequestForADatasetWasStarted'),
      ),
      () => new Errors.UnknownReviewRequest({}),
    )

    if (
      !OrcidId.OrcidIdEquivalence(started.requesterId, input.requesterId) ||
      Array.some(filteredEvents, hasTag('ReviewRequestWasWithdrawn'))
    ) {
      return yield* Result.fail(new Errors.UnknownReviewRequest({}))
    }

    return {
      subject: Match.valueTags(started, {
        ReviewRequestForAPreprintWasStarted: started => started.preprintId,
        ReviewRequestForADatasetWasStarted: started => started.datasetId,
      }),
      persona: Option.map(
        Array.findLast(filteredEvents, hasTag('PersonaForAReviewRequestWasChosen')),
        chosen => chosen.persona,
      ),
      published: Array.some(filteredEvents, hasTag('ReviewRequestWasPublished')),
    }
  })

export const Query = Queries.OnDemandQuery({
  name: 'ReviewRequests.getReviewRequestForAPrereviewer.Query',
  inputSchema: Input,
  createFilter,
  query,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
