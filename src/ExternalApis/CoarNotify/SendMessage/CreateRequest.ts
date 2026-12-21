import { Effect, pipe } from 'effect'
import { HttpClientRequest } from 'effect/http'
import { MessageSchema, type Message } from '../Types.ts'

export const CreateRequest = (message: Message) =>
  pipe(
    HttpClientRequest.post(message.target.inbox),
    HttpClientRequest.schemaBodyJson(MessageSchema)(message),
    Effect.map(HttpClientRequest.setHeader('Content-Type', 'application/ld+json')),
  )
