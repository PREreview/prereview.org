import { Array, Effect, Option, pipe } from 'effect'
import { encode } from 'html-entities'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import type { Ktisis } from '../../../ExternalApis/index.ts'
import { sanitizeHtml } from '../../../html.ts'
import { Handle } from '../../../types/index.ts'
import { Name } from '../../../types/Name.ts'
import * as LanguageDetection from '../../LanguageDetection/index.ts'

export const DSpaceObjectToPreprint: (
  id: Preprints.KtisisPreprintId,
  object: Ktisis.DSpaceObject,
) => Effect.Effect<
  Preprints.Preprint | Preprints.WithdrawnPreprint,
  Preprints.NotAPreprint | Preprints.PreprintIsUnavailable,
  LanguageDetection.LanguageDetection
> = Effect.fn('Ktisis.dspaceObjectToPreprint')(function* (id, object) {
  if (object.type !== 'item') {
    return yield* new Preprints.NotAPreprint({ cause: { type: object.type } })
  }

  if (object.withdrawn) {
    const title = yield* Effect.option(getTitle(object))

    return Preprints.WithdrawnPreprint({ id, title: Option.getOrUndefined(title) })
  }

  const types = Array.map(object.metadata['dc.type'], ({ value }) => value)

  if (!Array.contains(types, 'preprint')) {
    return yield* new Preprints.NotAPreprint({ cause: { types } })
  }

  const authors = Array.map(object.metadata['dc.contributor.author'], ({ value }, index) => {
    const orcid = object.metadata['cris.virtual.orcid'][index]?.value

    return orcid === undefined || orcid === '#PLACEHOLDER_PARENT_METADATA_VALUE#'
      ? { name: toName(value) }
      : { name: toName(value), orcid }
  })

  if (!Array.isReadonlyArrayNonEmpty(authors)) {
    return yield* new Preprints.PreprintIsUnavailable({ cause: 'No authors' })
  }

  const posted = Array.head(object.metadata['dc.date.issued'])

  if (Option.isNone(posted)) {
    return yield* new Preprints.PreprintIsUnavailable({ cause: 'No date issued' })
  }

  return Preprints.Preprint({
    id,
    posted: posted.value.value,
    authors,
    title: yield* Effect.mapError(getTitle(object), cause => new Preprints.PreprintIsUnavailable({ cause })),
    abstract: yield* getAbstract(object),
    url: Handle.toUrl(id.value),
  })
})

// DSpace gives names as 'Family, Given'.
const toName = (value: string): Name => {
  const separator = value.indexOf(', ')

  return Name(separator === -1 ? value : `${value.slice(separator + 2)} ${value.slice(0, separator)}`)
}

const getTitle = Effect.fnUntraced(function* (item: Ktisis.Item) {
  const title = yield* Effect.fromOption(Array.head(item.metadata['dc.title']))
  const text = sanitizeHtml(title.value, { allowBlockLevel: false })
  const language = yield* LanguageDetection.detectLanguageFrom(['el', 'en'], text)

  return { language, text }
})

const getAbstract = Effect.fnUntraced(function* (item: Ktisis.Item) {
  const abstract = Array.head(item.metadata['dc.description.abstract'])

  if (Option.isNone(abstract)) {
    return
  }

  const text = sanitizeHtml(`<p>${encode(abstract.value.value).replaceAll(/\s*\n\n\s*/g, '</p>\n\n<p>')}</p>`)

  return yield* pipe(
    LanguageDetection.detectLanguageFrom(['el', 'en'], text),
    Effect.match({ onSuccess: language => ({ language, text }), onFailure: () => undefined }),
  )
})
