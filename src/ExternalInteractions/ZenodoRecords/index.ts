import { Context, Effect, flow, Layer, Scope } from 'effect'
import type { Zenodo as ZenodoApi } from '../../ExternalApis/index.ts'
import type { PublicUrl } from '../../public-url.ts'
import { AddAuthorToRecord } from './AddAuthorToRecord/index.ts'
import { CreateRecordForComment } from './CreateRecordForComment/index.ts'
import { CreateRecordForDatasetReview } from './CreateRecordForDatasetReview/index.ts'
import { CreateRecordForPreprintReview } from './CreateRecordForPreprintReview/index.ts'
import { GetDoiForDatasetReviewRecord } from './GetDoiForDatasetReviewRecord/index.ts'
import { GetReservedDoi } from './GetReservedDoi/index.ts'
import { PublishRecord } from './PublishRecord/index.ts'
import { PublishRecordForComment } from './PublishRecordForComment/index.ts'
import { PublishRecordForPreprintReview } from './PublishRecordForPreprintReview/index.ts'
import { SetAuthorsOnRecord } from './SetAuthorsOnRecord/index.ts'
import { WithdrawRecordForComment } from './WithdrawRecordForComment/index.ts'
import { WithdrawRecordForPreprintReview } from './WithdrawRecordForPreprintReview/index.ts'
import type { ZenodoRecordsConfig } from './ZenodoRecordsConfig.ts'

export { FailedToAddAuthorToRecord } from './AddAuthorToRecord/index.ts'
export { FailedToGetReservedDoi } from './GetReservedDoi/index.ts'
export { FailedToSetAuthorsOnRecord, type Authors } from './SetAuthorsOnRecord/index.ts'

export { FailedToCreateRecordForComment, type Comment } from './CreateRecordForComment/index.ts'

export { FailedToCreateRecordForDatasetReview } from './CreateRecordForDatasetReview/index.ts'

export { FailedToCreateRecordForPreprintReview, type PreprintReview } from './CreateRecordForPreprintReview/index.ts'

export { FailedToGetRecordForDatasetReview } from './GetDoiForDatasetReviewRecord/index.ts'

export { FailedToPublishRecord } from './PublishRecord/index.ts'

export { FailedToPublishRecordForComment } from './PublishRecordForComment/index.ts'

export { FailedToPublishRecordForPreprintReview } from './PublishRecordForPreprintReview/index.ts'

export { FailedToWithdrawRecordForComment } from './WithdrawRecordForComment/index.ts'

export { FailedToWithdrawRecordForPreprintReview } from './WithdrawRecordForPreprintReview/index.ts'

export { ZenodoRecordsConfig } from './ZenodoRecordsConfig.ts'

