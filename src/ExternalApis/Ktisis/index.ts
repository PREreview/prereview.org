import { Context, Effect, flow, Layer, Scope } from 'effect'
import type { HttpClient } from 'effect/http'
import { Find } from './Find/index.ts'
import { FindItemByHandle } from './FindItemByHandle/index.ts'
import { GetItem } from './GetItem/index.ts'

export { DSpaceObject, DSpaceObjectIsNotFound, DSpaceObjectIsUnavailable } from './DSpaceObject.ts'
export { Item, ItemIsNotFound, ItemIsUnavailable, NotAnItem } from './Item.ts'

export class Ktisis extends Context.Service<
  Ktisis,
  {
    find: (
      ...args: Parameters<typeof Find>
    ) => Effect.Effect<Effect.Success<ReturnType<typeof Find>>, Effect.Error<ReturnType<typeof Find>>>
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
  static readonly find = (...args: Parameters<(typeof Ktisis.Service)['find']>) =>
    Ktisis.use(service => service.find(...args))

  static readonly findItemByHandle = (...args: Parameters<(typeof Ktisis.Service)['findItemByHandle']>) =>
    Ktisis.use(service => service.findItemByHandle(...args))

  static readonly getItem = (...args: Parameters<(typeof Ktisis.Service)['getItem']>) =>
    Ktisis.use(service => service.getItem(...args))
}

const make: Effect.Effect<typeof Ktisis.Service, never, HttpClient.HttpClient> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<HttpClient.HttpClient>(), Context.omit(Scope.Scope))

  return {
    find: flow(Find, Effect.provide(context)),
    findItemByHandle: flow(FindItemByHandle, Effect.provide(context)),
    getItem: flow(GetItem, Effect.provide(context)),
  }
})

export const layer = Layer.effect(Ktisis, make)
