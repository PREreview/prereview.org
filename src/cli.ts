import { OpenRouterClient } from '@effect/ai-openrouter'
import { NodeClusterSocket, NodeHttpClient, NodeRuntime, NodeServices } from '@effect/platform-node'
import { PgClient } from '@effect/sql-pg'
import { Config, Effect, Layer, Option, pipe, Queue, Redacted } from 'effect'
import { ClusterWorkflowEngine, RunnerAddress } from 'effect/cluster'
import { RateLimiter } from 'effect/persistence'
import * as CachingHttpClient from './CachingHttpClient/index.ts'
import { Cli } from './Cli/index.ts'
import * as AuthorInvites from './Domain/AuthorInvites/index.ts'
import * as Clubs from './Domain/Clubs/index.ts'
import * as Comments from './Domain/Comments/index.ts'
import * as ContactEmailAddresses from './Domain/ContactEmailAddresses/index.ts'
import * as DatasetReviews from './Domain/DatasetReviews/index.ts'
import { SqlEventStore, StatefulQueries } from './Domain/Events/index.ts'
import * as PreprintReviews from './Domain/PreprintReviews/index.ts'
import * as Prereviewers from './Domain/Prereviewers/index.ts'
import * as ReviewRequest from './Domain/ReviewRequests/index.ts'
import { embeddingsLayer } from './Embeddings/index.ts'
import { SqlSensitiveDataStore } from './EventSourcing/index.ts'
import { Crossref, Datacite, JapanLinkCenter, Ktisis, OpenAlex, Orcid, Philsci, Zenodo } from './ExternalApis/index.ts'
import {
  DatasetData,
  Email,
  LanguageDetection,
  OpenAlexWorks,
  OrcidRecords,
  PreprintData,
} from './ExternalInteractions/index.ts'
import * as FeatureFlags from './FeatureFlags.ts'
import * as LoggingHttpClient from './LoggingHttpClient.ts'
import * as LoggingWorkflowEngine from './LoggingWorkflowEngine.ts'
import * as OrcidTokens from './OrcidTokens.ts'
import { PublicUrl } from './public-url.ts'
import * as Redis from './Redis.ts'
import * as RequestCollapsingHttpClient from './RequestCollapsingHttpClient.ts'
import { Uuid } from './types/index.ts'

const ClusterLayer = Layer.unwrap(
  Effect.map(
    Config.withDefault(
      Config.all({ runnerIp: Config.String('FLY_PRIVATE_IP'), listenHost: Config.succeed('fly-local-6pn') }),
      { runnerIp: 'localhost', listenHost: 'localhost' },
    ),
    ({ runnerIp, listenHost }) =>
      NodeClusterSocket.layer({
        clientOnly: true,
        shardingConfig: {
          runnerAddress: Option.some(RunnerAddress.make(runnerIp, 34431)),
          runnerListenAddress: Option.some(RunnerAddress.make(listenHost, 34431)),
          shardLockDisableAdvisory: true,
        },
      }),
  ),
)

