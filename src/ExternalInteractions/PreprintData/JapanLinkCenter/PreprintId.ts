import { hasDoi, type IndeterminatePreprintId, type PreprintId } from '../../../Domain/Preprints/index.ts'
import { Doi } from '../../../types/index.ts'

const japanLinkCenterDoiPrefixes = ['51094'] as const

type JapanLinkCenterDoiPrefix = (typeof japanLinkCenterDoiPrefixes)[number]

export type JapanLinkCenterPreprintId = Extract<PreprintId, { value: Doi.Doi<JapanLinkCenterDoiPrefix> }>

export const isJapanLinkCenterPreprintId = (id: IndeterminatePreprintId): id is JapanLinkCenterPreprintId =>
  hasDoi(id) && isDoiFromSupportedPublisher(id.value)

export const isDoiFromSupportedPublisher = Doi.hasRegistrant(...japanLinkCenterDoiPrefixes)