export class ZenodoRecords extends Context.Service<
  ZenodoRecords,
  {
    addAuthorToRecord: (
      ...args: Parameters<typeof AddAuthorToRecord>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof AddAuthorToRecord>>,
      Effect.Error<ReturnType<typeof AddAuthorToRecord>>
    >
    setAuthorsOnRecord: (
      ...args: Parameters<typeof SetAuthorsOnRecord>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof SetAuthorsOnRecord>>,
      Effect.Error<ReturnType<typeof SetAuthorsOnRecord>>
    >
    getReservedDoi: (
      ...args: Parameters<typeof GetReservedDoi>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof GetReservedDoi>>,
      Effect.Error<ReturnType<typeof GetReservedDoi>>
    >
    createRecordForComment: (
      ...args: Parameters<typeof CreateRecordForComment>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof CreateRecordForComment>>,
      Effect.Error<ReturnType<typeof CreateRecordForComment>>
    >
    /** @deprecated Uses Zenodo's legacy deposit API. */
    createRecordForDatasetReview: (
      ...args: Parameters<typeof CreateRecordForDatasetReview>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof CreateRecordForDatasetReview>>,
      Effect.Error<ReturnType<typeof CreateRecordForDatasetReview>>
    >
    createRecordForPreprintReview: (
      ...args: Parameters<typeof CreateRecordForPreprintReview>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof CreateRecordForPreprintReview>>,
      Effect.Error<ReturnType<typeof CreateRecordForPreprintReview>>
    >
    /** @deprecated Uses Zenodo's legacy deposit API. */
    getDoiForDatasetReviewRecord: (
      ...args: Parameters<typeof GetDoiForDatasetReviewRecord>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof GetDoiForDatasetReviewRecord>>,
      Effect.Error<ReturnType<typeof GetDoiForDatasetReviewRecord>>
    >
    /** @deprecated Uses Zenodo's legacy deposit API. */
    publishRecord: (
      ...args: Parameters<typeof PublishRecord>
    ) => Effect.Effect<Effect.Success<ReturnType<typeof PublishRecord>>, Effect.Error<ReturnType<typeof PublishRecord>>>
    publishRecordForComment: (
      ...args: Parameters<typeof PublishRecordForComment>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof PublishRecordForComment>>,
      Effect.Error<ReturnType<typeof PublishRecordForComment>>
    >
    publishRecordForPreprintReview: (
      ...args: Parameters<typeof PublishRecordForPreprintReview>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof PublishRecordForPreprintReview>>,
      Effect.Error<ReturnType<typeof PublishRecordForPreprintReview>>
    >
    withdrawRecordForComment: (
      ...args: Parameters<typeof WithdrawRecordForComment>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof WithdrawRecordForComment>>,
      Effect.Error<ReturnType<typeof WithdrawRecordForComment>>
    >
    withdrawRecordForPreprintReview: (
      ...args: Parameters<typeof WithdrawRecordForPreprintReview>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof WithdrawRecordForPreprintReview>>,
      Effect.Error<ReturnType<typeof WithdrawRecordForPreprintReview>>
    >
  }
>()('ZenodoRecords') {
  static readonly addAuthorToRecord = (...args: Parameters<(typeof ZenodoRecords.Service)['addAuthorToRecord']>) =>
    ZenodoRecords.use(service => service.addAuthorToRecord(...args))

  static readonly setAuthorsOnRecord = (...args: Parameters<(typeof ZenodoRecords.Service)['setAuthorsOnRecord']>) =>
    ZenodoRecords.use(service => service.setAuthorsOnRecord(...args))

  static readonly getReservedDoi = (...args: Parameters<(typeof ZenodoRecords.Service)['getReservedDoi']>) =>
    ZenodoRecords.use(service => service.getReservedDoi(...args))
}

export const createRecordForComment = (...args: Parameters<(typeof ZenodoRecords.Service)['createRecordForComment']>) =>
  ZenodoRecords.use(service => service.createRecordForComment(...args))

/** @deprecated Uses Zenodo's legacy deposit API. */
export const createRecordForDatasetReview = (
  ...args: Parameters<(typeof ZenodoRecords.Service)['createRecordForDatasetReview']>
) => ZenodoRecords.use(service => service.createRecordForDatasetReview(...args))

export const createRecordForPreprintReview = (
  ...args: Parameters<(typeof ZenodoRecords.Service)['createRecordForPreprintReview']>
) => ZenodoRecords.use(service => service.createRecordForPreprintReview(...args))

/** @deprecated Uses Zenodo's legacy deposit API. */
export const getDoiForDatasetReviewRecord = (
  ...args: Parameters<(typeof ZenodoRecords.Service)['getDoiForDatasetReviewRecord']>
) => ZenodoRecords.use(service => service.getDoiForDatasetReviewRecord(...args))

/** @deprecated Uses Zenodo's legacy deposit API. */
export const publishRecord = (...args: Parameters<(typeof ZenodoRecords.Service)['publishRecord']>) =>
  ZenodoRecords.use(service => service.publishRecord(...args))

export const publishRecordForComment = (
  ...args: Parameters<(typeof ZenodoRecords.Service)['publishRecordForComment']>
) => ZenodoRecords.use(service => service.publishRecordForComment(...args))

export const publishRecordForPreprintReview = (
  ...args: Parameters<(typeof ZenodoRecords.Service)['publishRecordForPreprintReview']>
) => ZenodoRecords.use(service => service.publishRecordForPreprintReview(...args))

export const withdrawRecordForComment = (
  ...args: Parameters<(typeof ZenodoRecords.Service)['withdrawRecordForComment']>
) => ZenodoRecords.use(service => service.withdrawRecordForComment(...args))

export const withdrawRecordForPreprintReview = (
  ...args: Parameters<(typeof ZenodoRecords.Service)['withdrawRecordForPreprintReview']>
) => ZenodoRecords.use(service => service.withdrawRecordForPreprintReview(...args))

export const make: Effect.Effect<
  typeof ZenodoRecords.Service,
  never,
  ZenodoApi.Zenodo | ZenodoRecordsConfig | PublicUrl
> = Effect.gen(function* () {
  const context = yield* Effect.map(
    Effect.context<ZenodoApi.Zenodo | ZenodoRecordsConfig | PublicUrl>(),
    Context.omit(Scope.Scope),
  )

  return {
    addAuthorToRecord: flow(AddAuthorToRecord, Effect.provide(context)),
    setAuthorsOnRecord: flow(SetAuthorsOnRecord, Effect.provide(context)),
    getReservedDoi: flow(GetReservedDoi, Effect.provide(context)),
    createRecordForComment: flow(CreateRecordForComment, Effect.provide(context)),
    createRecordForDatasetReview: flow(CreateRecordForDatasetReview, Effect.provide(context)),
    createRecordForPreprintReview: flow(CreateRecordForPreprintReview, Effect.provide(context)),
    getDoiForDatasetReviewRecord: flow(GetDoiForDatasetReviewRecord, Effect.provide(context)),
    publishRecord: flow(PublishRecord, Effect.provide(context)),
    publishRecordForComment: flow(PublishRecordForComment, Effect.provide(context)),
    publishRecordForPreprintReview: flow(PublishRecordForPreprintReview, Effect.provide(context)),
    withdrawRecordForComment: flow(WithdrawRecordForComment, Effect.provide(context)),
    withdrawRecordForPreprintReview: flow(WithdrawRecordForPreprintReview, Effect.provide(context)),
  }
})

export const layer = Layer.effect(ZenodoRecords, make)
