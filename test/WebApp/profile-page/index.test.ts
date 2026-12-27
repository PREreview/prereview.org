import { Effect, Layer } from 'effect'
import { format } from 'fp-ts-routing'
import * as TE from 'fp-ts/lib/TaskEither.js'
import { Clubs } from '../../../src/Domain/Clubs/index.ts'
import {
  PseudonymHasBeenReplaced,
  PseudonymInUse,
  PseudonymNotInUse,
} from '../../../src/Domain/Prereviewers/IsPseudonymInUse.ts'
import { Prereviewers } from '../../../src/Domain/Prereviewers/index.ts'
import * as Prereviews from '../../../src/Domain/Prereviews/index.ts'
import { EffectToFpts } from '../../../src/RefactoringUtilities/index.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import * as _ from '../../../src/WebApp/profile-page/index.ts'
import { plainText } from '../../../src/html.ts'
import { profileMatch } from '../../../src/routes.ts'
import { ProfileId } from '../../../src/types/index.ts'
import * as fc from '../../fc.ts'
import { shouldNotBeCalled } from '../../should-not-be-called.ts'
import { describe, expect, it, vi } from '../../vitest.ts'

describe('profile', () => {
  describe('with an ORCID iD', () => {
    describe('when the ORCID iD is registered', () => {
      it.effect.prop(
        'when the data can be loaded',
        [
          fc.supportedLocale(),
          fc.orcidProfileId(),
          fc.url(),
          fc.option(fc.name(), { nil: undefined }),
          fc.array(
            fc.oneof(
              fc
                .record({
                  id: fc.integer(),
                  reviewers: fc.record({
                    named: fc.nonEmptyArray(fc.name()),
                    anonymous: fc.integer({ min: 0 }),
                  }),
                  published: fc.plainDate(),
                  fields: fc.array(fc.fieldId()),
                  subfields: fc.array(fc.subfieldId()),
                  preprint: fc.availablePreprint(),
                })
                .map(args => new Prereviews.RecentPreprintPrereview(args)),
              fc
                .record({
                  id: fc.uuid(),
                  doi: fc.doi(),
                  author: fc.persona(),
                  otherAuthors: fc.array(fc.persona()),
                  anonymousAuthors: fc.integer({ min: 0 }),
                  published: fc.plainDate(),
                  dataset: fc.datasetTitle(),
                })
                .map(args => new Prereviews.RecentDatasetPrereview(args)),
            ),
          ),
          fc.either(fc.constant('not-found'), fc.careerStage()),
          fc.either(fc.constant('not-found'), fc.researchInterests()),
          fc.either(fc.constant('not-found'), fc.location()),
          fc.either(fc.constant('not-found'), fc.languages()),
          fc.either(fc.constant('not-found'), fc.slackUser()),
          fc.either(fc.constant('not-found'), fc.isOpenForRequests()),
          fc.array(fc.clubName()),
        ],
        ([
          locale,
          profile,
          avatar,
          name,
          prereviews,
          careerStage,
          researchInterests,
          location,
          languages,
          slackUser,
          openForRequests,
          clubs,
        ]) =>
          Effect.gen(function* () {
            const getAvatar = vi.fn<_.Env['getAvatar']>(() => TE.of(avatar))
            const getName = vi.fn<_.Env['getName']>(() => TE.of(name))
            const getPrereviews = vi.fn<_.Env['getPrereviews']>(() => TE.of(prereviews))
            const getCareerStage = vi.fn<_.Env['getCareerStage']>(() => TE.fromEither(EffectToFpts.either(careerStage)))
            const getResearchInterests = vi.fn<_.Env['getResearchInterests']>(() =>
              TE.fromEither(EffectToFpts.either(researchInterests)),
            )
            const getLocation = vi.fn<_.Env['getLocation']>(() => TE.fromEither(EffectToFpts.either(location)))
            const getLanguages = vi.fn<_.Env['getLanguages']>(() => TE.fromEither(EffectToFpts.either(languages)))
            const getSlackUser = vi.fn<_.Env['getSlackUser']>(() => TE.fromEither(EffectToFpts.either(slackUser)))
            const isOpenForRequests = vi.fn<_.Env['isOpenForRequests']>(() =>
              TE.fromEither(EffectToFpts.either(openForRequests)),
            )
            const runtime = yield* Effect.context<Clubs | Prereviewers>()

            const actual = yield* Effect.promise(
              _.profile({ locale, profile })({
                getAvatar,
                getCareerStage,
                getLanguages,
                getLocation,
                getName,
                getPrereviews,
                getResearchInterests,
                getSlackUser,
                isOpenForRequests,
                runtime,
              }),
            )

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              canonical: format(profileMatch.formatter, { profile }),
              status: StatusCodes.OK,
              title: expect.plainTextContaining(name !== undefined ? plainText(name).toString() : profile.orcid),
              main: expect.htmlContaining(profile.orcid),
              skipToLabel: 'main',
              js: [],
            })
            expect(getAvatar).toHaveBeenCalledWith(profile.orcid)
            expect(getCareerStage).toHaveBeenCalledWith(profile.orcid)
            expect(getLanguages).toHaveBeenCalledWith(profile.orcid)
            expect(getLocation).toHaveBeenCalledWith(profile.orcid)
            expect(getName).toHaveBeenCalledWith(profile.orcid)
            expect(getPrereviews).toHaveBeenCalledWith(profile)
            expect(getResearchInterests).toHaveBeenCalledWith(profile.orcid)
            expect(getSlackUser).toHaveBeenCalledWith(profile.orcid)
            expect(isOpenForRequests).toHaveBeenCalledWith(profile.orcid)
          }).pipe(
            Effect.provide([
              Layer.mock(Clubs, { getClubsThatAPrereviewerLeads: () => Effect.succeed(clubs) }),
              Layer.mock(Prereviewers, { isRegistered: () => Effect.succeed(true) }),
            ]),
          ),
      )

      it.effect.prop(
        "when the name can't be found",
        [
          fc.supportedLocale(),
          fc.orcidProfileId(),
          fc.url(),
          fc.array(
            fc.oneof(
              fc
                .record({
                  id: fc.integer(),
                  reviewers: fc.record({
                    named: fc.nonEmptyArray(fc.name()),
                    anonymous: fc.integer({ min: 0 }),
                  }),
                  published: fc.plainDate(),
                  fields: fc.array(fc.fieldId()),
                  subfields: fc.array(fc.subfieldId()),
                  preprint: fc.availablePreprint(),
                })
                .map(args => new Prereviews.RecentPreprintPrereview(args)),
              fc
                .record({
                  id: fc.uuid(),
                  doi: fc.doi(),
                  author: fc.persona(),
                  otherAuthors: fc.array(fc.persona()),
                  anonymousAuthors: fc.integer({ min: 0 }),
                  published: fc.plainDate(),
                  dataset: fc.datasetTitle(),
                })
                .map(args => new Prereviews.RecentDatasetPrereview(args)),
            ),
          ),
          fc.array(fc.clubName()),
        ],
        ([locale, profile, avatar, prereviews, clubs]) =>
          Effect.gen(function* () {
            const runtime = yield* Effect.context<Clubs | Prereviewers>()

            const actual = yield* Effect.promise(
              _.profile({ locale, profile })({
                getAvatar: () => TE.of(avatar),
                getCareerStage: () => TE.left('not-found'),
                getLanguages: () => TE.left('not-found'),
                getLocation: () => TE.left('not-found'),
                getName: () => TE.left('not-found'),
                getPrereviews: () => TE.of(prereviews),
                getResearchInterests: () => TE.left('not-found'),
                getSlackUser: () => TE.left('not-found'),
                isOpenForRequests: () => TE.left('not-found'),
                runtime,
              }),
            )

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              status: StatusCodes.NotFound,
              title: expect.anything(),
              main: expect.anything(),
              skipToLabel: 'main',
              js: [],
            })
          }).pipe(
            Effect.provide([
              Layer.mock(Clubs, { getClubsThatAPrereviewerLeads: () => Effect.succeed(clubs) }),
              Layer.mock(Prereviewers, { isRegistered: () => Effect.succeed(true) }),
            ]),
          ),
      )

      it.effect.prop(
        'when the name is unavailable',
        [
          fc.supportedLocale(),
          fc.orcidProfileId(),
          fc.url(),
          fc.array(
            fc.oneof(
              fc
                .record({
                  id: fc.integer(),
                  reviewers: fc.record({
                    named: fc.nonEmptyArray(fc.name()),
                    anonymous: fc.integer({ min: 0 }),
                  }),
                  published: fc.plainDate(),
                  fields: fc.array(fc.fieldId()),
                  subfields: fc.array(fc.subfieldId()),
                  preprint: fc.availablePreprint(),
                })
                .map(args => new Prereviews.RecentPreprintPrereview(args)),
              fc
                .record({
                  id: fc.uuid(),
                  doi: fc.doi(),
                  author: fc.persona(),
                  otherAuthors: fc.array(fc.persona()),
                  anonymousAuthors: fc.integer({ min: 0 }),
                  published: fc.plainDate(),
                  dataset: fc.datasetTitle(),
                })
                .map(args => new Prereviews.RecentDatasetPrereview(args)),
            ),
          ),
          fc.array(fc.clubName()),
        ],
        ([locale, profile, avatar, prereviews, clubs]) =>
          Effect.gen(function* () {
            const runtime = yield* Effect.context<Clubs | Prereviewers>()

            const actual = yield* Effect.promise(
              _.profile({ locale, profile })({
                getAvatar: () => TE.of(avatar),
                getCareerStage: () => TE.left('not-found'),
                getLanguages: () => TE.left('not-found'),
                getLocation: () => TE.left('not-found'),
                getName: () => TE.left('unavailable'),
                getPrereviews: () => TE.of(prereviews),
                getResearchInterests: () => TE.left('not-found'),
                getSlackUser: () => TE.left('not-found'),
                isOpenForRequests: () => TE.left('not-found'),
                runtime,
              }),
            )

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              status: StatusCodes.ServiceUnavailable,
              title: expect.anything(),
              main: expect.anything(),
              skipToLabel: 'main',
              js: [],
            })
          }).pipe(
            Effect.provide([
              Layer.mock(Clubs, { getClubsThatAPrereviewerLeads: () => Effect.succeed(clubs) }),
              Layer.mock(Prereviewers, { isRegistered: () => Effect.succeed(true) }),
            ]),
          ),
      )

      it.effect.prop(
        "when the avatar can't be found",
        [
          fc.supportedLocale(),
          fc.orcidProfileId(),
          fc.option(fc.name(), { nil: undefined }),
          fc.array(
            fc.oneof(
              fc
                .record({
                  id: fc.integer(),
                  reviewers: fc.record({
                    named: fc.nonEmptyArray(fc.name()),
                    anonymous: fc.integer({ min: 0 }),
                  }),
                  published: fc.plainDate(),
                  fields: fc.array(fc.fieldId()),
                  subfields: fc.array(fc.subfieldId()),
                  preprint: fc.availablePreprint(),
                })
                .map(args => new Prereviews.RecentPreprintPrereview(args)),
              fc
                .record({
                  id: fc.uuid(),
                  doi: fc.doi(),
                  author: fc.persona(),
                  otherAuthors: fc.array(fc.persona()),
                  anonymousAuthors: fc.integer({ min: 0 }),
                  published: fc.plainDate(),
                  dataset: fc.datasetTitle(),
                })
                .map(args => new Prereviews.RecentDatasetPrereview(args)),
            ),
          ),
          fc.array(fc.clubName()),
        ],
        ([locale, profile, name, prereviews, clubs]) =>
          Effect.gen(function* () {
            const runtime = yield* Effect.context<Clubs | Prereviewers>()

            const actual = yield* Effect.promise(
              _.profile({ locale, profile })({
                getAvatar: () => TE.left('not-found'),
                getCareerStage: () => TE.left('not-found'),
                getLanguages: () => TE.left('not-found'),
                getLocation: () => TE.left('not-found'),
                getName: () => TE.of(name),
                getPrereviews: () => TE.of(prereviews),
                getResearchInterests: () => TE.left('not-found'),
                getSlackUser: () => TE.left('not-found'),
                isOpenForRequests: () => TE.left('not-found'),
                runtime,
              }),
            )

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              canonical: format(profileMatch.formatter, { profile }),
              status: StatusCodes.OK,
              title: expect.plainTextContaining(name !== undefined ? plainText(name).toString() : profile.orcid),
              main: expect.htmlContaining(profile.orcid),
              skipToLabel: 'main',
              js: [],
            })
          }).pipe(
            Effect.provide([
              Layer.mock(Clubs, { getClubsThatAPrereviewerLeads: () => Effect.succeed(clubs) }),
              Layer.mock(Prereviewers, { isRegistered: () => Effect.succeed(true) }),
            ]),
          ),
      )

      it.effect.prop(
        'when the avatar is unavailable',
        [
          fc.supportedLocale(),
          fc.orcidProfileId(),
          fc.option(fc.name(), { nil: undefined }),
          fc.array(
            fc.oneof(
              fc
                .record({
                  id: fc.integer(),
                  reviewers: fc.record({
                    named: fc.nonEmptyArray(fc.name()),
                    anonymous: fc.integer({ min: 0 }),
                  }),
                  published: fc.plainDate(),
                  fields: fc.array(fc.fieldId()),
                  subfields: fc.array(fc.subfieldId()),
                  preprint: fc.availablePreprint(),
                })
                .map(args => new Prereviews.RecentPreprintPrereview(args)),
              fc
                .record({
                  id: fc.uuid(),
                  doi: fc.doi(),
                  author: fc.persona(),
                  otherAuthors: fc.array(fc.persona()),
                  anonymousAuthors: fc.integer({ min: 0 }),
                  published: fc.plainDate(),
                  dataset: fc.datasetTitle(),
                })
                .map(args => new Prereviews.RecentDatasetPrereview(args)),
            ),
          ),
          fc.array(fc.clubName()),
        ],
        ([locale, profile, name, prereviews, clubs]) =>
          Effect.gen(function* () {
            const runtime = yield* Effect.context<Clubs | Prereviewers>()

            const actual = yield* Effect.promise(
              _.profile({ locale, profile })({
                getAvatar: () => TE.left('unavailable'),
                getCareerStage: () => TE.left('not-found'),
                getLanguages: () => TE.left('not-found'),
                getLocation: () => TE.left('not-found'),
                getName: () => TE.of(name),
                getPrereviews: () => TE.of(prereviews),
                getResearchInterests: () => TE.left('not-found'),
                getSlackUser: () => TE.left('not-found'),
                isOpenForRequests: () => TE.left('not-found'),
                runtime,
              }),
            )

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              status: StatusCodes.ServiceUnavailable,
              title: expect.anything(),
              main: expect.anything(),
              skipToLabel: 'main',
              js: [],
            })
          }).pipe(
            Effect.provide([
              Layer.mock(Clubs, { getClubsThatAPrereviewerLeads: () => Effect.succeed(clubs) }),
              Layer.mock(Prereviewers, { isRegistered: () => Effect.succeed(true) }),
            ]),
          ),
      )

      it.effect.prop(
        'when the career stage is unavailable',
        [
          fc.supportedLocale(),
          fc.orcidProfileId(),
          fc.option(fc.name(), { nil: undefined }),
          fc.array(
            fc.oneof(
              fc
                .record({
                  id: fc.integer(),
                  reviewers: fc.record({
                    named: fc.nonEmptyArray(fc.name()),
                    anonymous: fc.integer({ min: 0 }),
                  }),
                  published: fc.plainDate(),
                  fields: fc.array(fc.fieldId()),
                  subfields: fc.array(fc.subfieldId()),
                  preprint: fc.availablePreprint(),
                })
                .map(args => new Prereviews.RecentPreprintPrereview(args)),
              fc
                .record({
                  id: fc.uuid(),
                  doi: fc.doi(),
                  author: fc.persona(),
                  otherAuthors: fc.array(fc.persona()),
                  anonymousAuthors: fc.integer({ min: 0 }),
                  published: fc.plainDate(),
                  dataset: fc.datasetTitle(),
                })
                .map(args => new Prereviews.RecentDatasetPrereview(args)),
            ),
          ),
          fc.array(fc.clubName()),
        ],
        ([locale, profile, name, prereviews, clubs]) =>
          Effect.gen(function* () {
            const runtime = yield* Effect.context<Clubs | Prereviewers>()

            const actual = yield* Effect.promise(
              _.profile({ locale, profile })({
                getAvatar: () => TE.left('not-found'),
                getCareerStage: () => TE.left('unavailable'),
                getLanguages: () => TE.left('not-found'),
                getLocation: () => TE.left('not-found'),
                getName: () => TE.of(name),
                getPrereviews: () => TE.of(prereviews),
                getResearchInterests: () => TE.left('not-found'),
                getSlackUser: () => TE.left('not-found'),
                isOpenForRequests: () => TE.left('not-found'),
                runtime,
              }),
            )

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              status: StatusCodes.ServiceUnavailable,
              title: expect.anything(),
              main: expect.anything(),
              skipToLabel: 'main',
              js: [],
            })
          }).pipe(
            Effect.provide([
              Layer.mock(Clubs, { getClubsThatAPrereviewerLeads: () => Effect.succeed(clubs) }),
              Layer.mock(Prereviewers, { isRegistered: () => Effect.succeed(true) }),
            ]),
          ),
      )

      it.effect.prop(
        'when the research interests are unavailable',
        [
          fc.supportedLocale(),
          fc.orcidProfileId(),
          fc.option(fc.name(), { nil: undefined }),
          fc.array(
            fc.oneof(
              fc
                .record({
                  id: fc.integer(),
                  reviewers: fc.record({
                    named: fc.nonEmptyArray(fc.name()),
                    anonymous: fc.integer({ min: 0 }),
                  }),
                  published: fc.plainDate(),
                  fields: fc.array(fc.fieldId()),
                  subfields: fc.array(fc.subfieldId()),
                  preprint: fc.availablePreprint(),
                })
                .map(args => new Prereviews.RecentPreprintPrereview(args)),
              fc
                .record({
                  id: fc.uuid(),
                  doi: fc.doi(),
                  author: fc.persona(),
                  otherAuthors: fc.array(fc.persona()),
                  anonymousAuthors: fc.integer({ min: 0 }),
                  published: fc.plainDate(),
                  dataset: fc.datasetTitle(),
                })
                .map(args => new Prereviews.RecentDatasetPrereview(args)),
            ),
          ),
          fc.array(fc.clubName()),
        ],
        ([locale, profile, name, prereviews, clubs]) =>
          Effect.gen(function* () {
            const runtime = yield* Effect.context<Clubs | Prereviewers>()

            const actual = yield* Effect.promise(
              _.profile({ locale, profile })({
                getAvatar: () => TE.left('not-found'),
                getCareerStage: () => TE.left('not-found'),
                getLanguages: () => TE.left('not-found'),
                getLocation: () => TE.left('not-found'),
                getName: () => TE.of(name),
                getPrereviews: () => TE.of(prereviews),
                getResearchInterests: () => TE.left('unavailable'),
                getSlackUser: () => TE.left('not-found'),
                isOpenForRequests: () => TE.left('not-found'),
                runtime,
              }),
            )

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              status: StatusCodes.ServiceUnavailable,
              title: expect.anything(),
              main: expect.anything(),
              skipToLabel: 'main',
              js: [],
            })
          }).pipe(
            Effect.provide([
              Layer.mock(Clubs, { getClubsThatAPrereviewerLeads: () => Effect.succeed(clubs) }),
              Layer.mock(Prereviewers, { isRegistered: () => Effect.succeed(true) }),
            ]),
          ),
      )

      it.effect.prop(
        'when the location is unavailable',
        [
          fc.supportedLocale(),
          fc.orcidProfileId(),
          fc.option(fc.name(), { nil: undefined }),
          fc.array(
            fc.oneof(
              fc
                .record({
                  id: fc.integer(),
                  reviewers: fc.record({
                    named: fc.nonEmptyArray(fc.name()),
                    anonymous: fc.integer({ min: 0 }),
                  }),
                  published: fc.plainDate(),
                  fields: fc.array(fc.fieldId()),
                  subfields: fc.array(fc.subfieldId()),
                  preprint: fc.availablePreprint(),
                })
                .map(args => new Prereviews.RecentPreprintPrereview(args)),
              fc
                .record({
                  id: fc.uuid(),
                  doi: fc.doi(),
                  author: fc.persona(),
                  otherAuthors: fc.array(fc.persona()),
                  anonymousAuthors: fc.integer({ min: 0 }),
                  published: fc.plainDate(),
                  dataset: fc.datasetTitle(),
                })
                .map(args => new Prereviews.RecentDatasetPrereview(args)),
            ),
          ),
          fc.array(fc.clubName()),
        ],
        ([locale, profile, name, prereviews, clubs]) =>
          Effect.gen(function* () {
            const runtime = yield* Effect.context<Clubs | Prereviewers>()

            const actual = yield* Effect.promise(
              _.profile({ locale, profile })({
                getAvatar: () => TE.left('not-found'),
                getCareerStage: () => TE.left('not-found'),
                getLanguages: () => TE.left('not-found'),
                getLocation: () => TE.left('unavailable'),
                getName: () => TE.of(name),
                getPrereviews: () => TE.of(prereviews),
                getResearchInterests: () => TE.left('not-found'),
                getSlackUser: () => TE.left('not-found'),
                isOpenForRequests: () => TE.left('not-found'),
                runtime,
              }),
            )

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              status: StatusCodes.ServiceUnavailable,
              title: expect.anything(),
              main: expect.anything(),
              skipToLabel: 'main',
              js: [],
            })
          }).pipe(
            Effect.provide([
              Layer.mock(Clubs, { getClubsThatAPrereviewerLeads: () => Effect.succeed(clubs) }),
              Layer.mock(Prereviewers, { isRegistered: () => Effect.succeed(true) }),
            ]),
          ),
      )

      it.effect.prop(
        'when languages are unavailable',
        [
          fc.supportedLocale(),
          fc.orcidProfileId(),
          fc.option(fc.name(), { nil: undefined }),
          fc.array(
            fc.oneof(
              fc
                .record({
                  id: fc.integer(),
                  reviewers: fc.record({
                    named: fc.nonEmptyArray(fc.name()),
                    anonymous: fc.integer({ min: 0 }),
                  }),
                  published: fc.plainDate(),
                  fields: fc.array(fc.fieldId()),
                  subfields: fc.array(fc.subfieldId()),
                  preprint: fc.availablePreprint(),
                })
                .map(args => new Prereviews.RecentPreprintPrereview(args)),
              fc
                .record({
                  id: fc.uuid(),
                  doi: fc.doi(),
                  author: fc.persona(),
                  otherAuthors: fc.array(fc.persona()),
                  anonymousAuthors: fc.integer({ min: 0 }),
                  published: fc.plainDate(),
                  dataset: fc.datasetTitle(),
                })
                .map(args => new Prereviews.RecentDatasetPrereview(args)),
            ),
          ),
          fc.array(fc.clubName()),
        ],
        ([locale, profile, name, prereviews, clubs]) =>
          Effect.gen(function* () {
            const runtime = yield* Effect.context<Clubs | Prereviewers>()

            const actual = yield* Effect.promise(
              _.profile({ locale, profile })({
                getAvatar: () => TE.left('not-found'),
                getCareerStage: () => TE.left('not-found'),
                getLanguages: () => TE.left('unavailable'),
                getLocation: () => TE.left('not-found'),
                getName: () => TE.of(name),
                getPrereviews: () => TE.of(prereviews),
                getResearchInterests: () => TE.left('not-found'),
                getSlackUser: () => TE.left('not-found'),
                isOpenForRequests: () => TE.left('not-found'),
                runtime,
              }),
            )

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              status: StatusCodes.ServiceUnavailable,
              title: expect.anything(),
              main: expect.anything(),
              skipToLabel: 'main',
              js: [],
            })
          }).pipe(
            Effect.provide([
              Layer.mock(Clubs, { getClubsThatAPrereviewerLeads: () => Effect.succeed(clubs) }),
              Layer.mock(Prereviewers, { isRegistered: () => Effect.succeed(true) }),
            ]),
          ),
      )

      it.effect.prop(
        'when the Slack user is unavailable',
        [
          fc.supportedLocale(),
          fc.orcidProfileId(),
          fc.option(fc.name(), { nil: undefined }),
          fc.array(
            fc.oneof(
              fc
                .record({
                  id: fc.integer(),
                  reviewers: fc.record({
                    named: fc.nonEmptyArray(fc.name()),
                    anonymous: fc.integer({ min: 0 }),
                  }),
                  published: fc.plainDate(),
                  fields: fc.array(fc.fieldId()),
                  subfields: fc.array(fc.subfieldId()),
                  preprint: fc.availablePreprint(),
                })
                .map(args => new Prereviews.RecentPreprintPrereview(args)),
              fc
                .record({
                  id: fc.uuid(),
                  doi: fc.doi(),
                  author: fc.persona(),
                  otherAuthors: fc.array(fc.persona()),
                  anonymousAuthors: fc.integer({ min: 0 }),
                  published: fc.plainDate(),
                  dataset: fc.datasetTitle(),
                })
                .map(args => new Prereviews.RecentDatasetPrereview(args)),
            ),
          ),
          fc.array(fc.clubName()),
        ],
        ([locale, profile, name, prereviews, clubs]) =>
          Effect.gen(function* () {
            const runtime = yield* Effect.context<Clubs | Prereviewers>()

            const actual = yield* Effect.promise(
              _.profile({ locale, profile })({
                getAvatar: () => TE.left('not-found'),
                getCareerStage: () => TE.left('not-found'),
                getLanguages: () => TE.left('not-found'),
                getLocation: () => TE.left('not-found'),
                getName: () => TE.of(name),
                getPrereviews: () => TE.of(prereviews),
                getResearchInterests: () => TE.left('not-found'),
                getSlackUser: () => TE.left('unavailable'),
                isOpenForRequests: () => TE.left('not-found'),
                runtime,
              }),
            )

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              status: StatusCodes.ServiceUnavailable,
              title: expect.anything(),
              main: expect.anything(),
              skipToLabel: 'main',
              js: [],
            })
          }).pipe(
            Effect.provide([
              Layer.mock(Clubs, { getClubsThatAPrereviewerLeads: () => Effect.succeed(clubs) }),
              Layer.mock(Prereviewers, { isRegistered: () => Effect.succeed(true) }),
            ]),
          ),
      )

      it.effect.prop(
        'when being open for requests is unavailable',
        [
          fc.supportedLocale(),
          fc.orcidProfileId(),
          fc.option(fc.name(), { nil: undefined }),
          fc.array(
            fc.oneof(
              fc
                .record({
                  id: fc.integer(),
                  reviewers: fc.record({
                    named: fc.nonEmptyArray(fc.name()),
                    anonymous: fc.integer({ min: 0 }),
                  }),
                  published: fc.plainDate(),
                  fields: fc.array(fc.fieldId()),
                  subfields: fc.array(fc.subfieldId()),
                  preprint: fc.availablePreprint(),
                })
                .map(args => new Prereviews.RecentPreprintPrereview(args)),
              fc
                .record({
                  id: fc.uuid(),
                  doi: fc.doi(),
                  author: fc.persona(),
                  otherAuthors: fc.array(fc.persona()),
                  anonymousAuthors: fc.integer({ min: 0 }),
                  published: fc.plainDate(),
                  dataset: fc.datasetTitle(),
                })
                .map(args => new Prereviews.RecentDatasetPrereview(args)),
            ),
          ),
          fc.array(fc.clubName()),
        ],
        ([locale, profile, name, prereviews, clubs]) =>
          Effect.gen(function* () {
            const runtime = yield* Effect.context<Clubs | Prereviewers>()

            const actual = yield* Effect.promise(
              _.profile({ locale, profile })({
                getAvatar: () => TE.left('not-found'),
                getCareerStage: () => TE.left('not-found'),
                getLanguages: () => TE.left('not-found'),
                getLocation: () => TE.left('not-found'),
                getName: () => TE.of(name),
                getPrereviews: () => TE.of(prereviews),
                getResearchInterests: () => TE.left('not-found'),
                getSlackUser: () => TE.left('not-found'),
                isOpenForRequests: () => TE.left('unavailable'),
                runtime,
              }),
            )

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              status: StatusCodes.ServiceUnavailable,
              title: expect.anything(),
              main: expect.anything(),
              skipToLabel: 'main',
              js: [],
            })
          }).pipe(
            Effect.provide([
              Layer.mock(Clubs, { getClubsThatAPrereviewerLeads: () => Effect.succeed(clubs) }),
              Layer.mock(Prereviewers, { isRegistered: () => Effect.succeed(true) }),
            ]),
          ),
      )
    })

    it.effect.prop(
      'when the ORCID iD is not registered',
      [fc.supportedLocale(), fc.orcidProfileId()],
      ([locale, profile]) =>
        Effect.gen(function* () {
          const runtime = yield* Effect.context<Clubs | Prereviewers>()

          const actual = yield* Effect.promise(
            _.profile({ locale, profile })({
              getAvatar: () => shouldNotBeCalled,
              getCareerStage: () => shouldNotBeCalled,
              getLanguages: () => shouldNotBeCalled,
              getLocation: () => shouldNotBeCalled,
              getName: () => shouldNotBeCalled,
              getPrereviews: () => shouldNotBeCalled,
              getResearchInterests: () => shouldNotBeCalled,
              getSlackUser: () => shouldNotBeCalled,
              isOpenForRequests: () => shouldNotBeCalled,
              runtime,
            }),
          )

          expect(actual).toStrictEqual({
            _tag: 'RedirectResponse',
            status: StatusCodes.SeeOther,
            location: new URL(`https://orcid.org/${profile.orcid}`),
          })
        }).pipe(
          Effect.provide([
            Layer.mock(Clubs, {}),
            Layer.mock(Prereviewers, { isRegistered: () => Effect.succeed(false) }),
          ]),
        ),
    )
  })

  describe('with a pseudonym', () => {
    describe('when the pseudonym is used', () => {
      it.effect.prop(
        'when the data can be loaded',
        [
          fc.supportedLocale(),
          fc.pseudonymProfileId(),
          fc.array(
            fc.oneof(
              fc
                .record({
                  id: fc.integer(),
                  reviewers: fc.record({
                    named: fc.nonEmptyArray(fc.name()),
                    anonymous: fc.integer({ min: 0 }),
                  }),
                  published: fc.plainDate(),
                  fields: fc.array(fc.fieldId()),
                  subfields: fc.array(fc.subfieldId()),
                  preprint: fc.availablePreprint(),
                })
                .map(args => new Prereviews.RecentPreprintPrereview(args)),
              fc
                .record({
                  id: fc.uuid(),
                  doi: fc.doi(),
                  author: fc.persona(),
                  otherAuthors: fc.array(fc.persona()),
                  anonymousAuthors: fc.integer({ min: 0 }),
                  published: fc.plainDate(),
                  dataset: fc.datasetTitle(),
                })
                .map(args => new Prereviews.RecentDatasetPrereview(args)),
            ),
          ),
        ],
        ([locale, profile, prereviews]) =>
          Effect.gen(function* () {
            const getPrereviews = vi.fn<_.Env['getPrereviews']>(() => TE.of(prereviews))
            const runtime = yield* Effect.context<Clubs | Prereviewers>()

            const actual = yield* Effect.promise(
              _.profile({ locale, profile })({
                getAvatar: shouldNotBeCalled,
                getCareerStage: shouldNotBeCalled,
                getLanguages: () => TE.left('not-found'),
                getLocation: shouldNotBeCalled,
                getName: shouldNotBeCalled,
                getPrereviews,
                getResearchInterests: shouldNotBeCalled,
                getSlackUser: shouldNotBeCalled,
                isOpenForRequests: shouldNotBeCalled,
                runtime,
              }),
            )

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              canonical: format(profileMatch.formatter, { profile }),
              status: StatusCodes.OK,
              title: expect.plainTextContaining(profile.pseudonym),
              main: expect.htmlContaining(profile.pseudonym),
              skipToLabel: 'main',
              js: [],
            })
            expect(getPrereviews).toHaveBeenCalledWith(profile)
          }).pipe(
            Effect.provide([
              Layer.mock(Clubs, {}),
              Layer.mock(Prereviewers, { isPseudonymInUse: () => Effect.succeed(new PseudonymInUse()) }),
            ]),
          ),
      )
    })
  })

  it.effect.prop(
    "when the PREreviews can't be loaded",
    [fc.supportedLocale(), fc.profileId(), fc.url(), fc.option(fc.name(), { nil: undefined }), fc.array(fc.clubName())],
    ([locale, profile, avatar, name, clubs]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<Clubs | Prereviewers>()

        const actual = yield* Effect.promise(
          _.profile({ locale, profile })({
            getAvatar: () => TE.of(avatar),
            getCareerStage: () => TE.left('not-found'),
            getLanguages: () => TE.left('not-found'),
            getLocation: () => TE.left('not-found'),
            getName: () => TE.of(name),
            getPrereviews: () => TE.left('unavailable'),
            getResearchInterests: () => TE.left('not-found'),
            getSlackUser: () => TE.left('not-found'),
            isOpenForRequests: () => TE.left('not-found'),
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.ServiceUnavailable,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Clubs, { getClubsThatAPrereviewerLeads: () => Effect.succeed(clubs) }),
          Layer.mock(Prereviewers, {
            isRegistered: () => Effect.succeed(true),
            isPseudonymInUse: () => Effect.succeed(new PseudonymInUse()),
          }),
        ]),
      ),
  )

  it.effect.prop(
    'when the pseudonym is not used',
    [fc.supportedLocale(), fc.pseudonymProfileId()],
    ([locale, profile]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<Clubs | Prereviewers>()

        const actual = yield* Effect.promise(
          _.profile({ locale, profile })({
            getAvatar: shouldNotBeCalled,
            getCareerStage: shouldNotBeCalled,
            getLanguages: shouldNotBeCalled,
            getLocation: shouldNotBeCalled,
            getName: shouldNotBeCalled,
            getPrereviews: shouldNotBeCalled,
            getResearchInterests: shouldNotBeCalled,
            getSlackUser: shouldNotBeCalled,
            isOpenForRequests: shouldNotBeCalled,
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.NotFound,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Clubs, {}),
          Layer.mock(Prereviewers, { isPseudonymInUse: () => Effect.succeed(new PseudonymNotInUse()) }),
        ]),
      ),
  )

  it.effect.prop(
    'when the pseudonym was replaced',
    [fc.supportedLocale(), fc.pseudonymProfileId(), fc.pseudonym()],
    ([locale, profile, replacedWith]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<Clubs | Prereviewers>()

        const actual = yield* Effect.promise(
          _.profile({ locale, profile })({
            getAvatar: shouldNotBeCalled,
            getCareerStage: shouldNotBeCalled,
            getLanguages: shouldNotBeCalled,
            getLocation: shouldNotBeCalled,
            getName: shouldNotBeCalled,
            getPrereviews: shouldNotBeCalled,
            getResearchInterests: shouldNotBeCalled,
            getSlackUser: shouldNotBeCalled,
            isOpenForRequests: shouldNotBeCalled,
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.MovedPermanently,
          location: format(profileMatch.formatter, { profile: ProfileId.forPseudonym(replacedWith) }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Clubs, {}),
          Layer.mock(Prereviewers, {
            isPseudonymInUse: () => Effect.succeed(new PseudonymHasBeenReplaced({ replacedWith })),
          }),
        ]),
      ),
  )
})
