import { Data } from 'effect'

export class PageNotFound extends Data.TaggedError('PageNotFound')<{ cause?: unknown }> {}

export class BlogPostNotFound extends Data.TaggedError('BlogPostNotFound')<{ cause?: unknown }> {}
