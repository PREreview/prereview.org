import { HttpClientRequest } from 'effect/http'

export const CreateRequest = (eprintId: number) =>
  HttpClientRequest.get('https://philsci-archive.pitt.edu/cgi/oai2', {
    urlParams: {
      verb: 'GetRecord',
      identifier: `oai:philsci-archive.pitt.edu:${eprintId}`,
      metadataPrefix: 'mets',
    },
  })
