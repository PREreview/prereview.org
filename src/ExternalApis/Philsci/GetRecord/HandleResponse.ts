import { Array, Effect, Equal, Option, pipe, Record, Schema, Stream } from 'effect'
import { Xml } from 'effect/encoding'
import { HttpClientResponse } from 'effect/http'
import * as StatusCodes from '../../../StatusCodes.ts'
import { IdDoesNotExist, OaiPmhError, RecordSchema } from '../Record.ts'

export const HandleResponse = Effect.fnUntraced(function* (response: HttpClientResponse.HttpClientResponse) {
  const okResponse = yield* HttpClientResponse.filterStatus(response, Equal.equals(StatusCodes.OK))

  const root = yield* pipe(
    okResponse.stream,
    Stream.pipeThroughChannel(Xml.decode({ namespaces: 'strict' })),
    Stream.pipeThroughChannel(Xml.elements(['OAI-PMH'])),
    Stream.runHead,
  )

  const error = Option.flatMap(root, root => child(root, 'error'))

  if (Option.isSome(error)) {
    const code = error.value.attributes['code'] ?? ''
    const message = text(error.value)

    if (code === 'idDoesNotExist') {
      return yield* new IdDoesNotExist({ message })
    }

    return yield* new OaiPmhError({ code, message })
  }

  const record = Option.flatMap(root, root => path(root, ['GetRecord', 'record']))

  return yield* Schema.decodeUnknownEffect(RecordSchema)(Option.getOrUndefined(Option.map(record, toRecordInput)))
})

const toRecordInput = (record: Xml.Element) => {
  const header = child(record, 'header')
  const mods = path(record, ['metadata', 'mets', 'dmdSec', 'mdWrap', 'xmlData'])

  return {
    _tag: Option.exists(header, header => header.attributes['status'] === 'deleted') ? 'DeletedRecord' : 'Record',
    header: Option.getOrUndefined(
      Option.map(header, header => ({
        datestamp: Option.getOrUndefined(Option.map(child(header, 'datestamp'), text)),
        setSpecs: Array.map(children(header, 'setSpec'), text),
      })),
    ),
    metadata: Option.getOrUndefined(
      Option.map(mods, mods => ({
        title: Option.getOrUndefined(Option.map(path(mods, ['titleInfo', 'title']), text)),
        names: Array.map(children(mods, 'name'), name => ({
          ...Record.getSomes({
            given: Option.map(namePart(name, 'given'), text),
            family: Option.map(namePart(name, 'family'), text),
          }),
          roles: Array.map(
            Array.flatMap(children(name, 'role'), role => children(role, 'roleTerm')),
            text,
          ),
        })),
        ...Record.getSomes({
          abstract: Option.map(child(mods, 'abstract'), text),
          dateIssued: Option.map(path(mods, ['originInfo', 'dateIssued']), text),
        }),
      })),
    ),
  }
}

const isElement = (node: Xml.Element | string): node is Xml.Element => typeof node !== 'string'

const children = (element: Xml.Element, localName: string): ReadonlyArray<Xml.Element> =>
  Array.filter(element.children, (node): node is Xml.Element => isElement(node) && node.localName === localName)

const child = (element: Xml.Element, localName: string): Option.Option<Xml.Element> =>
  Array.head(children(element, localName))

const path = (element: Xml.Element, localNames: ReadonlyArray<string>): Option.Option<Xml.Element> =>
  Array.reduce(localNames, Option.some(element), (current, localName) =>
    Option.flatMap(current, element => child(element, localName)),
  )

const namePart = (name: Xml.Element, type: string): Option.Option<Xml.Element> =>
  Array.findFirst(children(name, 'namePart'), part => part.attributes['type'] === type)

const text = (element: Xml.Element): string =>
  Array.join(
    Array.map(element.children, node => (isElement(node) ? text(node) : node)),
    '',
  )
