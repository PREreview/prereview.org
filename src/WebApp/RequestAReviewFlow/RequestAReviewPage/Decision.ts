import type * as Datasets from '../../../Domain/Datasets/index.ts'
import type { IndeterminatePreprintId, PreprintId } from '../../../Domain/Preprints/index.ts'
import type * as RequestAReviewForm from './RequestAReviewForm.ts'

export type Decision =
  | BeginFlow
  | BeginFlowForADataset
  | ShowError
  | ShowNotAPreprint
  | ShowUnknownPreprint
  | ShowUnknownDataset
  | ShowUnknownPreprintOrDataset
  | ShowUnsupportedDoi
  | ShowUnsupportedHandle
  | ShowUnsupportedUrl
  | ShowFormWithErrors
  | ShowEmptyForm

export interface BeginFlow {
  _tag: 'BeginFlow'
  preprint: PreprintId
}

export interface BeginFlowForADataset {
  _tag: 'BeginFlowForADataset'
  dataset: Datasets.DatasetId
}

export interface ShowError {
  _tag: 'ShowError'
}

export interface ShowNotAPreprint {
  _tag: 'ShowNotAPreprint'
}

export interface ShowUnknownPreprint {
  _tag: 'ShowUnknownPreprint'
  preprint: IndeterminatePreprintId
}

export interface ShowUnknownDataset {
  _tag: 'ShowUnknownDataset'
  dataset: Datasets.DatasetId
}

export interface ShowUnknownPreprintOrDataset {
  _tag: 'ShowUnknownPreprintOrDataset'
  dataset: Datasets.DatasetId
}

export interface ShowUnsupportedDoi {
  _tag: 'ShowUnsupportedDoi'
}

export interface ShowUnsupportedHandle {
  _tag: 'ShowUnsupportedHandle'
}

export interface ShowUnsupportedUrl {
  _tag: 'ShowUnsupportedUrl'
}

export interface ShowFormWithErrors {
  _tag: 'ShowFormWithErrors'
  form: RequestAReviewForm.InvalidForm
}

export interface ShowEmptyForm {
  _tag: 'ShowEmptyForm'
}

export const BeginFlow = (preprint: PreprintId): BeginFlow => ({ _tag: 'BeginFlow', preprint })

export const BeginFlowForADataset = (dataset: Datasets.DatasetId): BeginFlowForADataset => ({
  _tag: 'BeginFlowForADataset',
  dataset,
})

export const ShowError: ShowError = { _tag: 'ShowError' }

export const ShowNotAPreprint: ShowNotAPreprint = { _tag: 'ShowNotAPreprint' }

export const ShowUnknownPreprint = (preprint: IndeterminatePreprintId): ShowUnknownPreprint => ({
  _tag: 'ShowUnknownPreprint',
  preprint,
})

export const ShowUnknownDataset = (dataset: Datasets.DatasetId): ShowUnknownDataset => ({
  _tag: 'ShowUnknownDataset',
  dataset,
})

export const ShowUnknownPreprintOrDataset = (dataset: Datasets.DatasetId): ShowUnknownPreprintOrDataset => ({
  _tag: 'ShowUnknownPreprintOrDataset',
  dataset,
})

export const ShowUnsupportedDoi: ShowUnsupportedDoi = { _tag: 'ShowUnsupportedDoi' }

export const ShowUnsupportedHandle: ShowUnsupportedHandle = { _tag: 'ShowUnsupportedHandle' }

export const ShowUnsupportedUrl: ShowUnsupportedUrl = { _tag: 'ShowUnsupportedUrl' }

export const ShowFormWithErrors = (form: RequestAReviewForm.InvalidForm): ShowFormWithErrors => ({
  _tag: 'ShowFormWithErrors',
  form,
})

export const ShowEmptyForm: ShowEmptyForm = { _tag: 'ShowEmptyForm' }
