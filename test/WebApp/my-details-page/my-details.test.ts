import { SystemClock } from 'clock-ts'
import { Effect, Layer } from 'effect'
import { format } from 'fp-ts-routing'
import * as IO from 'fp-ts/lib/IO.js'
import * as TE from 'fp-ts/lib/TaskEither.js'
import {
  ContactEmailAddresses,
  ContactEmailAddressIsNotFound,
} from '../../../src/Domain/ContactEmailAddresses/index.ts'
import { UnableToQuery } from '../../../src/Domain/Events/Queries.ts'
import { OrcidRecordHasNeverBeenConnected } from '../../../src/Domain/Prereviewers/GetOrcidRecordConnection/index.ts'
import {
  HasNotOptedIn,
  HasOptedIn,
  HasOptedOut,
} from '../../../src/Domain/Prereviewers/HasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests.ts'
import { Prereviewers } from '../../../src/Domain/Prereviewers/index.ts'
import * as Queries from '../../../src/EventSourcing/Queries.ts'
import { EffectToFpts } from '../../../src/RefactoringUtilities/index.ts'
import { myDetailsMatch } from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import type { SaveUserOnboardingEnv } from '../../../src/user-onboarding.ts'
import * as _ from '../../../src/WebApp/my-details-page/my-details.ts'
import * as fc from '../../fc.ts'
import { shouldNotBeCalled } from '../../should-not-be-called.ts'
import { describe, expect, it, vi } from '../../vitest.ts'

