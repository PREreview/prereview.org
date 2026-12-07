import { Array, Option, String } from 'effect'
import type * as Preprints from '../../Domain/Preprints/index.ts'
import { plainText } from '../../html.ts'

const minLength = 20
// OpenAlex says the text "must not exceed 2000 characters", but it rejects exactly 2,000.
const maxLength = 1999

export const TextFromPreprint = (
  preprint: Pick<Preprints.Preprint, 'title' | 'abstract'>,
): Option.Option<{ title: string; abstract?: string }> => {
  const title = Array.fromIterable(plainText(preprint.title.text).toString().trim())
  const abstract = Array.fromIterable(
    typeof preprint.abstract === 'object' ? plainText(preprint.abstract.text).toString().trim() : '',
  )

  if (title.length + abstract.length < minLength) {
    return Option.none()
  }

  const shortenedTitle = Array.take(title, maxLength).join('')
  const shortenedAbstract = Array.take(abstract, maxLength - title.length).join('')

  if (String.isEmpty(shortenedAbstract)) {
    return Option.some({ title: shortenedTitle })
  }

  return Option.some({ title: shortenedTitle, abstract: shortenedAbstract })
}
