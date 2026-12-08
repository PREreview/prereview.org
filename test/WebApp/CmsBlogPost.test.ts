import { Effect, Layer } from 'effect'
import { BlogPostNotFound, CmsContent } from '../../src/CmsContent/index.ts'
import { Locale } from '../../src/Context.ts'
import { UnableToQuery } from '../../src/EventSourcing/Queries.ts'
import * as StatusCodes from '../../src/StatusCodes.ts'
import * as _ from '../../src/WebApp/CmsBlogPost.ts'
import * as fc from '../fc.ts'
import { describe, expect, it } from '../vitest.ts'

describe('CmsBlogPostPage', () => {
  it.effect.prop(
    'when the blog post is not found',
    [fc.supportedLocale(), fc.slug(), fc.option(fc.boolean(), { nil: undefined })],
    ([locale, slug, preview]) =>
      Effect.gen(function* () {
        const actual = yield* _.CmsBlogPostPage({ slug, preview }).pipe(
          Effect.provide(Layer.mock(CmsContent, { getBlogPost: () => new BlogPostNotFound({}) })),
        )

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.NotFound,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(Effect.provideService(Locale, locale)),
  )

  it.effect.prop(
    'when the blog post cannot be loaded',
    [fc.supportedLocale(), fc.slug(), fc.option(fc.boolean(), { nil: undefined })],
    ([locale, slug, preview]) =>
      Effect.gen(function* () {
        const actual = yield* _.CmsBlogPostPage({ slug, preview }).pipe(
          Effect.provide(Layer.mock(CmsContent, { getBlogPost: () => new UnableToQuery({}) })),
        )

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.ServiceUnavailable,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(Effect.provideService(Locale, locale)),
  )
})
