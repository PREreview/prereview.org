import { HttpClientRequest } from 'effect/http'

export const CreateRequest = (id: string) =>
  HttpClientRequest.get(`https://ktisis.cut.ac.cy/server/api/core/items/${encodeURIComponent(id)}`)
