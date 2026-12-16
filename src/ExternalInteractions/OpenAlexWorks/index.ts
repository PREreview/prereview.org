import { Context, Effect, flow, Layer, Scope } from 'effect'
import type * as Datasets from '../../Domain/Datasets/index.ts'
import type * as Preprints from '../../Domain/Preprints/index.ts'
import type { OpenAlex } from '../../ExternalApis/index.ts'
import { GetCategories } from './GetCategories/index.ts'
import { GetCategoriesForAReviewRequest } from './GetCategoriesForAReviewRequest/index.ts'
import { GetFrontmatter } from './GetFrontmatter/index.ts'
import { GetTopics } from './GetTopics/index.ts'

export { CategoriesAreNotAvailable, type CategoriesForAReviewRequest } from './GetCategoriesForAReviewRequest/index.ts'

export class OpenAlexWorks extends Context.Service<
  OpenAlexWorks,
  {
    getCategories: (
      ...args: Parameters<typeof GetCategories>
    ) => Effect.Effect<Effect.Success<ReturnType<typeof GetCategories>>, Effect.Error<ReturnType<typeof GetCategories>>>
    getCategoriesForAReviewRequest: (
      ...args: Parameters<typeof GetCategoriesForAReviewRequest>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof GetCategoriesForAReviewRequest>>,
      Effect.Error<ReturnType<typeof GetCategoriesForAReviewRequest>>
    >
    getFrontmatter: (
      ...args: Parameters<typeof GetFrontmatter>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof GetFrontmatter>>,
      Effect.Error<ReturnType<typeof GetFrontmatter>>
    >
    getTopics: (
      ...args: Parameters<typeof GetTopics>
    ) => Effect.Effect<Effect.Success<ReturnType<typeof GetTopics>>, Effect.Error<ReturnType<typeof GetTopics>>>
  }
>()('OpenAlexWorks') {
  static readonly getTopics = (...args: Parameters<(typeof OpenAlexWorks.Service)['getTopics']>) =>
    OpenAlexWorks.use(service => service.getTopics(...args))
}

export const getCategories = (...args: Parameters<(typeof OpenAlexWorks.Service)['getCategories']>) =>
  OpenAlexWorks.use(service => service.getCategories(...args))

export const getCategoriesForAReviewRequest = (
  ...args: Parameters<(typeof OpenAlexWorks.Service)['getCategoriesForAReviewRequest']>
) => OpenAlexWorks.use(service => service.getCategoriesForAReviewRequest(...args))

const make: Effect.Effect<
  typeof OpenAlexWorks.Service,
  never,
  Datasets.Datasets | OpenAlex.OpenAlex | Preprints.Preprints
> = Effect.gen(function* () {
  const context = yield* Effect.map(
    Effect.context<Datasets.Datasets | OpenAlex.OpenAlex | Preprints.Preprints>(),
    Context.omit(Scope.Scope),
  )

  return {
    getCategories: flow(GetCategories, Effect.provide(context)),
    getCategoriesForAReviewRequest: flow(GetCategoriesForAReviewRequest, Effect.provide(context)),
    getFrontmatter: flow(GetFrontmatter, Effect.provide(context)),
    getTopics: flow(GetTopics, Effect.provide(context)),
  }
})

export const layer = Layer.effect(OpenAlexWorks, make)
