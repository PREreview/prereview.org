import { Match, pipe } from 'effect'
import type { IndeterminatePreprintId } from '../../../Domain/Preprints/index.ts'
import { html, plainText, type Html } from '../../../html.ts'
import { languageAttributesFor } from '../../../Locales.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import * as StatusCodes from '../../../StatusCodes.ts'
import { PageResponse } from '../../Response/index.ts'

export const UnknownPreprintPage = (preprint: IndeterminatePreprintId, locale: SupportedLocale) => {
  const t = translate(locale, 'request-a-prereview-page')

  return PageResponse({
    status: StatusCodes.BadRequest,
    title: plainText(t('doNotKnowPreprint')()),
    main: html`
      <h1>${t('doNotKnowPreprint')()}</h1>

      ${pipe(
        Match.value(preprint),
        Match.tag(
          'PhilsciPreprintId',
          preprint => html`
            <p>
              ${t('urlCouldBePhilsci')({
                url: html`<q class="select-all" dir="auto" translate="no"
                  >https://philsci-archive.pitt.edu/${preprint.value}/</q
                >`,
              })}
            </p>

            <p>${t('checkCorrectUrl')()}</p>

            <p>${t('checkPastedUrl')()}</p>

            <p>${t('urlIsCorrect')({ contact: mailToHelp })}</p>
          `,
        ),
        Match.tag(
          'KtisisPreprintId',
          preprint => html`
            <p ${languageAttributesFor('en')}>
              We think the handle <q class="select-all" dir="auto" translate="no">${preprint.value}</q> could be a
              Ktisis preprint, but we can’t find any details.
            </p>

            <p ${languageAttributesFor('en')}>If you typed the handle, check it is correct.</p>

            <p ${languageAttributesFor('en')}>If you pasted the handle, check you copied the entire address.</p>

            <p ${languageAttributesFor('en')}>If the handle is correct, please ${mailToHelp(html`get in touch`)}.</p>
          `,
        ),
        Match.orElse(
          preprint => html`
            <p>
              ${Match.valueTags(preprint, {
                AdvancePreprintId: () => t('doiCouldBeAdvance'),
                AfricarxivFigsharePreprintId: () => t('doiCouldBeAfricarxiv'),
                AfricarxivOsfPreprintId: () => t('doiCouldBeAfricarxiv'),
                AfricarxivUbuntunetPreprintId: () => t('doiCouldBeAfricarxiv'),
                AfricarxivZenodoPreprintId: () => t('doiCouldBeAfricarxiv'),
                ArcadiaSciencePreprintId: () => t('doiCouldBeArcadiaScience'),
                ArxivPreprintId: () => t('doiCouldBeArxiv'),
                AuthoreaPreprintId: () => t('doiCouldBeAuthorea'),
                BiorxivPreprintId: () => t('doiCouldBeBiorxiv'),
                BiorxivOrMedrxivPreprintId: () => t('doiCouldBeBiorxivMedrxiv'),
                ChemrxivPreprintId: () => t('doiCouldBeChemrxiv'),
                CurvenotePreprintId: () => t('doiCouldBeCurvenote'),
                EartharxivPreprintId: () => t('doiCouldBeEartharxiv'),
                EcoevorxivPreprintId: () => t('doiCouldBeEcoevorxiv'),
                EdarxivPreprintId: () => t('doiCouldBeEdarxiv'),
                EngrxivPreprintId: () => t('doiCouldBeEngrxiv'),
                JmirPreprintId: () => t('doiCouldBeJmir'),
                JxivPreprintId: () => t('doiCouldBeJxiv'),
                LifecycleJournalPreprintId: () => t('doiCouldBeLifecycleJournal'),
                MedrxivPreprintId: () => t('doiCouldBeMedrxiv'),
                MetaarxivPreprintId: () => t('doiCouldBeMetaarxiv'),
                NeurolibrePreprintId: () => t('doiCouldBeNeurolibre'),
                OsfPreprintId: () => t('doiCouldBeOsf'),
                OsfPreprintsPreprintId: () => t('doiCouldBeOsf'),
                OsfOrLifecycleJournalPreprintId: () => t('doiCouldBeOsfLifecycleJournal'),
                PreprintsorgPreprintId: () => t('doiCouldBePreprintsorg'),
                PsyarxivPreprintId: () => t('doiCouldBePsyarxiv'),
                PsychArchivesPreprintId: () => t('doiCouldBePsycharchives'),
                RadialPreprintId: () => t('doiCouldBeRadial'),
                ResearchSquarePreprintId: () => t('doiCouldBeResearchSquare'),
                ScieloPreprintId: () => t('doiCouldBeScielo'),
                ScienceOpenPreprintId: () => t('doiCouldBeScienceOpen'),
                SocarxivPreprintId: () => t('doiCouldBeSocarxiv'),
                SsrnPreprintId: () => t('doiCouldBeSsrn'),
                TechrxivPreprintId: () => t('doiCouldBeTechrxiv'),
                UmsidaPreprintId: () => t('doiCouldBeUmsida'),
                VerixivPreprintId: () => t('doiCouldBeVerixiv'),
                ZenodoPreprintId: () => t('doiCouldBeZenodo'),
                ZenodoOrAfricarxivPreprintId: () => t('doiCouldBeZenodoAfricarxiv'),
              })({ doi: html`<q class="select-all" dir="auto" translate="no">${preprint.value}</q>` })}
            </p>

            <p>${t('checkCorrectDoi')()}</p>

            <p>${t('checkPastedDoi')()}</p>

            <p>${t('doiIsCorrect')({ contact: mailToHelp })}</p>
          `,
        ),
      )}

      <a href="${Routes.RequestAReview}" class="button">${t('forms', 'backLink')()}</a>
    `,
  })
}

const mailToHelp = (text: Html) => html`<a href="mailto:help@prereview.org">${text}</a>`
