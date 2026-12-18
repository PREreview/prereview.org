import { Context, Effect, Layer } from 'effect'
import type { Locale } from '../Context.ts'
import type { Queries } from '../Domain/Events/index.ts'
import { ContentfulPages } from '../ExternalInteractions/ContentfulPages/index.ts'
import type { Slug } from '../types/Slug.ts'
import type { BlogPostNotFound, PageNotFound } from './Errors.ts'
import { Page, type BlogPost, type PageOfBlogPosts } from './Types.ts'

export class CmsContent extends Context.Service<
  CmsContent,
  {
    getPage: (slug: Slug, preview?: boolean) => Effect.Effect<Page, Queries.UnableToQuery, Locale>
    getBlogPost: (
      slug: Slug,
      preview?: boolean,
    ) => Effect.Effect<BlogPost, Queries.UnableToQuery | BlogPostNotFound, Locale>
    getPageOfBlogPosts: (
      channel: 'blog' | 'newsletter' | 'weeknote',
      page: number,
    ) => Effect.Effect<PageOfBlogPosts, Queries.UnableToQuery | PageNotFound, Locale>
    getPageOfBlogPostsForTag: (
      tag: 'champions-program',
      page: number,
    ) => Effect.Effect<PageOfBlogPosts, Queries.UnableToQuery | PageNotFound, Locale>
  }
>()('CmsContent') {
  static readonly layer = Layer.effect(
    this,
    Effect.gen(function* () {
      const contentfulPages = yield* ContentfulPages

      return {
        getPage: (slug, preview) => Effect.map(contentfulPages.getPage(slug, preview), page => new Page(page)),
        getBlogPost: contentfulPages.getBlogPost,
        getPageOfBlogPosts: contentfulPages.getPageOfBlogPosts,
        getPageOfBlogPostsForTag: contentfulPages.getPageOfBlogPostsForTag,
      }
    }),
  )
}
