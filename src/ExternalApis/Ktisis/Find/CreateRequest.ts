import { HttpClientRequest } from 'effect/http'

export const CreateRequest = (handle: string) =>
  HttpClientRequest.get('https://ktisis.cut.ac.cy/server/api/pid/find', { urlParams: { id: `hdl:${handle}` } })
