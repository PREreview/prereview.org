import { Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/ImportUnpublishedPreprintReview/Command.ts'
import { BiorxivOrMedrxivPreprintId } from '../../../../src/Domain/Preprints/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi, EmailAddress, Name, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'

const input = {
  preprintReviewId: Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5'),
  authorId: OrcidId.OrcidId('0000-0002-1825-0097'),
  persona: 'public',
  otherAuthors: [
    {
      invitationId: Uuid.Uuid('92361b42-ed3c-4b26-9315-dfd8bd4bdc36'),
      contactDetails: Option.some({
        name: Name.Name('Josiah Carberry'),
        emailAddress: EmailAddress.EmailAddress('jcarberry@example.com'),
      }),
    },
  ],
  preprintId: new BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/abcde') }),
  license: 'CC-BY-4.0',
  useOfAi: { _tag: 'No' },
  competingInterests: { _tag: 'No' },
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
} satisfies _.Input

const imported = new Events.UnpublishedPreprintReviewImported(input)

const otherReviewImported = new Events.UnpublishedPreprintReviewImported({
  ...input,
  preprintReviewId: Uuid.Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59'),
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['no events', []],
  ['another review imported', [otherReviewImported]],
])('has not been imported (%s)', (_case, events) => {
  it('imports the review', () => {
    const { foldState, decide } = _.Command

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.succeedSome(imported))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['imported', [imported]],
  ['imported with another review', [otherReviewImported, imported]],
])('has already been imported (%s)', (_case, events) => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.Command

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.fail(new _.PreprintReviewHasAlreadyBeenImported()))
  })
})
