import { type Array, Data, Schema } from 'effect'
import type { LanguageCode } from 'iso-639-1'
import type { Html } from '../../html.ts'
import type { PartialDate } from '../../time.ts'
import type { Name, OrcidId } from '../../types/index.ts'
import { type DatasetId, DatasetIdFromString } from './DatasetId.ts'

export class Dataset extends Data.Class<{
  abstract?: {
    language: LanguageCode
    text: Html
  }
  authors: Array.NonEmptyReadonlyArray<{
    name: Name.Name
    orcid?: OrcidId.OrcidId
  }>
  id: DatasetId
  posted: PartialDate
  title: {
    language: LanguageCode
    text: Html
  }
  url: URL
}> {}

export class DatasetTitle extends Data.Class<{
  id: DatasetId
  language: LanguageCode
  title: Html
}> {
  static fromDataset = (dataset: Dataset) =>
    new DatasetTitle({
      id: dataset.id,
      language: dataset.title.language,
      title: dataset.title.text,
    })
}

export class NotADataset extends Data.TaggedError('NotADataset')<{ cause?: unknown; datasetId: DatasetId }> {}

export class DatasetIsNotFound extends Schema.TaggedError<DatasetIsNotFound>()('DatasetIsNotFound', {
  cause: Schema.optional(Schema.Defect()),
  datasetId: DatasetIdFromString,
}) {}

export class DatasetIsUnavailable extends Data.TaggedError('DatasetIsUnavailable')<{
  cause?: unknown
  datasetId: DatasetId
}> {}
