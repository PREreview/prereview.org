import { Option, Result } from 'effect'
import { BiorxivPreprintId } from '../../../src/Domain/Preprints/index.ts'
import * as Prereviewers from '../../../src/Domain/Prereviewers/index.ts'
import { DefaultLocale } from '../../../src/locales/index.ts'
import { Doi } from '../../../src/types/Doi.ts'
import { Name } from '../../../src/types/Name.ts'
import { OrcidId } from '../../../src/types/OrcidId.ts'
import { Pseudonym } from '../../../src/types/Pseudonym.ts'
import { Uuid } from '../../../src/types/Uuid.ts'
import * as ChooseYourPersonaForm from '../../../src/WebApp/RequestAReviewFlow/ChooseYourPersonaPage/ChooseYourPersonaForm.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/ChooseYourPersonaPage/ChooseYourPersonaPage.ts'
import { expect, test } from '../../base.ts'

const publicPersona = new Prereviewers.PublicPersona({
  name: Option.some(Name('Josiah Carberry')),
  orcidId: OrcidId('0000-0002-1825-0097'),
})

const pseudonymPersona = new Prereviewers.PseudonymPersona({ pseudonym: Pseudonym('Orange Panda') })

const reviewRequestId = Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')

const subject = new BiorxivPreprintId({ value: Doi('10.1101/2022.01.13.476201') })

const locale = DefaultLocale

test('content looks right', async ({ showPage }) => {
  const response = _.ChooseYourPersonaPage({
    form: new ChooseYourPersonaForm.EmptyForm(),
    reviewRequestId,
    subject,
    publicPersona,
    pseudonymPersona,
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right when fields are missing', async ({ showPage }) => {
  const response = _.ChooseYourPersonaPage({
    form: new ChooseYourPersonaForm.InvalidForm({
      chooseYourPersona: Result.fail(new ChooseYourPersonaForm.Missing()),
    }),
    reviewRequestId,
    subject,
    publicPersona,
    pseudonymPersona,
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})
