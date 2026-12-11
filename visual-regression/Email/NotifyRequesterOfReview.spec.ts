import { Effect, Layer, Option } from 'effect'
import { BiorxivPreprintId, PreprintTitle } from '../../src/Domain/Preprints/index.ts'
import * as _ from '../../src/ExternalInteractions/Email/NotifyRequesterOfReview/CreateEmail.ts'
import { html } from '../../src/html.ts'
import { PublicUrl } from '../../src/public-url.ts'
import { Doi } from '../../src/types/Doi.ts'
import { EmailAddress } from '../../src/types/EmailAddress.ts'
import { Name } from '../../src/types/Name.ts'
import { expect, test } from '../base.ts'

test('HTML looks right', async ({ page }) => {
  const email = await Effect.runPromise(
    Effect.provide(_.CreateEmail({ requester, review }), Layer.succeed(PublicUrl, publicUrl)),
  )

  await page.setContent(email.html.toString())

  await expect(page).toHaveScreenshot({ fullPage: true })
})

test('HTML looks right without names', async ({ page }) => {
  const email = await Effect.runPromise(
    Effect.provide(
      _.CreateEmail({ requester: requesterWithoutName, review: reviewWithoutName }),
      Layer.succeed(PublicUrl, publicUrl),
    ),
  )

  await page.setContent(email.html.toString())

  await expect(page).toHaveScreenshot({ fullPage: true })
})

test('text looks right', { tag: '@text' }, async () => {
  const email = await Effect.runPromise(
    Effect.provide(_.CreateEmail({ requester, review }), Layer.succeed(PublicUrl, publicUrl)),
  )

  expect(`${email.text}\n`).toMatchSnapshot()
})

test('text looks right without names', { tag: '@text' }, async () => {
  const email = await Effect.runPromise(
    Effect.provide(
      _.CreateEmail({ requester: requesterWithoutName, review: reviewWithoutName }),
      Layer.succeed(PublicUrl, publicUrl),
    ),
  )

  expect(`${email.text}\n`).toMatchSnapshot()
})

const requester = {
  name: Option.some(Name('Josiah Carberry')),
  emailAddress: EmailAddress('jcarberry@example.com'),
} satisfies _.Requester

const requesterWithoutName = {
  name: Option.none(),
  emailAddress: EmailAddress('jcarberry@example.com'),
} satisfies _.Requester

const review = {
  author: Option.some(Name('Jean-Baptiste Botul')),
  id: 12345,
  preprint: PreprintTitle({
    id: new BiorxivPreprintId({ value: Doi('10.1101/2022.01.13.476201') }),
    title: html`The role of LHCBM1 in non-photochemical quenching in <i>Chlamydomonas reinhardtii</i>`,
    language: 'en',
  }),
} satisfies _.Review

const reviewWithoutName = {
  ...review,
  author: Option.none(),
} satisfies _.Review

const publicUrl = new URL('http://example.com')
