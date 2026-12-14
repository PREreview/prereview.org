import * as _ from '../../../src/Domain/PreprintReviews/legacy-form.ts'
import * as fc from '../../fc.ts'
import { describe, expect, it } from '../../vitest.ts'

describe('formKey', () => {
  it.prop('with a DOI', [fc.orcidId(), fc.preprintIdWithDoi()], ([user, preprint]) => {
    expect(_.formKey(user, preprint)).toStrictEqual(`${user}_${preprint.value}`)
  })

  it.prop('with a handle', [fc.orcidId(), fc.ktisisPreprintId()], ([user, preprint]) => {
    expect(_.formKey(user, preprint)).toStrictEqual(`${user}_hdl_${preprint.value}`)
  })

  it.prop('with a PhilSci-Archive ID', [fc.orcidId(), fc.philsciPreprintId()], ([user, preprint]) => {
    expect(_.formKey(user, preprint)).toStrictEqual(`${user}_philsci_${preprint.value}`)
  })
})
