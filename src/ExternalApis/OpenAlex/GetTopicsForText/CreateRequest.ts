import { HttpClientRequest } from 'effect/http'

export const CreateRequest = ({ title, abstract }: { title: string; abstract?: string | undefined }) =>
  HttpClientRequest.get('https://api.openalex.org/text/topics', {
    urlParams: { title, ...(typeof abstract === 'string' ? { abstract } : {}) },
  })
