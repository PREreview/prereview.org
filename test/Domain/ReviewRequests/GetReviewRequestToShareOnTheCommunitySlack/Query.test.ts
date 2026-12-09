import { Array, Match, Option, Predicate, Result, Struct, Tuple } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/GetReviewRequestToShareOnTheCommunitySlack/Query.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import { Slack } from '../../../../src/ExternalApis/index.ts'
import { Doi, Name, OrcidId, Uuid } from '../../../../src/types/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

const reviewRequestId = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const otherReviewRequestId = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')
const preprintId = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const reviewRequestForAPreprintWasStarted1 = new Events.ReviewRequestForAPreprintWasStarted({
  startedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  preprintId,
  requesterId: OrcidId.OrcidId('0000-0002-1825-0097'),
  reviewRequestId,
})
const reviewRequestForAPreprintWasStarted2 = new Events.ReviewRequestForAPreprintWasStarted({
  startedAt: Temporal.Now.instant().subtract({ minutes: 20 }),
  preprintId,
  requesterId: OrcidId.OrcidId('0000-0002-6109-0367'),
  reviewRequestId,
})
const otherReviewRequestForAPreprintWasStarted = new Events.ReviewRequestForAPreprintWasStarted({
  startedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  preprintId,
  requesterId: OrcidId.OrcidId('0000-0002-1825-0097'),
  reviewRequestId: otherReviewRequestId,
})
const personaForAReviewRequestWasChosen1 = new Events.PersonaForAReviewRequestWasChosen({
  persona: 'public',
  reviewRequestId,
})
const personaForAReviewRequestWasChosen2 = new Events.PersonaForAReviewRequestWasChosen({
  persona: 'pseudonym',
  reviewRequestId,
})
const reviewRequestWasPublished1 = new Events.ReviewRequestWasPublished({
  publishedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId,
})
const reviewRequestWasPublished2 = new Events.ReviewRequestWasPublished({
  publishedAt: Temporal.Now.instant().subtract({ minutes: 10 }),
  reviewRequestId,
})
const otherReviewRequestWasPublished = new Events.ReviewRequestWasPublished({
  publishedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId: otherReviewRequestId,
})
const reviewRequestForAPreprintWasReceived1 = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId,
})
const reviewRequestForAPreprintWasReceived2 = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: Temporal.Now.instant().subtract({ minutes: 20 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Jean-Baptiste Botul') }),
  reviewRequestId,
})
const otherReviewRequestForAPreprintWasReceived = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId: otherReviewRequestId,
})
const reviewRequestForAPreprintWasAccepted1 = new Events.ReviewRequestWasAccepted({
  acceptedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId,
})
const reviewRequestForAPreprintWasAccepted2 = new Events.ReviewRequestWasAccepted({
  acceptedAt: Temporal.Now.instant().subtract({ minutes: 10 }),
  reviewRequestId,
})
const otherReviewRequestForAPreprintWasAccepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId: otherReviewRequestId,
})
const reviewRequestFromAPreprintServerWasImported1 = new Events.ReviewRequestFromAPreprintServerWasImported({
  publishedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId,
})
const reviewRequestFromAPreprintServerWasImported2 = new Events.ReviewRequestFromAPreprintServerWasImported({
  publishedAt: Temporal.Now.instant().subtract({ minutes: 20 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Jean-Baptiste Botul') }),
  reviewRequestId,
})
const otherReviewRequestFromAPreprintServerWasImported = new Events.ReviewRequestFromAPreprintServerWasImported({
  publishedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId: otherReviewRequestId,
})
const reviewRequestByAPrereviewerWasImported1 = new Events.ReviewRequestByAPrereviewerWasImported({
  publishedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  preprintId,
  requester: { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'public' },
  reviewRequestId,
})
const reviewRequestByAPrereviewerWasImported2 = new Events.ReviewRequestByAPrereviewerWasImported({
  publishedAt: Temporal.Now.instant().subtract({ minutes: 20 }),
  preprintId,
  requester: { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'public' },
  reviewRequestId,
})
const otherReviewRequestByAPrereviewerWasImported = new Events.ReviewRequestByAPrereviewerWasImported({
  publishedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  preprintId,
  requester: { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'public' },
  reviewRequestId: otherReviewRequestId,
})
const reviewRequestWasSharedOnTheCommunitySlack = new Events.ReviewRequestWasSharedOnTheCommunitySlack({
  channelId: Slack.ChannelId.make('C123ABC456'),
  messageTimestamp: Slack.Timestamp.make('1401383885.000061'),
  reviewRequestId,
})

describe('Query', () => {
  it.prop(
    'not started nor received',
    [
      fc.array(
        fc
          .reviewRequestEvent()
          .filter(
            Predicate.not(
              Predicate.some([
                Predicate.isTagged('ReviewRequestForAPreprintWasStarted'),
                Predicate.isTagged('ReviewRequestForAPreprintWasReceived'),
              ]),
            ),
          ),
      ),
      fc.uuid(),
    ],
    ([events, reviewRequestId]) => {
      const actual = _.Query.query(events, reviewRequestId)

      expect(actual).toStrictEqual(Result.fail(new ReviewRequests.UnknownReviewRequest({})))
    },
    {
      fastCheck: {
        examples: [
          [[], reviewRequestId], // no events
          [[reviewRequestWasPublished1], reviewRequestId], // with published events
          [[reviewRequestForAPreprintWasAccepted1, reviewRequestWasSharedOnTheCommunitySlack], reviewRequestId], // with accepted events
          [[otherReviewRequestForAPreprintWasStarted, otherReviewRequestForAPreprintWasReceived], reviewRequestId], // with events for other dataset review
        ],
      },
    },
  )

  it.prop(
    'not published nor accepted',
    [
      fc.array(
        fc
          .reviewRequestEvent()
          .filter(
            Predicate.not(
              Predicate.or(
                Predicate.isTagged('ReviewRequestWasPublished'),
                Predicate.isTagged('ReviewRequestWasAccepted'),
              ),
            ),
          ),
      ),
      fc.uuid(),
    ],
    ([events, reviewRequestId]) => {
      const actual = _.Query.query(events, reviewRequestId)

      expect(actual).toStrictEqual(Result.fail(new ReviewRequests.UnknownReviewRequest({})))
    },
    {
      fastCheck: {
        examples: [
          [[reviewRequestForAPreprintWasStarted1], reviewRequestId], // was started
          [[reviewRequestForAPreprintWasReceived1, reviewRequestWasSharedOnTheCommunitySlack], reviewRequestId], // was received
          [
            [
              otherReviewRequestForAPreprintWasStarted,
              otherReviewRequestWasPublished,
              otherReviewRequestForAPreprintWasReceived,
              otherReviewRequestForAPreprintWasAccepted,
              otherReviewRequestFromAPreprintServerWasImported,
            ],
            reviewRequestId,
          ], // with events for other dataset review
        ],
      },
    },
  )

  it.prop(
    'has been published',
    [
      fc
        .tuple(
          fc.reviewRequestForAPreprintWasStarted({ reviewRequestId: fc.constant(reviewRequestId) }),
          fc.personaForAReviewRequestWasChosen({ reviewRequestId: fc.constant(reviewRequestId) }),
          fc.reviewRequestWasPublished({ reviewRequestId: fc.constant(reviewRequestId) }),
        )
        .map(([started, persona, published]) =>
          Tuple.make(
            Array.make(started, persona, published as Events.ReviewRequestEvent),
            reviewRequestId,
            Tuple.make(started, persona, published),
          ),
        ),
    ],
    ([[events, reviewRequestId, expected]]) => {
      const actual = _.Query.query(events, reviewRequestId)

      expect(actual).toStrictEqual(
        Result.succeed({
          _tag: 'ReviewRequestForAPreprintToShare',
          author: { _tag: 'Prereviewer', orcidId: expected[0].requesterId, persona: expected[1].persona },
          preprintId: expected[0].preprintId,
        }),
      )
    },
    {
      fastCheck: {
        examples: [
          [
            [
              [reviewRequestForAPreprintWasStarted1, personaForAReviewRequestWasChosen1, reviewRequestWasPublished1],
              reviewRequestId,
              [reviewRequestForAPreprintWasStarted1, personaForAReviewRequestWasChosen1, reviewRequestWasPublished1],
            ],
          ], // published
          [
            [
              [
                reviewRequestForAPreprintWasStarted1,
                personaForAReviewRequestWasChosen1,
                personaForAReviewRequestWasChosen2,
                reviewRequestWasPublished1,
                reviewRequestFromAPreprintServerWasImported1,
                reviewRequestWasSharedOnTheCommunitySlack,
              ],
              reviewRequestId,
              [reviewRequestForAPreprintWasStarted1, personaForAReviewRequestWasChosen2, reviewRequestWasPublished1],
            ],
          ], // withOtherEvents
          [
            [
              [
                reviewRequestWasPublished1,
                personaForAReviewRequestWasChosen1,
                reviewRequestForAPreprintWasStarted1,
                reviewRequestWasPublished2,
                personaForAReviewRequestWasChosen2,
                reviewRequestForAPreprintWasStarted2,
              ],
              reviewRequestId,
              [reviewRequestForAPreprintWasStarted2, personaForAReviewRequestWasChosen2, reviewRequestWasPublished2],
            ],
          ], // multiple times
          [
            [
              [
                reviewRequestForAPreprintWasStarted1,
                personaForAReviewRequestWasChosen1,
                reviewRequestWasPublished1,
                otherReviewRequestWasPublished,
              ],
              reviewRequestId,
              [reviewRequestForAPreprintWasStarted1, personaForAReviewRequestWasChosen1, reviewRequestWasPublished1],
            ],
          ], // other requests
        ],
      },
    },
  )

  it.prop(
    'has been published (dataset)',
    [
      fc
        .tuple(
          fc.reviewRequestForADatasetWasStarted({ reviewRequestId: fc.constant(reviewRequestId) }),
          fc.personaForAReviewRequestWasChosen({ reviewRequestId: fc.constant(reviewRequestId) }),
          fc.reviewRequestWasPublished({ reviewRequestId: fc.constant(reviewRequestId) }),
        )
        .map(([started, persona, published]) =>
          Tuple.make(
            Array.make<Array.NonEmptyArray<Events.ReviewRequestEvent>>(started, persona, published),
            started,
            persona,
          ),
        ),
    ],
    ([[events, started, persona]]) => {
      const actual = _.Query.query(events, reviewRequestId)

      expect(actual).toStrictEqual(
        Result.succeed({
          _tag: 'ReviewRequestForADatasetToShare',
          author: { _tag: 'Prereviewer', orcidId: started.requesterId, persona: persona.persona },
          datasetId: started.datasetId,
        }),
      )
    },
  )

  it.prop(
    'has been accepted',
    [
      fc
        .tuple(
          fc.reviewRequestForAPreprintWasReceived({ reviewRequestId: fc.constant(reviewRequestId) }),
          fc.reviewRequestWasAccepted({ reviewRequestId: fc.constant(reviewRequestId) }),
        )
        .map(([received, accepted]) =>
          Tuple.make(
            Array.make(received, accepted as Events.ReviewRequestEvent),
            reviewRequestId,
            Tuple.make(received, accepted),
          ),
        ),
    ],
    ([[events, reviewRequestId, expected]]) => {
      const actual = _.Query.query(events, reviewRequestId)

      expect(actual).toStrictEqual(
        Result.succeed({
          _tag: 'ReviewRequestForAPreprintToShare',
          author: { _tag: 'Requester', name: Option.map(expected[0].requester, Struct.get('name')) },
          preprintId: expected[0].preprintId,
        }),
      )
    },
    {
      fastCheck: {
        examples: [
          [
            [
              [reviewRequestForAPreprintWasReceived1, reviewRequestForAPreprintWasAccepted1],
              reviewRequestId,
              [reviewRequestForAPreprintWasReceived1, reviewRequestForAPreprintWasAccepted1],
            ],
          ], // accepted
          [
            [
              [
                reviewRequestForAPreprintWasReceived1,
                reviewRequestForAPreprintWasAccepted1,
                reviewRequestFromAPreprintServerWasImported1,
                reviewRequestWasSharedOnTheCommunitySlack,
              ],
              reviewRequestId,
              [reviewRequestForAPreprintWasReceived1, reviewRequestForAPreprintWasAccepted1],
            ],
          ], // withOtherEvents
          [
            [
              [
                reviewRequestForAPreprintWasAccepted1,
                reviewRequestForAPreprintWasReceived1,
                reviewRequestForAPreprintWasAccepted2,
                reviewRequestForAPreprintWasReceived2,
              ],
              reviewRequestId,
              [reviewRequestForAPreprintWasReceived2, reviewRequestForAPreprintWasAccepted2],
            ],
          ], // multiple times
          [
            [
              [
                reviewRequestForAPreprintWasReceived1,
                reviewRequestForAPreprintWasAccepted1,
                otherReviewRequestForAPreprintWasAccepted,
              ],
              reviewRequestId,
              [reviewRequestForAPreprintWasReceived1, reviewRequestForAPreprintWasAccepted1],
            ],
          ], // other requests
        ],
      },
    },
  )

  it.prop(
    'has been accepted (recognized subject)',
    [
      fc
        .tuple(
          fc.reviewRequestWasReceived({ reviewRequestId: fc.constant(reviewRequestId) }),
          fc.reviewRequestSubjectWasRecognized({ reviewRequestId: fc.constant(reviewRequestId) }),
          fc.reviewRequestWasAccepted({ reviewRequestId: fc.constant(reviewRequestId) }),
        )
        .map(([received, recognized, accepted]) =>
          Tuple.make(
            Array.make<Array.NonEmptyArray<Events.ReviewRequestEvent>>(received, recognized, accepted),
            reviewRequestId,
            Match.value(recognized.subject).pipe(
              Match.discriminatorsExhaustive('type')({
                preprint: ({ id }): _.ReviewRequestToShareOnTheCommunitySlackDetails => ({
                  _tag: 'ReviewRequestForAPreprintToShare',
                  author: { _tag: 'Requester', name: Option.map(received.requester, Struct.get('name')) },
                  preprintId: id,
                }),
                dataset: ({ id }): _.ReviewRequestToShareOnTheCommunitySlackDetails => ({
                  _tag: 'ReviewRequestForADatasetToShare',
                  author: { _tag: 'Requester', name: Option.map(received.requester, Struct.get('name')) },
                  datasetId: id,
                }),
              }),
            ),
          ),
        ),
    ],
    ([[events, reviewRequestId, expected]]) => {
      const actual = _.Query.query(events, reviewRequestId)

      expect(actual).toStrictEqual(Result.succeed(expected))
    },
  )

  it.prop(
    'has been accepted without the subject being recognized',
    [
      fc
        .tuple(
          fc.reviewRequestWasReceived({ reviewRequestId: fc.constant(reviewRequestId) }),
          fc.reviewRequestWasAccepted({ reviewRequestId: fc.constant(reviewRequestId) }),
        )
        .map(([received, accepted]) =>
          Tuple.make(Array.make<Array.NonEmptyArray<Events.ReviewRequestEvent>>(received, accepted), reviewRequestId),
        ),
    ],
    ([[events, reviewRequestId]]) => {
      const actual = _.Query.query(events, reviewRequestId)

      expect(actual).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestSubjectHasNotBeenRecognized({})))
    },
  )

  describe('has been imported', () => {
    it.prop(
      'by a PREreviewer',
      [
        fc
          .reviewRequestByAPrereviewerWasImported()
          .map(imported => Tuple.make(Array.make(imported), imported.reviewRequestId, imported)),
      ],
      ([[events, reviewRequestId, expected]]) => {
        const actual = _.Query.query(events, reviewRequestId)

        expect(actual).toStrictEqual(
          Result.succeed({
            _tag: 'ReviewRequestForAPreprintToShare',
            author: { _tag: 'Prereviewer', orcidId: expected.requester.orcidId, persona: expected.requester.persona },
            preprintId: expected.preprintId,
          }),
        )
      },
      {
        fastCheck: {
          examples: [
            [[[reviewRequestByAPrereviewerWasImported1], reviewRequestId, reviewRequestByAPrereviewerWasImported1]], // imported
            [
              [
                [reviewRequestByAPrereviewerWasImported1, reviewRequestByAPrereviewerWasImported2],
                reviewRequestId,
                reviewRequestByAPrereviewerWasImported2,
              ],
            ], // multiple times
            [
              [
                [reviewRequestByAPrereviewerWasImported1, otherReviewRequestByAPrereviewerWasImported],
                reviewRequestId,
                reviewRequestByAPrereviewerWasImported1,
              ],
            ], // other requests
          ],
        },
      },
    )

    it.prop(
      'from a preprint server',
      [
        fc
          .reviewRequestFromAPreprintServerWasImported()
          .map(imported => Tuple.make(Array.make(imported), imported.reviewRequestId, imported)),
      ],
      ([[events, reviewRequestId, expected]]) => {
        const actual = _.Query.query(events, reviewRequestId)

        expect(actual).toStrictEqual(
          Result.succeed({
            _tag: 'ReviewRequestForAPreprintToShare',
            author: { _tag: 'Requester', name: Option.map(expected.requester, Struct.get('name')) },
            preprintId: expected.preprintId,
          }),
        )
      },
      {
        fastCheck: {
          examples: [
            [
              [
                [reviewRequestFromAPreprintServerWasImported1],
                reviewRequestId,
                reviewRequestFromAPreprintServerWasImported1,
              ],
            ], // imported
            [
              [
                [reviewRequestFromAPreprintServerWasImported1, reviewRequestFromAPreprintServerWasImported2],
                reviewRequestId,
                reviewRequestFromAPreprintServerWasImported2,
              ],
            ], // multiple times
            [
              [
                [reviewRequestFromAPreprintServerWasImported1, otherReviewRequestFromAPreprintServerWasImported],
                reviewRequestId,
                reviewRequestFromAPreprintServerWasImported1,
              ],
            ], // other requests
          ],
        },
      },
    )
  })
})
