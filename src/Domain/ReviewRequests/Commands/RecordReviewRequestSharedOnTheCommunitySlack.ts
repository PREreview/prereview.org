import { Array, Boolean, Data, Equal, Match, Option, Result, Schema, type Types } from 'effect'
import { Slack } from '../../../ExternalApis/index.ts'
import { UuidSchema } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'
import * as Errors from '../Errors.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  channelId: Slack.ChannelId,
  messageTimestamp: Slack.Timestamp,
  reviewRequestId: UuidSchema,
})

export type Error = Errors.ReviewRequestWasAlreadySharedOnTheCommunitySlack

type State = NotShared | HasBeenShared

class NotShared extends Data.TaggedClass('NotShared') {}

class HasBeenShared extends Data.TaggedClass('HasBeenShared')<{
  readonly channelId: Slack.ChannelId
  readonly messageTimestamp: Slack.Timestamp
}> {}

const createFilter = ({ reviewRequestId }: Input) =>
  Events.EventFilter({
    types: ['ReviewRequestWasSharedOnTheCommunitySlack'],
    predicates: { reviewRequestId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  return Option.match(Array.findLast(filteredEvents, hasTag('ReviewRequestWasSharedOnTheCommunitySlack')), {
    onNone: () => new NotShared(),
    onSome: shared => new HasBeenShared({ channelId: shared.channelId, messageTimestamp: shared.messageTimestamp }),
  })
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.ReviewRequestEvent>, Error> =>
  Match.valueTags(state, {
    NotShared: () =>
      Result.succeed(
        Option.some(
          new Events.ReviewRequestWasSharedOnTheCommunitySlack({
            channelId: input.channelId,
            messageTimestamp: input.messageTimestamp,
            reviewRequestId: input.reviewRequestId,
          }),
        ),
      ),
    HasBeenShared: ({ channelId, messageTimestamp }) =>
      Boolean.match(
        Boolean.and(Equal.equals(input.channelId, channelId), Equal.equals(input.messageTimestamp, messageTimestamp)),
        {
          onTrue: () => Result.succeed(Option.none()),
          onFalse: () => Result.fail(new Errors.ReviewRequestWasAlreadySharedOnTheCommunitySlack()),
        },
      ),
  })

export const RecordReviewRequestSharedOnTheCommunitySlack = Commands.Command({
  name: 'ReviewRequestCommands.recordReviewRequestSharedOnTheCommunitySlack',
  inputSchema: Input,
  createFilter,
  foldState,
  decide,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
