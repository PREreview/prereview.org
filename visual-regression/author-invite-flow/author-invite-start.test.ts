import * as TE from 'fp-ts/lib/TaskEither.js'
import { AvailablePreprint, Prereview } from '../../src/Domain/PreprintReviews/index.ts'
import { BiorxivPreprintId } from '../../src/Domain/Preprints/index.ts'
import { html } from '../../src/html.ts'
import { DefaultLocale } from '../../src/locales/index.ts'
import { Doi } from '../../src/types/Doi.ts'
import { EmailAddress } from '../../src/types/EmailAddress.ts'
import { Name } from '../../src/types/Name.ts'
import { OrcidId } from '../../src/types/OrcidId.ts'
import { Uuid } from '../../src/types/Uuid.ts'
import { authorInviteStart } from '../../src/WebApp/author-invite-flow/index.ts'
import { expect, test } from '../base.ts'

test('content looks right when already started', async ({ showPage }) => {
  const response = await authorInviteStart({
    id: Uuid('ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0'),
    locale: DefaultLocale,
    user: { orcid: OrcidId('0000-0002-1825-0097') },
  })({
    getAuthorInvite: () =>
      TE.right({
        status: 'assigned',
        emailAddress: EmailAddress('jcarberry@example.com'),
        orcid: OrcidId('0000-0002-1825-0097'),
        review: 1234,
      }),
    getPrereview: () =>
      TE.right(
        new Prereview({
          authors: {
            named: [{ name: Name('Jingfang Hao'), orcid: OrcidId('0000-0003-4436-3420') }],
            anonymous: 0,
          },
          doi: Doi('10.5072/zenodo.1061864'),
          id: 1234,
          license: 'CC-BY-4.0',
          live: false,
          preprint: new AvailablePreprint({
            id: new BiorxivPreprintId({ value: Doi('10.1101/2022.01.13.476201') }),
            title: html`The role of LHCBM1 in non-photochemical quenching in <i>Chlamydomonas reinhardtii</i>`,
            language: 'en',
            url: new URL('https://biorxiv.org/lookup/doi/10.1101/2022.01.13.476201'),
          }),
          published: Temporal.PlainDate.from('2022-07-05'),
          requested: false,
          structured: false,
          text: html`<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>`,
        }),
      ),
    saveAuthorInvite: () => TE.left('unavailable'),
  })()

  if (response._tag !== 'PageResponse') {
    throw new Error('incorrect page response')
  }

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})
