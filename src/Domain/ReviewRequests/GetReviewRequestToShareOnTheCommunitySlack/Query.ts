import { Array, Match, Option, pipe, Result, Struct, type Types } from 'effect'
import { type Name, type OrcidId, Uuid } from '../../../types/index.ts'
import type * as Datasets from '../../Datasets/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import type * as Preprints from '../../Preprints/index.ts'
import * as Errors from '../Errors.ts'

export type ReviewRequestToShareOnTheCommunitySlackDetails =
  ReviewRequestForAPreprintToShareOnTheCommunitySlackDetails | ReviewRequestForADatasetToShareOnTheCommunitySlackDetails

export interface ReviewRequestForAPreprintToShareOnTheCommunitySlackDetails {
  readonly _tag: 'ReviewRequestForAPreprintToShare'
  readonly author:
    | { readonly _tag: 'Prereviewer'; readonly orcidId: OrcidId.OrcidId; readonly persona: 'public' | 'pseudonym' }
    | { readonly _tag: 'Requester'; readonly name: Option.Option<Name.Name> }
  readonly preprintId: Preprints.IndeterminatePreprintId
}

export interface ReviewRequestForADatasetToShareOnTheCommunitySlackDetails {
  readonly _tag: 'ReviewRequestForADatasetToShare'
  readonly author: { readonly _tag: 'Requester'; readonly name: Option.Option<Name.Name> }
  readonly datasetId: Datasets.DatasetId
}

export type Input = typeof Input.Type

const Input = Uuid.UuidSchema

export type Result = Result.Result<ReviewRequestToShareOnTheCommunitySlackDetails, Errors.UnknownReviewRequest>

const createFilter = (reviewRequestId: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasStarted',
      'PersonaForAReviewRequestWasChosen',
      'ReviewRequestWasPublished',
      'ReviewRequestForAPreprintWasReceived',
      'ReviewRequestForADatasetWasReceived',
      'ReviewRequestWasAccepted',
      'ReviewRequestByAPrereviewerWasImported',
      'ReviewRequestFromAPreprintServerWasImported',
    ],
    predicates: { reviewRequestId },
  })

const query = (events: ReadonlyArray<Events.Event>, reviewRequestId: Input): Result =>
  Result.gen(function* () {
    const filter = createFilter(reviewRequestId)

    const filteredEvents = Array.filter(events, Events.matches(filter))

    const persona = Array.findLast(filteredEvents, hasTag('PersonaForAReviewRequestWasChosen'))

    if (Option.isSome(persona)) {
      const started = Array.findLast(filteredEvents, hasTag('ReviewRequestForAPreprintWasStarted'))

      const published = Array.findLast(filteredEvents, hasTag('ReviewRequestWasPublished'))

      return yield* Option.match(Option.all([started, published]), {
        onNone: () => Result.fail(new Errors.UnknownReviewRequest({})),
        onSome: ([started]) =>
          Result.succeed({
            _tag: 'ReviewRequestForAPreprintToShare',
            author: { _tag: 'Prereviewer', orcidId: started.requesterId, persona: persona.value.persona },
            preprintId: started.preprintId,
          } satisfies ReviewRequestToShareOnTheCommunitySlackDetails),
      })
    }

    const received = Array.findLast(
      filteredEvents,
      hasTag('ReviewRequestForAPreprintWasReceived', 'ReviewRequestForADatasetWasReceived'),
    )

    const accepted = Array.findLast(filteredEvents, hasTag('ReviewRequestWasAccepted'))

    return yield* Option.match(Option.all([received, accepted]), {
      onNone: () =>
        Result.fromOption(
          pipe(
            Array.findLast(filteredEvents, hasTag('ReviewRequestFromAPreprintServerWasImported')),
            Option.andThen((imported): ReviewRequestToShareOnTheCommunitySlackDetails => ({
              _tag: 'ReviewRequestForAPreprintToShare',
              author: { _tag: 'Requester', name: Option.map(imported.requester, Struct.get('name')) },
              preprintId: imported.preprintId,
            })),
            Option.orElse(() =>
              pipe(
                Array.findLast(filteredEvents, hasTag('ReviewRequestByAPrereviewerWasImported')),
                Option.andThen((imported): ReviewRequestToShareOnTheCommunitySlackDetails => ({
                  _tag: 'ReviewRequestForAPreprintToShare',
                  author: {
                    _tag: 'Prereviewer',
                    orcidId: imported.requester.orcidId,
                    persona: imported.requester.persona,
                  },
                  preprintId: imported.preprintId,
                })),
              ),
            ),
          ),
          () => new Errors.UnknownReviewRequest({}),
        ),
      onSome: ([received]) =>
        Result.succeed(
          Match.valueTags(received, {
            ReviewRequestForAPreprintWasReceived: (received): ReviewRequestToShareOnTheCommunitySlackDetails => ({
              _tag: 'ReviewRequestForAPreprintToShare',
              author: { _tag: 'Requester', name: Option.map(received.requester, Struct.get('name')) },
              preprintId: received.preprintId,
            }),
            ReviewRequestForADatasetWasReceived: (received): ReviewRequestToShareOnTheCommunitySlackDetails => ({
              _tag: 'ReviewRequestForADatasetToShare',
              author: { _tag: 'Requester', name: Option.map(received.requester, Struct.get('name')) },
              datasetId: received.datasetId,
            }),
          }),
        ),
    })
  })

export const Query = Queries.OnDemandQuery({
  name: 'ReviewRequests.getReviewRequestToShareOnTheCommunitySlack.Query',
  inputSchema: Input,
  createFilter,
  query,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
