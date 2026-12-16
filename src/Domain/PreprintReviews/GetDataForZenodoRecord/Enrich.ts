import { Array, Data, Effect, Equivalence, Match, Option, Schema } from 'effect'
import { plainText } from '../../../html.ts'
import { DefaultLocale } from '../../../locales/index.ts'
import { DomainIdFromOpenAlexUrlSchema, getDomainName } from '../../../types/domain.ts'
import { FieldIdFromOpenAlexUrlSchema, getFieldName } from '../../../types/field.ts'
import { Name } from '../../../types/index.ts'
import { getSubfieldName, SubfieldIdFromOpenAlexUrlSchema } from '../../../types/subfield.ts'
import {
  getTopicDomain,
  getTopicField,
  getTopicName,
  getTopicSubfield,
  type TopicId,
  TopicIdFromOpenAlexUrlSchema,
} from '../../../types/Topic.ts'
import { Clubs } from '../../Clubs/index.ts'
import * as Preprints from '../../Preprints/index.ts'
import * as Prereviewers from '../../Prereviewers/index.ts'
import { ReviewRequests } from '../../ReviewRequests/index.ts'
import type { DataForZenodoRecordDetails } from './Query.ts'
import type { DataForZenodoRecord } from './Types.ts'

export class PreprintTitleIsUnavailable extends Data.TaggedError('PreprintTitleIsUnavailable') {}

export const Enrich = Effect.fn('PreprintReviews.getDataForZenodoRecord.Enrich')(function* (
  data: DataForZenodoRecordDetails,
) {
  const { persona, club, preprint, requested } = yield* Effect.all(
    {
      persona: Prereviewers.getPersona(data.author),
      club: Effect.transposeOption(Option.map(data.clubId, Clubs.getClubName)),
      preprint: Effect.flatMap(Preprints.getPreprintTitle(data.preprintId), toPreprint),
      requested: ReviewRequests.doesAPreprintHaveAReviewRequest(data.preprintId),
    },
    { concurrency: 'unbounded' },
  )

  return {
    persona,
    anonymousAuthors: data.anonymousAuthors,
    club,
    language: data.language,
    content: data.content,
    competingInterests: data.competingInterests,
    useOfAi: data.useOfAi,
    license: data.license,
    requested,
    preprint,
    subjects: toSubjects(data.topics),
  } satisfies DataForZenodoRecord
})

const toPreprint = Match.typeTags<Preprints.PreprintTitle | Preprints.WithdrawnPreprintTitle>()({
  PreprintTitle: ({ id, title }) => Effect.succeed({ id, title }),
  WithdrawnPreprintTitle: ({ id, title }) =>
    title === undefined ? new PreprintTitleIsUnavailable() : Effect.succeed({ id, title: title.text }),
})

type Subject = DataForZenodoRecord['subjects'][number]

const toSubjects = (topics: ReadonlyArray<TopicId>): ReadonlyArray<Subject> =>
  Array.dedupeWith(
    Array.flatMap(topics, topic => {
      const subfield = getTopicSubfield(topic)
      const field = getTopicField(topic)
      const domain = getTopicDomain(topic)

      return [
        { id: Schema.encodeSync(TopicIdFromOpenAlexUrlSchema)(topic), name: Name.Name(getTopicName(topic)) },
        {
          id: new URL(Schema.encodeSync(SubfieldIdFromOpenAlexUrlSchema)(subfield)),
          name: Name.Name(plainText`${getSubfieldName(subfield, DefaultLocale)}`.toString()),
        },
        {
          id: new URL(Schema.encodeSync(FieldIdFromOpenAlexUrlSchema)(field)),
          name: Name.Name(plainText`${getFieldName(field, DefaultLocale)}`.toString()),
        },
        {
          id: new URL(Schema.encodeSync(DomainIdFromOpenAlexUrlSchema)(domain)),
          name: Name.Name(getDomainName(domain)),
        },
      ]
    }),
    Equivalence.mapInput(Equivalence.String, (subject: Subject) => subject.id.href),
  )
