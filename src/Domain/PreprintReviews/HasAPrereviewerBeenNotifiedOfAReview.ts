import { Array, Result, flow } from 'effect'
import type { OrcidId, Uuid } from '../../types/index.ts'
import * as Events from '../Events/index.ts'
import { Queries } from '../Events/index.ts'

export interface Input {
  readonly orcidId: OrcidId.OrcidId
  readonly prereviewId: Uuid.Uuid | number
}

export type Result = boolean

const createFilter = ({ orcidId, prereviewId }: Input) =>
  Events.EventFilter({
    types: ['EmailToNotifyPrereviewerOfAPrereviewWasSent'],
    predicates: { orcidId, prereviewId },
  })

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result => {
  const filter = createFilter(input)

  return Array.some(events, Events.matches(filter))
}

export const HasAPrereviewerBeenNotifiedOfAReview = Queries.OnDemandQuery({
  name: 'PreprintReviews.hasAPrereviewerBeenNotifiedOfAReview',
  createFilter,
  query: flow(query, Result.succeed),
})