pipe(
  Cli(process.argv.slice(2)),
  Effect.provide(
    pipe(
      Layer.effectDiscard(StatefulQueries.replay),
      Layer.provideMerge(AuthorInvites.authorInvitesLayer),
      Layer.provideMerge(Comments.layer),
      Layer.provideMerge(PreprintReviews.layer),
      Layer.provideMerge(ReviewRequest.layer),
      Layer.provideMerge(DatasetReviews.queriesLayer),
      Layer.provideMerge(
        Layer.mergeAll(
          DatasetReviews.commandsLayer,
          OpenAlexWorks.layer,
          Prereviewers.layer,
          embeddingsLayer,
          Layer.provide(LoggingWorkflowEngine.layer, ClusterWorkflowEngine.layer),
        ),
      ),
      Layer.provideMerge(Layer.mergeAll(DatasetData.layer, PreprintData.layer)),
      Layer.provide([ContactEmailAddresses.layer, ClusterLayer]),
      Layer.provideMerge(Clubs.layer),
      Layer.provide([
        Clubs.layerDefaultClubs,
        LanguageDetection.layerCld,
        OrcidRecords.layer,
        Layer.mock(Email.Email, {}),
        Layer.effect(PublicUrl, Config.URL('PUBLIC_URL')),
        Layer.provide(PreprintReviews.FormStore.layer, Redis.layerPersistenceFromDataStore),
      ]),
      Layer.provide([
        pipe(
          Crossref.layer,
          Layer.provide(Layer.fresh(RequestCollapsingHttpClient.layer)),
          Layer.provide(CachingHttpClient.layer({ timeToStale: '1 day', requestTimeout: '10 seconds' })),
          Layer.provide(Crossref.layerRateLimitedHttpClient),
        ),
        pipe(
          Datacite.layer,
          Layer.provide(Layer.fresh(RequestCollapsingHttpClient.layer)),
          Layer.provide(
            CachingHttpClient.layer({
              timeToStale: '1 day',
              requestTimeout: '10 seconds',
              timeToStaleWhenNotFound: '1 hour',
            }),
          ),
          Layer.provide(Datacite.layerRateLimitedHttpClient),
        ),
        Layer.provide(JapanLinkCenter.layer, CachingHttpClient.layer({ timeToStale: '1 day' })),
        Layer.provide(
          Ktisis.layer,
          CachingHttpClient.layer({ timeToStale: '1 day', timeToStaleWhenRedirected: '1 day' }),
        ),
        pipe(
          OpenAlex.layer,
          Layer.provide(CachingHttpClient.layer({ timeToStale: '10 minutes' })),
          Layer.provide(OpenAlex.layerRateLimitedHttpClient),
        ),
        pipe(
          Orcid.layer,
          Layer.provide(Layer.fresh(RequestCollapsingHttpClient.layer)),
          Layer.provide(CachingHttpClient.layer({ timeToStale: '1 day', requestTimeout: '10 seconds' })),
          Layer.provide(Orcid.layerRateLimitedHttpClient),
        ),
        Layer.provide(Philsci.layer, CachingHttpClient.layer({ timeToStale: '1 day' })),
        OpenRouterClient.layerConfig({ apiKey: Config.Redacted('OPENROUTER_API_KEY') }),
      ]),
      Layer.provide([
        Layer.effect(CachingHttpClient.RevalidationQueue, Effect.tap(Queue.dropping(1), Queue.shutdown)), // The CLI doesn't run the revalidation worker, so drop revalidation requests
        Layer.provide(RateLimiter.layer, RateLimiter.layerStoreMemory),
        Layer.provide(
          CachingHttpClient.layerPersistedToRedis,
          Redis.layerHttpCacheConfig(
            Config.all({
              primaryUri: Redis.httpCacheRedisUri.pipe(Config.map(Redacted.make)),
              readonlyFallbackUri: pipe(
                Config.URL('HTTP_CACHE_READONLY_FALLBACK_REDIS_URI'),
                Config.orElse(() => Redis.httpCacheRedisUri),
              ).pipe(Config.map(Redacted.make)),
            }),
          ),
        ),
      ]),
      Layer.provideMerge(Layer.provide(OrcidTokens.layer, Redis.layerPersistenceFromDataStore)),
      Layer.provideMerge(
        Layer.mergeAll(
          SqlEventStore.layer,
          Redis.layerDataStoreConfig(Config.URL('REDIS_URI').pipe(Config.map(Redacted.make))),
        ),
      ),
      Layer.provide([SqlSensitiveDataStore.layer, LoggingHttpClient.layer]),
      Layer.provideMerge(StatefulQueries.layer),
      Layer.provide([
        FeatureFlags.layerDefaults,
        NodeHttpClient.layerNodeHttp,
        OpenAlex.layerApiConfig({ key: Config.Redacted('OPENALEX_API_KEY') }),
        Layer.effect(
          Orcid.OrcidApi,
          Config.all({
            origin: Config.withDefault(Config.URL('ORCID_API_URL'), new URL('https://pub.orcid.org/')),
            token: Config.option(Config.Redacted('ORCID_API_READ_PUBLIC_TOKEN')),
          }),
        ),
        Layer.effect(
          Zenodo.ZenodoApi,
          Config.all({ key: Config.Redacted('ZENODO_API_KEY'), origin: Config.URL('ZENODO_URL') }),
        ),
        PgClient.layerConfig({
          url: Config.Redacted('POSTGRES_URL'),
          acquireTimeout: Config.succeed('5 seconds'),
          keepAlive: Config.succeed('30 seconds'),
        }),
      ]),
      Layer.provideMerge(Layer.mergeAll(NodeServices.layer, Uuid.layer)),
    ),
  ),
  NodeRuntime.runMain,
)