describe('myDetails', () => {
  describe('when the user is logged in', () => {
    describe('when the details can be loaded', () => {
      it.effect.prop(
        'when the user has visited before',
        [
          fc.user(),
          fc.publicPersona(),
          fc.pseudonymPersona(),
          fc.supportedLocale(),
          fc.userOnboarding({ seenMyDetailsPage: fc.constant(true) }),
          fc.either(
            fc.constant(new OrcidRecordHasNeverBeenConnected()),
            fc.oneof(
              fc.record({
                _tag: fc.constant('Connected'),
                scopes: fc.hashSet(fc.nonEmptyString()),
                accessToken: fc.redacted(fc.nonEmptyString()),
              }),
              fc.record({ _tag: fc.constant('Disconnected'), accessToken: fc.redacted(fc.nonEmptyString()) }),
            ),
          ),
          fc.either(fc.constant('not-found'), fc.url()),
          fc.either(fc.constant('not-found'), fc.slackUser()),
          fc.either(fc.constant(new ContactEmailAddressIsNotFound()), fc.contactEmailAddress()),
          fc.either(fc.constant('not-found'), fc.isOpenForRequests()),
          fc.either(fc.constant('not-found'), fc.careerStage()),
          fc.either(fc.constant('not-found'), fc.researchInterests()),
          fc.either(fc.constant('not-found'), fc.location()),
          fc.either(fc.constant('not-found'), fc.languages()),
        ],
        ([
          user,
          publicPersona,
          pseudonymPersona,
          locale,
          userOnboarding,
          orcidConnection,
          avatar,
          slackUser,
          contactEmailAddress,
          isOpenForRequests,
          careerStage,
          researchInterests,
          location,
          languages,
        ]) =>
          Effect.gen(function* () {
            const runtime = yield* Effect.context<ContactEmailAddresses | Prereviewers>()

            const actual = yield* Effect.promise(
              _.myDetails({ locale, user })({
                getAvatar: () => TE.fromEither(EffectToFpts.either(avatar)),
                getCareerStage: () => TE.fromEither(EffectToFpts.either(careerStage)),
                getLanguages: () => TE.fromEither(EffectToFpts.either(languages)),
                getLocation: () => TE.fromEither(EffectToFpts.either(location)),
                getResearchInterests: () => TE.fromEither(EffectToFpts.either(researchInterests)),
                getSlackUser: () => TE.fromEither(EffectToFpts.either(slackUser)),
                getUserOnboarding: () => TE.right(userOnboarding),
                isOpenForRequests: () => TE.fromEither(EffectToFpts.either(isOpenForRequests)),
                saveUserOnboarding: shouldNotBeCalled,
                clock: SystemClock,
                logger: () => IO.of(undefined),
                runtime,
              }),
            )

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              canonical: format(myDetailsMatch.formatter, {}),
              current: 'my-details',
              status: StatusCodes.OK,
              title: expect.anything(),
              main: expect.anything(),
              skipToLabel: 'main',
              js: [],
            })
          }).pipe(
            Effect.provide([
              Layer.mock(ContactEmailAddresses, {
                getContactEmailAddress: () => Effect.fromResult(contactEmailAddress),
              }),
              Layer.mock(Prereviewers, {
                hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests: () =>
                  Effect.succeed(new HasOptedIn()),
                getOrcidRecordConnection: () => Effect.fromResult(orcidConnection),
                getPublicPersona: () => Effect.succeed(publicPersona),
                getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
              }),
            ]),
          ),
      )

      it.effect.prop(
        "when the user hasn't visited before",
        [
          fc.user(),
          fc.publicPersona(),
          fc.pseudonymPersona(),
          fc.supportedLocale(),
          fc.userOnboarding({ seenMyDetailsPage: fc.constant(false) }),
          fc.either(
            fc.constant(new OrcidRecordHasNeverBeenConnected()),
            fc.oneof(
              fc.record({
                _tag: fc.constant('Connected'),
                scopes: fc.hashSet(fc.nonEmptyString()),
                accessToken: fc.redacted(fc.nonEmptyString()),
              }),
              fc.record({ _tag: fc.constant('Disconnected'), accessToken: fc.redacted(fc.nonEmptyString()) }),
            ),
          ),
          fc.either(fc.constant('not-found'), fc.url()),
          fc.either(fc.constant('not-found'), fc.slackUser()),
          fc.either(fc.constant(new ContactEmailAddressIsNotFound()), fc.contactEmailAddress()),
          fc.either(fc.constant('not-found'), fc.isOpenForRequests()),
          fc.either(fc.constant('not-found'), fc.careerStage()),
          fc.either(fc.constant('not-found'), fc.researchInterests()),
          fc.either(fc.constant('not-found'), fc.location()),
          fc.either(fc.constant('not-found'), fc.languages()),
        ],
        ([
          user,
          publicPersona,
          pseudonymPersona,
          locale,
          userOnboarding,
          orcidConnection,
          avatar,
          slackUser,
          contactEmailAddress,
          isOpenForRequests,
          careerStage,
          researchInterests,
          location,
          languages,
        ]) =>
          Effect.gen(function* () {
            const saveUserOnboarding = vi.fn<SaveUserOnboardingEnv['saveUserOnboarding']>(() => TE.right(undefined))

            const runtime = yield* Effect.context<ContactEmailAddresses | Prereviewers>()

            const actual = yield* Effect.promise(
              _.myDetails({ locale, user })({
                getAvatar: () => TE.fromEither(EffectToFpts.either(avatar)),
                getCareerStage: () => TE.fromEither(EffectToFpts.either(careerStage)),
                getLanguages: () => TE.fromEither(EffectToFpts.either(languages)),
                getLocation: () => TE.fromEither(EffectToFpts.either(location)),
                getResearchInterests: () => TE.fromEither(EffectToFpts.either(researchInterests)),
                getSlackUser: () => TE.fromEither(EffectToFpts.either(slackUser)),
                getUserOnboarding: () => TE.right(userOnboarding),
                isOpenForRequests: () => TE.fromEither(EffectToFpts.either(isOpenForRequests)),
                saveUserOnboarding,
                clock: SystemClock,
                logger: () => IO.of(undefined),
                runtime,
              }),
            )

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              canonical: format(myDetailsMatch.formatter, {}),
              current: 'my-details',
              status: StatusCodes.OK,
              title: expect.anything(),
              main: expect.anything(),
              skipToLabel: 'main',
              js: [],
            })
            expect(saveUserOnboarding).toHaveBeenCalledWith(publicPersona.orcidId, { seenMyDetailsPage: true })
          }).pipe(
            Effect.provide([
              Layer.mock(ContactEmailAddresses, {
                getContactEmailAddress: () => Effect.fromResult(contactEmailAddress),
              }),
              Layer.mock(Prereviewers, {
                hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests: () =>
                  Effect.succeed(new HasOptedOut()),
                getOrcidRecordConnection: () => Effect.fromResult(orcidConnection),
                getPublicPersona: () => Effect.succeed(publicPersona),
                getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
              }),
            ]),
          ),
      )

      it.effect.prop(
        'when the user onboarding cannot be updated',
        [
          fc.user(),
          fc.publicPersona(),
          fc.pseudonymPersona(),
          fc.supportedLocale(),
          fc.userOnboarding({ seenMyDetailsPage: fc.constant(false) }),
          fc.either(
            fc.constant(new OrcidRecordHasNeverBeenConnected()),
            fc.oneof(
              fc.record({
                _tag: fc.constant('Connected'),
                scopes: fc.hashSet(fc.nonEmptyString()),
                accessToken: fc.redacted(fc.nonEmptyString()),
              }),
              fc.record({ _tag: fc.constant('Disconnected'), accessToken: fc.redacted(fc.nonEmptyString()) }),
            ),
          ),
          fc.either(fc.constant('not-found'), fc.url()),
          fc.either(fc.constant('not-found'), fc.slackUser()),
          fc.either(fc.constant(new ContactEmailAddressIsNotFound()), fc.contactEmailAddress()),
          fc.either(fc.constant('not-found'), fc.isOpenForRequests()),
          fc.either(fc.constant('not-found'), fc.careerStage()),
          fc.either(fc.constant('not-found'), fc.researchInterests()),
          fc.either(fc.constant('not-found'), fc.location()),
          fc.either(fc.constant('not-found'), fc.languages()),
        ],
        ([
          user,
          publicPersona,
          pseudonymPersona,
          locale,
          userOnboarding,
          orcidConnection,
          avatar,
          slackUser,
          contactEmailAddress,
          isOpenForRequests,
          careerStage,
          researchInterests,
          location,
          languages,
        ]) =>
          Effect.gen(function* () {
            const runtime = yield* Effect.context<ContactEmailAddresses | Prereviewers>()

            const actual = yield* Effect.promise(
              _.myDetails({ locale, user })({
                getAvatar: () => TE.fromEither(EffectToFpts.either(avatar)),
                getCareerStage: () => TE.fromEither(EffectToFpts.either(careerStage)),
                getLanguages: () => TE.fromEither(EffectToFpts.either(languages)),
                getLocation: () => TE.fromEither(EffectToFpts.either(location)),
                getResearchInterests: () => TE.fromEither(EffectToFpts.either(researchInterests)),
                getSlackUser: () => TE.fromEither(EffectToFpts.either(slackUser)),
                getUserOnboarding: () => TE.right(userOnboarding),
                isOpenForRequests: () => TE.fromEither(EffectToFpts.either(isOpenForRequests)),
                saveUserOnboarding: () => TE.left('unavailable'),
                clock: SystemClock,
                logger: () => IO.of(undefined),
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
              Layer.mock(ContactEmailAddresses, {
                getContactEmailAddress: () => Effect.fromResult(contactEmailAddress),
              }),
              Layer.mock(Prereviewers, {
                hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests: () =>
                  Effect.succeed(new HasNotOptedIn()),
                getOrcidRecordConnection: () => Effect.fromResult(orcidConnection),
                getPublicPersona: () => Effect.succeed(publicPersona),
                getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
              }),
            ]),
          ),
      )
    })

    it.effect.prop(
      'when the user onboarding cannot be loaded',
      [
        fc.user(),
        fc.publicPersona(),
        fc.pseudonymPersona(),
        fc.supportedLocale(),
        fc.either(
          fc.constant(new OrcidRecordHasNeverBeenConnected()),
          fc.oneof(
            fc.record({
              _tag: fc.constant('Connected'),
              scopes: fc.hashSet(fc.nonEmptyString()),
              accessToken: fc.redacted(fc.nonEmptyString()),
            }),
            fc.record({ _tag: fc.constant('Disconnected'), accessToken: fc.redacted(fc.nonEmptyString()) }),
          ),
        ),
        fc.either(fc.constant('not-found'), fc.url()),
        fc.either(fc.constant('not-found'), fc.slackUser()),
        fc.either(fc.constant(new ContactEmailAddressIsNotFound()), fc.contactEmailAddress()),
        fc.either(fc.constant('not-found'), fc.isOpenForRequests()),
        fc.either(fc.constant('not-found'), fc.careerStage()),
        fc.either(fc.constant('not-found'), fc.researchInterests()),
        fc.either(fc.constant('not-found'), fc.location()),
        fc.either(fc.constant('not-found'), fc.languages()),
      ],
      ([
        user,
        publicPersona,
        pseudonymPersona,
        locale,
        orcidConnection,
        avatar,
        slackUser,
        contactEmailAddress,
        isOpenForRequests,
        careerStage,
        researchInterests,
        location,
        languages,
      ]) =>
        Effect.gen(function* () {
          const runtime = yield* Effect.context<ContactEmailAddresses | Prereviewers>()

          const actual = yield* Effect.promise(
            _.myDetails({ locale, user })({
              getAvatar: () => TE.fromEither(EffectToFpts.either(avatar)),
              getCareerStage: () => TE.fromEither(EffectToFpts.either(careerStage)),
              getLanguages: () => TE.fromEither(EffectToFpts.either(languages)),
              getLocation: () => TE.fromEither(EffectToFpts.either(location)),
              getResearchInterests: () => TE.fromEither(EffectToFpts.either(researchInterests)),
              getSlackUser: () => TE.fromEither(EffectToFpts.either(slackUser)),
              getUserOnboarding: () => TE.left('unavailable'),
              isOpenForRequests: () => TE.fromEither(EffectToFpts.either(isOpenForRequests)),
              saveUserOnboarding: shouldNotBeCalled,
              clock: SystemClock,
              logger: () => IO.of(undefined),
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
            Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.fromResult(contactEmailAddress) }),
            Layer.mock(Prereviewers, {
              hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests: () =>
                Effect.succeed(new HasOptedIn()),
              getOrcidRecordConnection: () => Effect.fromResult(orcidConnection),
              getPublicPersona: () => Effect.succeed(publicPersona),
              getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
            }),
          ]),
        ),
    )

    it.effect.prop(
      'when the ORCID token cannot be loaded',
      [
        fc.user(),
        fc.publicPersona(),
        fc.pseudonymPersona(),
        fc.supportedLocale(),
        fc.userOnboarding(),
        fc.either(fc.constant('not-found'), fc.url()),
        fc.either(fc.constant('not-found'), fc.slackUser()),
        fc.either(fc.constant(new ContactEmailAddressIsNotFound()), fc.contactEmailAddress()),
        fc.either(fc.constant('not-found'), fc.isOpenForRequests()),
        fc.either(fc.constant('not-found'), fc.careerStage()),
        fc.either(fc.constant('not-found'), fc.researchInterests()),
        fc.either(fc.constant('not-found'), fc.location()),
        fc.either(fc.constant('not-found'), fc.languages()),
      ],
      ([
        user,
        publicPersona,
        pseudonymPersona,
        locale,
        userOnboarding,
        avatar,
        slackUser,
        contactEmailAddress,
        isOpenForRequests,
        careerStage,
        researchInterests,
        location,
        languages,
      ]) =>
        Effect.gen(function* () {
          const runtime = yield* Effect.context<ContactEmailAddresses | Prereviewers>()

          const actual = yield* Effect.promise(
            _.myDetails({ locale, user })({
              getAvatar: () => TE.fromEither(EffectToFpts.either(avatar)),
              getCareerStage: () => TE.fromEither(EffectToFpts.either(careerStage)),
              getLanguages: () => TE.fromEither(EffectToFpts.either(languages)),
              getLocation: () => TE.fromEither(EffectToFpts.either(location)),
              getResearchInterests: () => TE.fromEither(EffectToFpts.either(researchInterests)),
              getSlackUser: () => TE.fromEither(EffectToFpts.either(slackUser)),
              getUserOnboarding: () => TE.right(userOnboarding),
              isOpenForRequests: () => TE.fromEither(EffectToFpts.either(isOpenForRequests)),
              saveUserOnboarding: shouldNotBeCalled,
              clock: SystemClock,
              logger: () => IO.of(undefined),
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
            Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.fromResult(contactEmailAddress) }),
            Layer.mock(Prereviewers, {
              hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests: () =>
                Effect.succeed(new HasOptedIn()),
              getOrcidRecordConnection: () => new UnableToQuery({}),
              getPublicPersona: () => Effect.succeed(publicPersona),
              getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
            }),
          ]),
        ),
    )

    it.effect.prop(
      'when the Slack user cannot be loaded',
      [
        fc.user(),
        fc.publicPersona(),
        fc.pseudonymPersona(),
        fc.supportedLocale(),
        fc.userOnboarding(),
        fc.either(
          fc.constant(new OrcidRecordHasNeverBeenConnected()),
          fc.oneof(
            fc.record({
              _tag: fc.constant('Connected'),
              scopes: fc.hashSet(fc.nonEmptyString()),
              accessToken: fc.redacted(fc.nonEmptyString()),
            }),
            fc.record({ _tag: fc.constant('Disconnected'), accessToken: fc.redacted(fc.nonEmptyString()) }),
          ),
        ),
        fc.either(fc.constant('not-found'), fc.url()),
        fc.either(fc.constant(new ContactEmailAddressIsNotFound()), fc.contactEmailAddress()),
        fc.either(fc.constant('not-found'), fc.isOpenForRequests()),
        fc.either(fc.constant('not-found'), fc.careerStage()),
        fc.either(fc.constant('not-found'), fc.researchInterests()),
        fc.either(fc.constant('not-found'), fc.location()),
        fc.either(fc.constant('not-found'), fc.languages()),
      ],
      ([
        user,
        publicPersona,
        pseudonymPersona,
        locale,
        userOnboarding,
        orcidConnection,
        avatar,
        contactEmailAddress,
        isOpenForRequests,
        careerStage,
        researchInterests,
        location,
        languages,
      ]) =>
        Effect.gen(function* () {
          const runtime = yield* Effect.context<ContactEmailAddresses | Prereviewers>()

          const actual = yield* Effect.promise(
            _.myDetails({ locale, user })({
              getAvatar: () => TE.fromEither(EffectToFpts.either(avatar)),
              getCareerStage: () => TE.fromEither(EffectToFpts.either(careerStage)),
              getLanguages: () => TE.fromEither(EffectToFpts.either(languages)),
              getLocation: () => TE.fromEither(EffectToFpts.either(location)),
              getResearchInterests: () => TE.fromEither(EffectToFpts.either(researchInterests)),
              getSlackUser: () => TE.left('unavailable'),
              getUserOnboarding: () => TE.right(userOnboarding),
              isOpenForRequests: () => TE.fromEither(EffectToFpts.either(isOpenForRequests)),
              saveUserOnboarding: shouldNotBeCalled,
              clock: SystemClock,
              logger: () => IO.of(undefined),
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
            Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.fromResult(contactEmailAddress) }),
            Layer.mock(Prereviewers, {
              hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests: () =>
                Effect.succeed(new HasOptedIn()),
              getOrcidRecordConnection: () => Effect.fromResult(orcidConnection),
              getPublicPersona: () => Effect.succeed(publicPersona),
              getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
            }),
          ]),
        ),
    )

    it.effect.prop(
      'when the contact email address cannot be loaded',
      [
        fc.user(),
        fc.publicPersona(),
        fc.pseudonymPersona(),
        fc.supportedLocale(),
        fc.userOnboarding(),
        fc.either(
          fc.constant(new OrcidRecordHasNeverBeenConnected()),
          fc.oneof(
            fc.record({
              _tag: fc.constant('Connected'),
              scopes: fc.hashSet(fc.nonEmptyString()),
              accessToken: fc.redacted(fc.nonEmptyString()),
            }),
            fc.record({ _tag: fc.constant('Disconnected'), accessToken: fc.redacted(fc.nonEmptyString()) }),
          ),
        ),
        fc.either(fc.constant('not-found'), fc.url()),
        fc.either(fc.constant('not-found'), fc.slackUser()),
        fc.either(fc.constant('not-found'), fc.isOpenForRequests()),
        fc.either(fc.constant('not-found'), fc.careerStage()),
        fc.either(fc.constant('not-found'), fc.researchInterests()),
        fc.either(fc.constant('not-found'), fc.location()),
        fc.either(fc.constant('not-found'), fc.languages()),
      ],
      ([
        user,
        publicPersona,
        pseudonymPersona,
        locale,
        userOnboarding,
        orcidConnection,
        avatar,
        slackUser,
        isOpenForRequests,
        careerStage,
        researchInterests,
        location,
        languages,
      ]) =>
        Effect.gen(function* () {
          const runtime = yield* Effect.context<ContactEmailAddresses | Prereviewers>()

          const actual = yield* Effect.promise(
            _.myDetails({ locale, user })({
              getAvatar: () => TE.fromEither(EffectToFpts.either(avatar)),
              getCareerStage: () => TE.fromEither(EffectToFpts.either(careerStage)),
              getLanguages: () => TE.fromEither(EffectToFpts.either(languages)),
              getLocation: () => TE.fromEither(EffectToFpts.either(location)),
              getResearchInterests: () => TE.fromEither(EffectToFpts.either(researchInterests)),
              getSlackUser: () => TE.fromEither(EffectToFpts.either(slackUser)),
              getUserOnboarding: () => TE.right(userOnboarding),
              isOpenForRequests: () => TE.fromEither(EffectToFpts.either(isOpenForRequests)),
              saveUserOnboarding: shouldNotBeCalled,
              clock: SystemClock,
              logger: () => IO.of(undefined),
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
            Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => new Queries.UnableToQuery({}) }),
            Layer.mock(Prereviewers, {
              hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests: () =>
                Effect.succeed(new HasOptedIn()),
              getOrcidRecordConnection: () => Effect.fromResult(orcidConnection),
              getPublicPersona: () => Effect.succeed(publicPersona),
              getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
            }),
          ]),
        ),
    )

    it.effect.prop(
      'when being open for requests is unavailable',
      [
        fc.user(),
        fc.publicPersona(),
        fc.pseudonymPersona(),
        fc.supportedLocale(),
        fc.userOnboarding(),
        fc.either(
          fc.constant(new OrcidRecordHasNeverBeenConnected()),
          fc.oneof(
            fc.record({
              _tag: fc.constant('Connected'),
              scopes: fc.hashSet(fc.nonEmptyString()),
              accessToken: fc.redacted(fc.nonEmptyString()),
            }),
            fc.record({ _tag: fc.constant('Disconnected'), accessToken: fc.redacted(fc.nonEmptyString()) }),
          ),
        ),
        fc.either(fc.constant('not-found'), fc.url()),
        fc.slackUser(),
        fc.either(fc.constant(new ContactEmailAddressIsNotFound()), fc.contactEmailAddress()),
        fc.either(fc.constant('not-found'), fc.careerStage()),
        fc.either(fc.constant('not-found'), fc.researchInterests()),
        fc.either(fc.constant('not-found'), fc.location()),
        fc.either(fc.constant('not-found'), fc.languages()),
      ],
      ([
        user,
        publicPersona,
        pseudonymPersona,
        locale,
        userOnboarding,
        orcidConnection,
        avatar,
        slackUser,
        contactEmailAddress,
        careerStage,
        researchInterests,
        location,
        languages,
      ]) =>
        Effect.gen(function* () {
          const runtime = yield* Effect.context<ContactEmailAddresses | Prereviewers>()

          const actual = yield* Effect.promise(
            _.myDetails({ locale, user })({
              getAvatar: () => TE.fromEither(EffectToFpts.either(avatar)),
              getCareerStage: () => TE.fromEither(EffectToFpts.either(careerStage)),
              getLanguages: () => TE.fromEither(EffectToFpts.either(languages)),
              getLocation: () => TE.fromEither(EffectToFpts.either(location)),
              getResearchInterests: () => TE.fromEither(EffectToFpts.either(researchInterests)),
              getSlackUser: () => TE.right(slackUser),
              getUserOnboarding: () => TE.right(userOnboarding),
              isOpenForRequests: () => TE.left('unavailable'),
              saveUserOnboarding: shouldNotBeCalled,
              clock: SystemClock,
              logger: () => IO.of(undefined),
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
            Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.fromResult(contactEmailAddress) }),
            Layer.mock(Prereviewers, {
              hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests: () =>
                Effect.succeed(new HasOptedIn()),
              getOrcidRecordConnection: () => Effect.fromResult(orcidConnection),
              getPublicPersona: () => Effect.succeed(publicPersona),
              getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
            }),
          ]),
        ),
    )

    it.effect.prop(
      'when the career stage cannot be loaded',
      [
        fc.user(),
        fc.publicPersona(),
        fc.pseudonymPersona(),
        fc.supportedLocale(),
        fc.userOnboarding(),
        fc.either(
          fc.constant(new OrcidRecordHasNeverBeenConnected()),
          fc.oneof(
            fc.record({
              _tag: fc.constant('Connected'),
              scopes: fc.hashSet(fc.nonEmptyString()),
              accessToken: fc.redacted(fc.nonEmptyString()),
            }),
            fc.record({ _tag: fc.constant('Disconnected'), accessToken: fc.redacted(fc.nonEmptyString()) }),
          ),
        ),
        fc.either(fc.constant('not-found'), fc.url()),
        fc.either(fc.constant('not-found'), fc.slackUser()),
        fc.either(fc.constant(new ContactEmailAddressIsNotFound()), fc.contactEmailAddress()),
        fc.either(fc.constant('not-found'), fc.isOpenForRequests()),
        fc.either(fc.constant('not-found'), fc.researchInterests()),
        fc.either(fc.constant('not-found'), fc.location()),
        fc.either(fc.constant('not-found'), fc.languages()),
      ],
      ([
        user,
        publicPersona,
        pseudonymPersona,
        locale,
        userOnboarding,
        orcidConnection,
        avatar,
        slackUser,
        contactEmailAddress,
        isOpenForRequests,
        researchInterests,
        location,
        languages,
      ]) =>
        Effect.gen(function* () {
          const runtime = yield* Effect.context<ContactEmailAddresses | Prereviewers>()

          const actual = yield* Effect.promise(
            _.myDetails({ locale, user })({
              getAvatar: () => TE.fromEither(EffectToFpts.either(avatar)),
              getCareerStage: () => TE.left('unavailable'),
              getLanguages: () => TE.fromEither(EffectToFpts.either(languages)),
              getLocation: () => TE.fromEither(EffectToFpts.either(location)),
              getResearchInterests: () => TE.fromEither(EffectToFpts.either(researchInterests)),
              getSlackUser: () => TE.fromEither(EffectToFpts.either(slackUser)),
              getUserOnboarding: () => TE.right(userOnboarding),
              isOpenForRequests: () => TE.fromEither(EffectToFpts.either(isOpenForRequests)),
              saveUserOnboarding: shouldNotBeCalled,
              clock: SystemClock,
              logger: () => IO.of(undefined),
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
            Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.fromResult(contactEmailAddress) }),
            Layer.mock(Prereviewers, {
              hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests: () =>
                Effect.succeed(new HasOptedIn()),
              getOrcidRecordConnection: () => Effect.fromResult(orcidConnection),
              getPublicPersona: () => Effect.succeed(publicPersona),
              getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
            }),
          ]),
        ),
    )

    it.effect.prop(
      'when the research interests cannot be loaded',
      [
        fc.user(),
        fc.publicPersona(),
        fc.pseudonymPersona(),
        fc.supportedLocale(),
        fc.userOnboarding(),
        fc.either(
          fc.constant(new OrcidRecordHasNeverBeenConnected()),
          fc.oneof(
            fc.record({
              _tag: fc.constant('Connected'),
              scopes: fc.hashSet(fc.nonEmptyString()),
              accessToken: fc.redacted(fc.nonEmptyString()),
            }),
            fc.record({ _tag: fc.constant('Disconnected'), accessToken: fc.redacted(fc.nonEmptyString()) }),
          ),
        ),
        fc.either(fc.constant('not-found'), fc.url()),
        fc.either(fc.constant('not-found'), fc.slackUser()),
        fc.either(fc.constant(new ContactEmailAddressIsNotFound()), fc.contactEmailAddress()),
        fc.either(fc.constant('not-found'), fc.isOpenForRequests()),
        fc.either(fc.constant('not-found'), fc.careerStage()),
        fc.either(fc.constant('not-found'), fc.location()),
        fc.either(fc.constant('not-found'), fc.languages()),
      ],
      ([
        user,
        publicPersona,
        pseudonymPersona,
        locale,
        userOnboarding,
        orcidConnection,
        avatar,
        slackUser,
        contactEmailAddress,
        isOpenForRequests,
        careerStage,
        location,
        languages,
      ]) =>
        Effect.gen(function* () {
          const runtime = yield* Effect.context<ContactEmailAddresses | Prereviewers>()

          const actual = yield* Effect.promise(
            _.myDetails({ locale, user })({
              getAvatar: () => TE.fromEither(EffectToFpts.either(avatar)),
              getCareerStage: () => TE.fromEither(EffectToFpts.either(careerStage)),
              getLanguages: () => TE.fromEither(EffectToFpts.either(languages)),
              getLocation: () => TE.fromEither(EffectToFpts.either(location)),
              getResearchInterests: () => TE.left('unavailable'),
              getSlackUser: () => TE.fromEither(EffectToFpts.either(slackUser)),
              getUserOnboarding: () => TE.right(userOnboarding),
              isOpenForRequests: () => TE.fromEither(EffectToFpts.either(isOpenForRequests)),
              saveUserOnboarding: shouldNotBeCalled,
              clock: SystemClock,
              logger: () => IO.of(undefined),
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
            Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.fromResult(contactEmailAddress) }),
            Layer.mock(Prereviewers, {
              hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests: () =>
                Effect.succeed(new HasOptedIn()),
              getOrcidRecordConnection: () => Effect.fromResult(orcidConnection),
              getPublicPersona: () => Effect.succeed(publicPersona),
              getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
            }),
          ]),
        ),
    )

    it.effect.prop(
      'when the location cannot be loaded',
      [
        fc.user(),
        fc.publicPersona(),
        fc.pseudonymPersona(),
        fc.supportedLocale(),
        fc.userOnboarding(),
        fc.either(
          fc.constant(new OrcidRecordHasNeverBeenConnected()),
          fc.oneof(
            fc.record({
              _tag: fc.constant('Connected'),
              scopes: fc.hashSet(fc.nonEmptyString()),
              accessToken: fc.redacted(fc.nonEmptyString()),
            }),
            fc.record({ _tag: fc.constant('Disconnected'), accessToken: fc.redacted(fc.nonEmptyString()) }),
          ),
        ),
        fc.either(fc.constant('not-found'), fc.url()),
        fc.either(fc.constant('not-found'), fc.slackUser()),
        fc.either(fc.constant(new ContactEmailAddressIsNotFound()), fc.contactEmailAddress()),
        fc.either(fc.constant('not-found'), fc.isOpenForRequests()),
        fc.either(fc.constant('not-found'), fc.careerStage()),
        fc.either(fc.constant('not-found'), fc.researchInterests()),
        fc.either(fc.constant('not-found'), fc.languages()),
      ],
      ([
        user,
        publicPersona,
        pseudonymPersona,
        locale,
        userOnboarding,
        orcidConnection,
        avatar,
        slackUser,
        contactEmailAddress,
        isOpenForRequests,
        careerStage,
        researchInterests,
        languages,
      ]) =>
        Effect.gen(function* () {
          const runtime = yield* Effect.context<ContactEmailAddresses | Prereviewers>()

          const actual = yield* Effect.promise(
            _.myDetails({ locale, user })({
              getAvatar: () => TE.fromEither(EffectToFpts.either(avatar)),
              getCareerStage: () => TE.fromEither(EffectToFpts.either(careerStage)),
              getLanguages: () => TE.fromEither(EffectToFpts.either(languages)),
              getLocation: () => TE.left('unavailable'),
              getResearchInterests: () => TE.fromEither(EffectToFpts.either(researchInterests)),
              getSlackUser: () => TE.fromEither(EffectToFpts.either(slackUser)),
              getUserOnboarding: () => TE.right(userOnboarding),
              isOpenForRequests: () => TE.fromEither(EffectToFpts.either(isOpenForRequests)),
              saveUserOnboarding: shouldNotBeCalled,
              clock: SystemClock,
              logger: () => IO.of(undefined),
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
            Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.fromResult(contactEmailAddress) }),
            Layer.mock(Prereviewers, {
              hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests: () =>
                Effect.succeed(new HasOptedIn()),
              getOrcidRecordConnection: () => Effect.fromResult(orcidConnection),
              getPublicPersona: () => Effect.succeed(publicPersona),
              getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
            }),
          ]),
        ),
    )

    it.effect.prop(
      'when the languages cannot be loaded',
      [
        fc.user(),
        fc.publicPersona(),
        fc.pseudonymPersona(),
        fc.supportedLocale(),
        fc.userOnboarding(),
        fc.either(
          fc.constant(new OrcidRecordHasNeverBeenConnected()),
          fc.oneof(
            fc.record({
              _tag: fc.constant('Connected'),
              scopes: fc.hashSet(fc.nonEmptyString()),
              accessToken: fc.redacted(fc.nonEmptyString()),
            }),
            fc.record({ _tag: fc.constant('Disconnected'), accessToken: fc.redacted(fc.nonEmptyString()) }),
          ),
        ),
        fc.either(fc.constant('not-found'), fc.url()),
        fc.either(fc.constant('not-found'), fc.slackUser()),
        fc.either(fc.constant(new ContactEmailAddressIsNotFound()), fc.contactEmailAddress()),
        fc.either(fc.constant('not-found'), fc.isOpenForRequests()),
        fc.either(fc.constant('not-found'), fc.careerStage()),
        fc.either(fc.constant('not-found'), fc.researchInterests()),
        fc.either(fc.constant('not-found'), fc.location()),
      ],
      ([
        user,
        publicPersona,
        pseudonymPersona,
        locale,
        userOnboarding,
        orcidConnection,
        avatar,
        slackUser,
        contactEmailAddress,
        isOpenForRequests,
        careerStage,
        researchInterests,
        location,
      ]) =>
        Effect.gen(function* () {
          const runtime = yield* Effect.context<ContactEmailAddresses | Prereviewers>()

          const actual = yield* Effect.promise(
            _.myDetails({ locale, user })({
              getAvatar: () => TE.fromEither(EffectToFpts.either(avatar)),
              getCareerStage: () => TE.fromEither(EffectToFpts.either(careerStage)),
              getLanguages: () => TE.left('unavailable'),
              getLocation: () => TE.fromEither(EffectToFpts.either(location)),
              getResearchInterests: () => TE.fromEither(EffectToFpts.either(researchInterests)),
              getSlackUser: () => TE.fromEither(EffectToFpts.either(slackUser)),
              getUserOnboarding: () => TE.right(userOnboarding),
              isOpenForRequests: () => TE.fromEither(EffectToFpts.either(isOpenForRequests)),
              saveUserOnboarding: shouldNotBeCalled,
              clock: SystemClock,
              logger: () => IO.of(undefined),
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
            Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.fromResult(contactEmailAddress) }),
            Layer.mock(Prereviewers, {
              hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests: () =>
                Effect.succeed(new HasOptedIn()),
              getOrcidRecordConnection: () => Effect.fromResult(orcidConnection),
              getPublicPersona: () => Effect.succeed(publicPersona),
              getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
            }),
          ]),
        ),
    )
  })

  it.effect.prop('when the user is not logged in', [fc.supportedLocale()], ([locale]) =>
    Effect.gen(function* () {
      const runtime = yield* Effect.context<ContactEmailAddresses | Prereviewers>()

      const actual = yield* Effect.promise(
        _.myDetails({ locale })({
          getAvatar: shouldNotBeCalled,
          getCareerStage: shouldNotBeCalled,
          getLanguages: shouldNotBeCalled,
          getLocation: shouldNotBeCalled,
          getResearchInterests: shouldNotBeCalled,
          getSlackUser: shouldNotBeCalled,
          getUserOnboarding: shouldNotBeCalled,
          isOpenForRequests: shouldNotBeCalled,
          saveUserOnboarding: shouldNotBeCalled,
          clock: SystemClock,
          logger: () => IO.of(undefined),
          runtime,
        }),
      )

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: format(myDetailsMatch.formatter, {}),
      })
    }).pipe(
      Effect.provide([
        Layer.mock(ContactEmailAddresses, {}),
        Layer.mock(Prereviewers, {
          hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests: () =>
            Effect.succeed(new HasOptedIn()),
        }),
      ]),
    ),
  )
})
