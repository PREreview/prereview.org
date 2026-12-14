import { Context, Effect, flow, Layer, Scope } from 'effect'
import type { HttpClient } from 'effect/http'
import { GetEprint } from './GetEprint/index.ts'
import { GetRecord } from './GetRecord/index.ts'

export { Eprint } from './Eprint.ts'
export { DeletedRecord, IdDoesNotExist, OaiPmhError, Record } from './Record.ts'

export class Philsci extends Context.Service<
  Philsci,
  {
    getEprint: (
      ...args: Parameters<typeof GetEprint>
    ) => Effect.Effect<Effect.Success<ReturnType<typeof GetEprint>>, Effect.Error<ReturnType<typeof GetEprint>>>
    getRecord: (
      ...args: Parameters<typeof GetRecord>
    ) => Effect.Effect<Effect.Success<ReturnType<typeof GetRecord>>, Effect.Error<ReturnType<typeof GetRecord>>>
  }
>()('Philsci') {}

export const getEprint = (...args: Parameters<(typeof Philsci.Service)['getEprint']>) =>
  Philsci.use(service => service.getEprint(...args))

export const getRecord = (...args: Parameters<(typeof Philsci.Service)['getRecord']>) =>
  Philsci.use(service => service.getRecord(...args))

const make: Effect.Effect<typeof Philsci.Service, never, HttpClient.HttpClient> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<HttpClient.HttpClient>(), Context.omit(Scope.Scope))

  return {
    getEprint: flow(GetEprint, Effect.provide(context)),
    getRecord: flow(GetRecord, Effect.provide(context)),
  }
})

export const layer = Layer.effect(Philsci, make)
