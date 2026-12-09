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
  readonly author:
    | { readonly _tag: 'Prereviewer'; readonly orcidId: OrcidId.OrcidId; readonly persona: 'public' | 'pseudonym' }
    | { readonly _tag: 'Requester'; readonly name: Option.Option<Name.Name> }
  readonly datasetId: Datasets.DatasetId
}

export type Input = typeof Input.Type

const Input = Uuid.UuidSchema

export type Result = Result.Result<
  ReviewRequestToShareOnTheCommunitySlackDetails,
  Errors.ReviewRequestSubjectHasNotBeenRecognized | Errors.UnknownReviewRequest
>

type Subject = Events.ReviewRequestSubjectWasRecognized['subject']

const createFilter = (reviewRequestId: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasStarted',
      'ReviewRequestForADatasetWasStarted',
      'PersonaForAReviewRequestWasChosen',
      'ReviewRequestWasPublished',
      'ReviewRequestForAPreprintWasReceived',
      'ReviewRequestWasReceived',
      'ReviewRequestSubjectWasRecognized',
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
      const started = Array.findLast(
        filteredEvents,
        hasTag('ReviewRequestForAPreprintWasStarted', 'ReviewRequestForADatasetWasStarted'),
      )

      const published = Array.findLast(filteredEvents, hasTag('ReviewRequestWasPublished'))

      return yield* Option.match(Option.all([started, published]), {
        onNone: () => Result.fail(new Errors.UnknownReviewRequest({})),
        onSome: ([started]) =>
          Result.succeed(
            Match.valueTags(started, {
              ReviewRequestForAPreprintWasStarted: (started): ReviewRequestToShareOnTheCommunitySlackDetails => ({
                _tag: 'ReviewRequestForAPreprintToShare',
                author: { _tag: 'Prereviewer', orcidId: started.requesterId, persona: persona.value.persona },
                preprintId: started.preprintId,
              }),
              ReviewRequestForADatasetWasStarted: (started): ReviewRequestToShareOnTheCommunitySlackDetails => ({
                _tag: 'ReviewRequestForADatasetToShare',
                author: { _tag: 'Prereviewer', orcidId: started.requesterId, persona: persona.value.persona },
                datasetId: started.datasetId,
              }),
            }),
          ),
      })
    }

    const received = Array.findLast(
      filteredEvents,
      hasTag('ReviewRequestForAPreprintWasReceived', 'ReviewRequestWasReceived'),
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
        Result.map(getSubject(received, filteredEvents), subject =>
          Match.value(subject).pipe(
            Match.discriminatorsExhaustive('type')({
              preprint: ({ id }): ReviewRequestToShareOnTheCommunitySlackDetails => ({
                _tag: 'ReviewRequestForAPreprintToShare',
                author: { _tag: 'Requester', name: Option.map(received.requester, Struct.get('name')) },
                preprintId: id,
              }),
              dataset: ({ id }): ReviewRequestToShareOnTheCommunitySlackDetails => ({
                _tag: 'ReviewRequestForADatasetToShare',
                author: { _tag: 'Requester', name: Option.map(received.requester, Struct.get('name')) },
                datasetId: id,
              }),
            }),
          ),
        ),
    })
  })

type PertinentEvent = Events.EventsForFilter<ReturnType<typeof createFilter>>

const getSubject = (
  received: Types.ExtractTag<PertinentEvent, 'ReviewRequestForAPreprintWasReceived' | 'ReviewRequestWasReceived'>,
  events: ReadonlyArray<PertinentEvent>,
): Result.Result<Subject, Errors.ReviewRequestSubjectHasNotBeenRecognized> =>
  Match.valueTags(received, {
    ReviewRequestForAPreprintWasReceived: (received): Result.Result<Subject> =>
      Result.succeed({ type: 'preprint', id: received.preprintId }),
    ReviewRequestWasReceived: () =>
      Result.fromOption(
        Option.map(Array.findLast(events, hasTag('ReviewRequestSubjectWasRecognized')), Struct.get('subject')),
        () => new Errors.ReviewRequestSubjectHasNotBeenRecognized({}),
      ),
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
