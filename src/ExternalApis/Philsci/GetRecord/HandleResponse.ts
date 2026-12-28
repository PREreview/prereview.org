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
    Stream.pipeThroughChannel(Xml.elements([oaiName('OAI-PMH')])),
    Stream.runHead,
  )

  const error = Option.flatMap(root, Xml.child(oaiName('error')))

  if (Option.isSome(error)) {
    const code = error.value.attributes['code'] ?? ''
    const message = Xml.text(error.value)

    if (code === 'idDoesNotExist') {
      return yield* new IdDoesNotExist({ message })
    }

    return yield* new OaiPmhError({ code, message })
  }

  const record = Option.flatMap(root, root => path(root, ['GetRecord', 'record']))

  return yield* Schema.decodeUnknownEffect(RecordSchema)(Option.getOrUndefined(Option.map(record, toRecordInput)))
})

const toRecordInput = (record: Xml.Element) => {
  const header = Xml.child(record, oaiName('header'))
  const mods = path(record, [
    oaiName('metadata'),
    metsName('mets'),
    metsName('dmdSec'),
    metsName('mdWrap'),
    metsName('xmlData'),
  ])

  return {
    _tag: Option.exists(header, header => header.attributes['status'] === 'deleted') ? 'DeletedRecord' : 'Record',
    header: Option.getOrUndefined(
      Option.map(header, header => ({
        datestamp: Option.getOrUndefined(Option.map(Xml.child(header, oaiName('datestamp')), Xml.text)),
        setSpecs: Array.map(Xml.children(header, oaiName('setSpec')), Xml.text),
      })),
    ),
    metadata: Option.getOrUndefined(
      Option.map(mods, mods => ({
        title: Option.getOrUndefined(Option.map(path(mods, [modsName('titleInfo'), modsName('title')]), Xml.text)),
        names: Array.map(Xml.children(mods, modsName('name')), name => ({
          ...Record.getSomes({
            given: Option.map(namePart(name, 'given'), Xml.text),
            family: Option.map(namePart(name, 'family'), Xml.text),
          }),
          roles: Array.map(
            Array.flatMap(Xml.children(name, modsName('role')), Xml.children(modsName('roleTerm'))),
            Xml.text,
          ),
        })),
        ...Record.getSomes({
          abstract: Option.map(Xml.child(mods, modsName('abstract')), Xml.text),
          dateIssued: Option.map(path(mods, [modsName('originInfo'), modsName('dateIssued')]), Xml.text),
        }),
      })),
    ),
  }
}

const path = (element: Xml.Element, names: ReadonlyArray<string>): Option.Option<Xml.Element> =>
  Array.reduce(names, Option.some(element), (current, name) => Option.flatMap(current, Xml.child(name)))

const namePart = (name: Xml.Element, type: string): Option.Option<Xml.Element> =>
  Array.findFirst(Xml.children(name, modsName('namePart')), part => part.attributes['type'] === type)

const oaiName = (localName: string) => `{http://www.openarchives.org/OAI/2.0/}${localName}`

const metsName = (localName: string) => `{http://www.loc.gov/METS/}${localName}`

const modsName = (localName: string) => `{http://www.loc.gov/mods/v3}${localName}`
