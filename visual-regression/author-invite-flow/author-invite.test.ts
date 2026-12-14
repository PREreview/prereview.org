import { Option } from 'effect'
import * as TE from 'fp-ts/lib/TaskEither.js'
import {
  AvailablePreprint,
  hasAvailablePreprint,
  Prereview,
  WithdrawnPreprint,
} from '../../src/Domain/PreprintReviews/index.ts'
import { BiorxivPreprintId, PsyarxivPreprintId } from '../../src/Domain/Preprints/index.ts'
import { html } from '../../src/html.ts'
import { DefaultLocale } from '../../src/locales/index.ts'
import { Doi } from '../../src/types/Doi.ts'
import { EmailAddress } from '../../src/types/EmailAddress.ts'
import { Name } from '../../src/types/Name.ts'
import { OrcidId } from '../../src/types/OrcidId.ts'
import { Uuid } from '../../src/types/Uuid.ts'
import { authorInvite } from '../../src/WebApp/author-invite-flow/index.ts'
import { expect, test } from '../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = await authorInvite({ id: Uuid('ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0'), locale: DefaultLocale })({
    getAuthorInvite: () =>
      TE.right({ status: 'open', emailAddress: EmailAddress('jcarberry@example.com'), review: 1234 }),
    getPrereview: () =>
      TE.right(
        Option.getOrThrow(
          Option.liftPredicate(
            new Prereview({
              authors: {
                named: [
                  { name: Name('Jingfang Hao'), orcid: OrcidId('0000-0003-4436-3420') },
                  { name: Name('Pierrick Bru'), orcid: OrcidId('0000-0001-5854-0905') },
                  { name: Name('Alizée Malnoë'), orcid: OrcidId('0000-0002-8777-3174') },
                  { name: Name('Aurélie Crepin'), orcid: OrcidId('0000-0002-4754-6823') },
                  { name: Name('Jack Forsman'), orcid: OrcidId('0000-0002-5111-8901') },
                  { name: Name('Domenica Farci'), orcid: OrcidId('0000-0002-3691-2699') },
                ],
                anonymous: 2,
              },
              doi: Doi('10.5072/zenodo.1061864'),
              id: 1061864,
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
              text: html`<p>
                The manuscript “The role of LHCBM1 in non-photochemical quenching in <i>Chlamydomonas reinhardtii</i>”
                by Liu et al. aims to elucidate how LHCBM1 is involved in non-photochemical quenching (NPQ) in
                <i>Chlamydomonas reinhardtii</i>. The Chlamydomonas mutant lacking LHCBM1 (<i>npq5</i>) displays a low
                NPQ phenotype. The authors found that the antenna size and LHCSR3 accumulation are not responsible for
                the lower NPQ phenotype in <i>npq5</i>. They also artificially acidified the lumenal pH to protonate
                LHCSR3 for NPQ induction and found that <i>npq5 </i>NPQ is still low. They propose that absence of
                LHCBM1 could alter the association of LHCSR3 with the PSII supercomplex or that LHCBM1 interacts with
                LHCSR3 which would enhance its quenching capacity. This work enriches the knowledge about the impact of
                lack of LHCBM1 on antenna size, PSII function, LHCSR1 and 3 proteins accumulation and NPQ capacity
                during a 48-h high light treatment.
              </p>`,
            }),
            hasAvailablePreprint,
          ),
        ),
      ),
  })()

  if (response._tag !== 'PageResponse') {
    throw new Error('incorrect page response')
  }

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right when logged in', async ({ showPage }) => {
  const response = await authorInvite({
    id: Uuid('ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0'),
    locale: DefaultLocale,
    user: { orcid: OrcidId('0000-0002-1825-0097') },
  })({
    getAuthorInvite: () =>
      TE.right({ status: 'open', emailAddress: EmailAddress('jcarberry@example.com'), review: 1234 }),
    getPrereview: () =>
      TE.right(
        Option.getOrThrow(
          Option.liftPredicate(
            new Prereview({
              authors: {
                named: [
                  { name: Name('Jingfang Hao'), orcid: OrcidId('0000-0003-4436-3420') },
                  { name: Name('Pierrick Bru'), orcid: OrcidId('0000-0001-5854-0905') },
                  { name: Name('Alizée Malnoë'), orcid: OrcidId('0000-0002-8777-3174') },
                  { name: Name('Aurélie Crepin'), orcid: OrcidId('0000-0002-4754-6823') },
                  { name: Name('Jack Forsman'), orcid: OrcidId('0000-0002-5111-8901') },
                  { name: Name('Domenica Farci'), orcid: OrcidId('0000-0002-3691-2699') },
                ],
                anonymous: 0,
              },
              doi: Doi('10.5072/zenodo.1061864'),
              id: 1061864,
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
              text: html`<p>
                The manuscript “The role of LHCBM1 in non-photochemical quenching in <i>Chlamydomonas reinhardtii</i>”
                by Liu et al. aims to elucidate how LHCBM1 is involved in non-photochemical quenching (NPQ) in
                <i>Chlamydomonas reinhardtii</i>. The Chlamydomonas mutant lacking LHCBM1 (<i>npq5</i>) displays a low
                NPQ phenotype. The authors found that the antenna size and LHCSR3 accumulation are not responsible for
                the lower NPQ phenotype in <i>npq5</i>. They also artificially acidified the lumenal pH to protonate
                LHCSR3 for NPQ induction and found that <i>npq5 </i>NPQ is still low. They propose that absence of
                LHCBM1 could alter the association of LHCSR3 with the PSII supercomplex or that LHCBM1 interacts with
                LHCSR3 which would enhance its quenching capacity. This work enriches the knowledge about the impact of
                lack of LHCBM1 on antenna size, PSII function, LHCSR1 and 3 proteins accumulation and NPQ capacity
                during a 48-h high light treatment.
              </p>`,
            }),
            hasAvailablePreprint,
          ),
        ),
      ),
  })()

  if (response._tag !== 'PageResponse') {
    throw new Error('incorrect page response')
  }

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right when the preprint has been withdrawn', async ({ showPage }) => {
  const response = await authorInvite({ id: Uuid('ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0'), locale: DefaultLocale })({
    getAuthorInvite: () =>
      TE.right({ status: 'open', emailAddress: EmailAddress('jcarberry@example.com'), review: 1234 }),
    getPrereview: () =>
      TE.right(
        new Prereview({
          authors: {
            named: [
              { name: Name('Jingfang Hao'), orcid: OrcidId('0000-0003-4436-3420') },
              { name: Name('Pierrick Bru'), orcid: OrcidId('0000-0001-5854-0905') },
            ],
            anonymous: 0,
          },
          doi: Doi('10.5072/zenodo.1061864'),
          id: 1061864,
          license: 'CC-BY-4.0',
          live: false,
          preprint: new WithdrawnPreprint({
            id: new PsyarxivPreprintId({ value: Doi('10.31234/osf.io/ghfzw_v1') }),
          }),
          published: Temporal.PlainDate.from('2022-07-05'),
          requested: false,
          structured: false,
          text: html`<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>`,
        }),
      ),
  })()

  if (response._tag !== 'PageResponse') {
    throw new Error('incorrect page response')
  }

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})
