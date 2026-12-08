import { BlogPostTitle, PageOfBlogPosts } from '../../src/CmsContent/index.ts'
import { html } from '../../src/html.ts'
import { DefaultLocale } from '../../src/locales/index.ts'
import { Slug } from '../../src/types/Slug.ts'
import { Instant } from '../../src/types/Temporal.ts'
import * as _ from '../../src/WebApp/WeeknotesPage/WeeknotesPage.ts'
import { expect, test } from '../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = _.createWeeknotesPage(
    new PageOfBlogPosts({
      currentPage: 1,
      totalPages: 3,
      blogPosts: [blogPost1, blogPost2, blogPost3, blogPost4, blogPost5],
    }),
    locale,
  )

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks on a middle page', async ({ showPage }) => {
  const response = _.createWeeknotesPage(
    new PageOfBlogPosts({
      currentPage: 2,
      totalPages: 3,
      blogPosts: [blogPost1, blogPost2, blogPost3, blogPost4, blogPost5],
    }),
    locale,
  )

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks on the last page', async ({ showPage }) => {
  const response = _.createWeeknotesPage(
    new PageOfBlogPosts({
      currentPage: 3,
      totalPages: 3,
      blogPosts: [blogPost1],
    }),
    locale,
  )

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

const locale = DefaultLocale

const blogPost1 = new BlogPostTitle({
  title: html`An interview with PREreview Champion Shitondo Yahila`,
  locale: 'en-US',
  slug: Slug('interview-prereview-champion-shitondo-yahila'),
  heroImage: {
    url: {
      avif: new URL('https://placehold.co/600x400/avif'),
      webp: new URL('https://placehold.co/600x400/webp'),
      default: new URL('https://placehold.co/600x400'),
    },
    width: 600,
    height: 400,
  },
  excerpt:
    'In this feature, Shitondo stresses out the importance of concentrating Open Science advocacy efforts in low-resource settings and educational institutions for a broader adoption of its principles and practices.',
  publishedAt: Instant.from('2026-09-10T00:00:00Z'),
})

const blogPost2 = new BlogPostTitle({
  title: html`PREreview platform news, 4 September 2026`,
  locale: 'en-US',
  slug: Slug('prereview-platform-news-4-september-2026'),
  heroImage: {
    url: {
      avif: new URL('https://placehold.co/500x400/avif'),
      webp: new URL('https://placehold.co/500x400/webp'),
      default: new URL('https://placehold.co/500x400'),
    },
    width: 500,
    height: 400,
  },
  excerpt:
    'We’re testing out an algorithm to suggest preprints for review based on your ORCID public profile. Take part in our second matchmaking experiment and help us with your valuable feedback!',
  publishedAt: Instant.from('2026-09-04T00:00:00Z'),
})

const blogPost3 = new BlogPostTitle({
  title: html`Register for PREreview's Review-a-thon`,
  locale: 'en-US',
  slug: Slug('register-for-review-a-thon'),
  heroImage: {
    url: {
      avif: new URL('https://placehold.co/500x500/avif'),
      webp: new URL('https://placehold.co/500x500/webp'),
      default: new URL('https://placehold.co/500x500'),
    },
    width: 500,
    height: 500,
  },
  publishedAt: Instant.from('2026-09-01T00:00:00Z'),
})

const blogPost4 = new BlogPostTitle({
  title: html`PREreview June 2026 Newsletter`,
  locale: 'en-US',
  slug: Slug('prereview-june-2026-newsletter'),
  publishedAt: Instant.from('2026-06-01T00:00:00Z'),
})

const blogPost5 = new BlogPostTitle({
  title: html`Strategic Plan Community Call: What we learned`,
  locale: 'en-US',
  slug: Slug('strategic-plan-community-call-what-we-learned'),
  excerpt:
    'For PREreview, community input is the most reliable compass. In February, we shared our strategic goals with you in a community call designed to listen deeply, learn together, and imagine what’s possible.',
  publishedAt: Instant.from('2026-02-01T00:00:00Z'),
})
