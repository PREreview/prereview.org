import { Array, Match, Option, Result, Schema, type Types } from 'effect'
import { OrcidId, Uuid } from '../../../types/index.ts'
import type * as Datasets from '../../Datasets/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import type * as Preprints from '../../Preprints/index.ts'
import * as Errors from '../Errors.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({ reviewRequestId: Uuid.UuidSchema, requesterId: OrcidId.OrcidIdSchema })

export interface PersonaChoice {
  readonly subject: Preprints.IndeterminatePreprintId | Datasets.DatasetId
  readonly persona: Option.Option<'public' | 'pseudonym'>
}

export type Result = Result.Result<PersonaChoice, Errors.UnknownReviewRequest | Errors.ReviewRequestHasBeenPublished>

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

    const subject = Match.valueTags(started, {
      ReviewRequestForAPreprintWasStarted: ({ preprintId }) => preprintId,
      ReviewRequestForADatasetWasStarted: ({ datasetId }) => datasetId,
    })

    if (Array.some(filteredEvents, hasTag('ReviewRequestWasPublished'))) {
      return yield* Result.fail(new Errors.ReviewRequestHasBeenPublished({ subject }))
    }

    return {
      subject,
      persona: Option.map(
        Array.findLast(filteredEvents, hasTag('PersonaForAReviewRequestWasChosen')),
        chosen => chosen.persona,
      ),
    }
  })

export const Query = Queries.OnDemandQuery({
  name: 'ReviewRequests.getPersonaChoice.Query',
  inputSchema: Input,
  createFilter,
  query,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
