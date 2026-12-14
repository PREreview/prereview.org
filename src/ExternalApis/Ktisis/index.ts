import { Context, Effect, flow, Layer, Scope } from 'effect'
import type { HttpClient } from 'effect/http'
import { FindItemByHandle } from './FindItemByHandle/index.ts'
import { GetItem } from './GetItem/index.ts'

export { Item, ItemIsNotFound, ItemIsUnavailable, NotAnItem } from './Item.ts'

export class Ktisis extends Context.Service<
  Ktisis,
  {
    findItemByHandle: (
      ...args: Parameters<typeof FindItemByHandle>
    ) => Effect.Effect<
      Effect.Success<ReturnType<typeof FindItemByHandle>>,
      Effect.Error<ReturnType<typeof FindItemByHandle>>
    >
    getItem: (
      ...args: Parameters<typeof GetItem>
    ) => Effect.Effect<Effect.Success<ReturnType<typeof GetItem>>, Effect.Error<ReturnType<typeof GetItem>>>
  }
>()('Ktisis') {
  static readonly findItemByHandle = (...args: Parameters<(typeof Ktisis.Service)['findItemByHandle']>) =>
    Ktisis.use(service => service.findItemByHandle(...args))

  static readonly getItem = (...args: Parameters<(typeof Ktisis.Service)['getItem']>) =>
    Ktisis.use(service => service.getItem(...args))
}

const make: Effect.Effect<typeof Ktisis.Service, never, HttpClient.HttpClient> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<HttpClient.HttpClient>(), Context.omit(Scope.Scope))

  return {
    findItemByHandle: flow(FindItemByHandle, Effect.provide(context)),
    getItem: flow(GetItem, Effect.provide(context)),
  }
})

export const layer = Layer.effect(Ktisis, make)
