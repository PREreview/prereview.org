import { Result, Schema } from 'effect'
import * as _ from '../../../src/ExternalApis/CoarNotify/Types.ts'
import { describe, expect, it } from '../../vitest.ts'

describe('RequestReviewSchema', () => {
  const message = (citeAs: string) => ({
    '@context': ['https://www.w3.org/ns/activitystreams', 'https://coar-notify.net'],
    id: 'urn:uuid:0370c0fb-bb78-4a9b-87f5-bed307a509dd',
    type: ['Offer', 'coar-notify:ReviewAction'],
    origin: { id: 'https://ktisis.cut.ac.cy/', type: 'Service' },
    target: { id: 'https://prereview.org/', inbox: 'https://prereview.org/inbox', type: 'Service' },
    object: { id: 'https://ktisis.cut.ac.cy/handle/20.500.14279/94959', 'ietf:cite-as': citeAs },
    actor: { id: 'mailto:josiah.carberry@example.com', type: 'Person', name: 'Josiah Carberry' },
  })

  it.each([
    ['https://doi.org/10.1101/2024.12.20.629568', '10.1101/2024.12.20.629568'],
    ['https://hdl.handle.net/20.500.14279/94959', '20.500.14279/94959'],
  ])('decodes the cited identifier (%s)', (citeAs, expected) => {
    const actual = Schema.decodeUnknownSync(_.RequestReviewSchema)(message(citeAs))

    expect(actual.object['ietf:cite-as']).toStrictEqual(expected)
  })

  it('accepts types wrapped in an array', () => {
    const actual = Schema.decodeUnknownSync(_.RequestReviewSchema)({
      ...message('https://doi.org/10.1101/2024.12.20.629568'),
      origin: { id: 'https://ktisis.cut.ac.cy/', type: ['Service'] },
      target: { id: 'https://prereview.org/', inbox: 'https://prereview.org/inbox', type: ['Service'] },
      actor: { id: 'mailto:josiah.carberry@example.com', type: ['Person'], name: 'Josiah Carberry' },
    })

    expect(actual.origin.type).toStrictEqual('Service')
    expect(actual.target.type).toStrictEqual('Service')
    expect(actual.actor.type).toStrictEqual('Person')
  })

  it('rejects another URL', () => {
    const actual = Schema.decodeUnknownResult(_.RequestReviewSchema)(message('https://example.com/94959'))

    expect(Result.isFailure(actual)).toBe(true)
  })
})
