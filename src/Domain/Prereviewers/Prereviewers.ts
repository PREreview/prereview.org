import { Context, Data, Effect, Layer, Match, pipe, type Option } from 'effect'
import { OrcidRecords } from '../../ExternalInteractions/index.ts'
import { Temporal, type EmailAddress, type Name, type OrcidId } from '../../types/index.ts'
import { possiblePseudonyms } from '../../types/Pseudonym.ts'
import { ContactEmailAddresses } from '../ContactEmailAddresses/index.ts'
import { Commands, Queries } from '../Events/index.ts'
import { ConnectOrcidRecord } from './ConnectOrcidRecord/index.ts'
import { CountAvailablePseudonyms } from './CountAvailablePseudonyms.ts'
import { DisconnectOrcidRecord } from './DisconnectOrcidRecord/index.ts'
import { GetAvailablePseudonym } from './GetAvailablePseudonym.ts'
import { GetOrcidIdForPseudonym } from './GetOrcidIdForPseudonym.ts'
import { GetOrcidRecordConnection } from './GetOrcidRecordConnection/index.ts'
import { GetPseudonym } from './GetPseudonym.ts'
import { GetReviewsOnAnOrcidRecord } from './GetReviewsOnAnOrcidRecord/index.ts'
import { HasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests } from './HasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests.ts'
import { ImportOrcidRecordConnection } from './ImportOrcidRecordConnection/index.ts'
import { ImportReviewOnAnOrcidRecord } from './ImportReviewOnAnOrcidRecord/index.ts'
import { IsPseudonymInUse } from './IsPseudonymInUse.ts'
import { IsRegistered } from './IsRegistered.ts'
import { ListAllPrereviewersForStats } from './ListAllPrereviewersForStats.ts'
import { OptInToNotificationsForReviewsPublishedInResponseToRequests } from './OptInToNotificationsForReviewsPublishedInResponseToRequests.ts'
import { OptOutOfNotificationsForReviewsPublishedInResponseToRequests } from './OptOutOfNotificationsForReviewsPublishedInResponseToRequests.ts'
import { PseudonymPersona, PublicPersona, type Persona } from './Persona.ts'
import { RecordPrereviewerRemovedAReviewFromTheirOrcidRecord } from './RecordPrereviewerRemovedAReviewFromTheirOrcidRecord/index.ts'
import { RecordReviewAddedToAnOrcidRecord } from './RecordReviewAddedToAnOrcidRecord/index.ts'
import { RecordReviewRemovedFromAnOrcidRecord } from './RecordReviewRemovedFromAnOrcidRecord/index.ts'
import { RegisterPrereviewer } from './RegisterPrereviewer.ts'

export class UnableToGetPersona extends Data.TaggedError('UnableToGetPersona')<{ cause?: unknown }> {}

export class Prereviewers extends Context.Service<
  Prereviewers,
  {
    register: (orcidId: OrcidId.OrcidId) => Effect.Effect<void, Commands.UnableToHandleCommand>
    isRegistered: Queries.FromOnDemandQuery<typeof IsRegistered>
    getPublicPersona: (orcidId: OrcidId.OrcidId) => Effect.Effect<PublicPersona, UnableToGetPersona>
    getPseudonymPersona: (orcidId: OrcidId.OrcidId) => Effect.Effect<PseudonymPersona, UnableToGetPersona>
    getPseudonym: Queries.FromOnDemandQuery<typeof GetPseudonym>
    getOrcidIdFromPseudonym: Queries.FromStatefulQuery<typeof GetOrcidIdForPseudonym>
    isPseudonymInUse: Queries.FromStatefulQuery<typeof IsPseudonymInUse>
    countAvailablePseudonyms: Queries.FromOnDemandQuery<ReturnType<typeof CountAvailablePseudonyms>>
    listAllPrereviewersForStats: Queries.FromStatefulQuery<typeof ListAllPrereviewersForStats>
    getContactDetails: (
      orcid: OrcidId.OrcidId,
    ) => Effect.Effect<{ name: Option.Option<Name.Name>; email: EmailAddress.EmailAddress }, Queries.UnableToQuery>
    hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests: Queries.FromOnDemandQuery<
      typeof HasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests
    >
    optInToNotificationsForReviewsPublishedInResponseToRequests: (
      orcid: OrcidId.OrcidId,
    ) => ReturnType<Commands.FromCommand<typeof OptInToNotificationsForReviewsPublishedInResponseToRequests>>
    optOutOfNotificationsForReviewsPublishedInResponseToRequests: (
      orcid: OrcidId.OrcidId,
    ) => ReturnType<Commands.FromCommand<typeof OptOutOfNotificationsForReviewsPublishedInResponseToRequests>>
    connectOrcidRecord: ConnectOrcidRecord
    disconnectOrcidRecord: DisconnectOrcidRecord
    importOrcidRecordConnection: ImportOrcidRecordConnection
    importReviewOnAnOrcidRecord: ImportReviewOnAnOrcidRecord
    getOrcidRecordConnection: GetOrcidRecordConnection
    getReviewsOnAnOrcidRecord: GetReviewsOnAnOrcidRecord
    recordReviewAddedToAnOrcidRecord: RecordReviewAddedToAnOrcidRecord
    recordReviewRemovedFromAnOrcidRecord: RecordReviewRemovedFromAnOrcidRecord
    recordPrereviewerRemovedAReviewFromTheirOrcidRecord: RecordPrereviewerRemovedAReviewFromTheirOrcidRecord
  }
>()('Prereviewers') {
  static readonly register = (...args: Parameters<(typeof Prereviewers.Service)['register']>) =>
    Prereviewers.use(service => service.register(...args))

  static readonly isRegistered = (...args: Parameters<(typeof Prereviewers.Service)['isRegistered']>) =>
    Prereviewers.use(service => service.isRegistered(...args))

  static readonly getPublicPersona = (...args: Parameters<(typeof Prereviewers.Service)['getPublicPersona']>) =>
    Prereviewers.use(service => service.getPublicPersona(...args))

  static readonly getPseudonymPersona = (...args: Parameters<(typeof Prereviewers.Service)['getPseudonymPersona']>) =>
    Prereviewers.use(service => service.getPseudonymPersona(...args))

  static readonly getPersona = pipe(
    Match.type<{ orcidId: OrcidId.OrcidId; persona: 'public' | 'pseudonym' }>(),
    Match.withReturnType<Effect.Effect<Persona, UnableToGetPersona, Prereviewers>>(),
    Match.when({ persona: 'public' }, ({ orcidId }) => Prereviewers.getPublicPersona(orcidId)),
    Match.when({ persona: 'pseudonym' }, ({ orcidId }) => Prereviewers.getPseudonymPersona(orcidId)),
    Match.exhaustive,
  )

  static readonly getPseudonym = (...args: Parameters<(typeof Prereviewers.Service)['getPseudonym']>) =>
    Prereviewers.use(service => service.getPseudonym(...args))

  static readonly getOrcidIdFromPseudonym = (
    ...args: Parameters<(typeof Prereviewers.Service)['getOrcidIdFromPseudonym']>
  ) => Prereviewers.use(service => service.getOrcidIdFromPseudonym(...args))

  static readonly isPseudonymInUse = (...args: Parameters<(typeof Prereviewers.Service)['isPseudonymInUse']>) =>
    Prereviewers.use(service => service.isPseudonymInUse(...args))

  static readonly countAvailablePseudonyms = (
    ...args: Parameters<(typeof Prereviewers.Service)['countAvailablePseudonyms']>
  ) => Prereviewers.use(service => service.countAvailablePseudonyms(...args))

  static readonly listAllPrereviewersForStats = (
    ...args: Parameters<(typeof Prereviewers.Service)['listAllPrereviewersForStats']>
  ) => Prereviewers.use(service => service.listAllPrereviewersForStats(...args))

  static readonly getContactDetails = (...args: Parameters<(typeof Prereviewers.Service)['getContactDetails']>) =>
    Prereviewers.use(service => service.getContactDetails(...args))

  static readonly hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests = (
    ...args: Parameters<
      (typeof Prereviewers.Service)['hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests']
    >
  ) =>
    Prereviewers.use(service =>
      service.hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests(...args),
    )

  static readonly optInToNotificationsForReviewsPublishedInResponseToRequests = (
    ...args: Parameters<(typeof Prereviewers.Service)['optInToNotificationsForReviewsPublishedInResponseToRequests']>
  ) => Prereviewers.use(service => service.optInToNotificationsForReviewsPublishedInResponseToRequests(...args))

  static readonly optOutOfNotificationsForReviewsPublishedInResponseToRequests = (
    ...args: Parameters<(typeof Prereviewers.Service)['optOutOfNotificationsForReviewsPublishedInResponseToRequests']>
  ) => Prereviewers.use(service => service.optOutOfNotificationsForReviewsPublishedInResponseToRequests(...args))

  static readonly connectOrcidRecord = (...args: Parameters<(typeof Prereviewers.Service)['connectOrcidRecord']>) =>
    Prereviewers.use(service => service.connectOrcidRecord(...args))

  static readonly disconnectOrcidRecord = (
    ...args: Parameters<(typeof Prereviewers.Service)['disconnectOrcidRecord']>
  ) => Prereviewers.use(service => service.disconnectOrcidRecord(...args))

  static readonly importOrcidRecordConnection = (
    ...args: Parameters<(typeof Prereviewers.Service)['importOrcidRecordConnection']>
  ) => Prereviewers.use(service => service.importOrcidRecordConnection(...args))

  static readonly importReviewOnAnOrcidRecord = (
    ...args: Parameters<(typeof Prereviewers.Service)['importReviewOnAnOrcidRecord']>
  ) => Prereviewers.use(service => service.importReviewOnAnOrcidRecord(...args))

  static readonly getOrcidRecordConnection = (
    ...args: Parameters<(typeof Prereviewers.Service)['getOrcidRecordConnection']>
  ) => Prereviewers.use(service => service.getOrcidRecordConnection(...args))

  static readonly getReviewsOnAnOrcidRecord = (
    ...args: Parameters<(typeof Prereviewers.Service)['getReviewsOnAnOrcidRecord']>
  ) => Prereviewers.use(service => service.getReviewsOnAnOrcidRecord(...args))

  static readonly recordReviewAddedToAnOrcidRecord = (
    ...args: Parameters<(typeof Prereviewers.Service)['recordReviewAddedToAnOrcidRecord']>
  ) => Prereviewers.use(service => service.recordReviewAddedToAnOrcidRecord(...args))

  static readonly recordReviewRemovedFromAnOrcidRecord = (
    ...args: Parameters<(typeof Prereviewers.Service)['recordReviewRemovedFromAnOrcidRecord']>
  ) => Prereviewers.use(service => service.recordReviewRemovedFromAnOrcidRecord(...args))

  static readonly recordPrereviewerRemovedAReviewFromTheirOrcidRecord = (
    ...args: Parameters<(typeof Prereviewers.Service)['recordPrereviewerRemovedAReviewFromTheirOrcidRecord']>
  ) => Prereviewers.use(service => service.recordPrereviewerRemovedAReviewFromTheirOrcidRecord(...args))
}

/** @deprecated */
export const countAvailablePseudonyms = (
  ...args: Parameters<(typeof Prereviewers.Service)['countAvailablePseudonyms']>
) => Prereviewers.use(service => service.countAvailablePseudonyms(...args))

/** @deprecated */
export const listAllPrereviewersForStats = (
  ...args: Parameters<(typeof Prereviewers.Service)['listAllPrereviewersForStats']>
) => Prereviewers.use(service => service.listAllPrereviewersForStats(...args))

/** @deprecated */
export const getContactDetails = (...args: Parameters<(typeof Prereviewers.Service)['getContactDetails']>) =>
  Prereviewers.use(service => service.getContactDetails(...args))

/** @deprecated */
export const isRegistered = (...args: Parameters<(typeof Prereviewers.Service)['isRegistered']>) =>
  Prereviewers.use(service => service.isRegistered(...args))

/** @deprecated */
export const isPseudonymInUse = (...args: Parameters<(typeof Prereviewers.Service)['isPseudonymInUse']>) =>
  Prereviewers.use(service => service.isPseudonymInUse(...args))

/** @deprecated */
export const getPublicPersona = (...args: Parameters<(typeof Prereviewers.Service)['getPublicPersona']>) =>
  Prereviewers.use(service => service.getPublicPersona(...args))

/** @deprecated */
export const getPseudonymPersona = (...args: Parameters<(typeof Prereviewers.Service)['getPseudonymPersona']>) =>
  Prereviewers.use(service => service.getPseudonymPersona(...args))

/** @deprecated */
export const getPersona = pipe(
  Match.type<{ orcidId: OrcidId.OrcidId; persona: 'public' | 'pseudonym' }>(),
  Match.withReturnType<Effect.Effect<Persona, UnableToGetPersona, Prereviewers>>(),
  Match.when({ persona: 'public' }, ({ orcidId }) => getPublicPersona(orcidId)),
  Match.when({ persona: 'pseudonym' }, ({ orcidId }) => getPseudonymPersona(orcidId)),
  Match.exhaustive,
)

export const layer = Layer.effect(
  Prereviewers,
  Effect.gen(function* () {
    const orcidRecords = yield* OrcidRecords.OrcidRecords
    const contactEmailAddresses = yield* ContactEmailAddresses

    const registerPrereviewer = yield* Commands.makeCommand(RegisterPrereviewer)

    const getPseudonym = yield* Queries.makeOnDemandQuery(GetPseudonym)

    const getAvailablePseudonym = yield* pipe(
      possiblePseudonyms,
      Effect.map(GetAvailablePseudonym),
      Effect.andThen(Queries.makeStatefulQuery),
    )

    const countAvailablePseudonyms = yield* pipe(
      possiblePseudonyms,
      Effect.map(CountAvailablePseudonyms),
      Effect.andThen(Queries.makeOnDemandQuery),
    )

    const hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests =
      yield* Queries.makeOnDemandQuery(HasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests)

    const optInToNotificationsForReviewsPublishedInResponseToRequests = yield* Commands.makeCommand(
      OptInToNotificationsForReviewsPublishedInResponseToRequests,
    )

    const optOutOfNotificationsForReviewsPublishedInResponseToRequests = yield* Commands.makeCommand(
      OptOutOfNotificationsForReviewsPublishedInResponseToRequests,
    )

    return {
      register: Effect.fn('Prereviewers.register')(
        function* (orcidId) {
          const prereviewer = {
            orcidId,
            registeredAt: yield* Temporal.currentInstant,
            pseudonym: yield* getAvailablePseudonym(),
          }

          yield* registerPrereviewer(prereviewer)
        },
        Effect.catchTag(
          ['MismatchWithExistingDataForOrcid', 'NoPseudonymAvailable', 'PseudonymAlreadyInUse', 'UnableToQuery'],
          error => new Commands.UnableToHandleCommand({ cause: error }),
        ),
      ),
      isRegistered: yield* Queries.makeOnDemandQuery(IsRegistered),
      getPublicPersona: orcidId =>
        pipe(
          orcidRecords.getName(orcidId),
          Effect.mapBoth({
            onSuccess: name => new PublicPersona({ name, orcidId }),
            onFailure: error => new UnableToGetPersona({ cause: error }),
          }),
        ),
      getPseudonymPersona: orcidId =>
        pipe(
          getPseudonym(orcidId),
          Effect.mapError(error => new UnableToGetPersona({ cause: error })),
          Effect.map(pseudonym => new PseudonymPersona({ pseudonym })),
        ),
      getPseudonym,
      getOrcidIdFromPseudonym: yield* Queries.makeStatefulQuery(GetOrcidIdForPseudonym),
      isPseudonymInUse: yield* Queries.makeStatefulQuery(IsPseudonymInUse),
      countAvailablePseudonyms,
      listAllPrereviewersForStats: yield* Queries.makeStatefulQuery(ListAllPrereviewersForStats),
      getContactDetails: Effect.fn('Prereviewers.getContactDetails')(
        function* (orcidId) {
          const { contactEmailAddress, name } = yield* Effect.all({
            contactEmailAddress: contactEmailAddresses.getContactEmailAddress(orcidId),
            name: orcidRecords.getName(orcidId),
          })

          return yield* Match.valueTags(contactEmailAddress, {
            UnverifiedContactEmailAddress: () =>
              Effect.fail(new Queries.UnableToQuery({ cause: 'Contact email address is unverified' })),
            VerifiedContactEmailAddress: contactEmailAddress =>
              Effect.succeed({
                name,
                email: contactEmailAddress.value,
              }),
          })
        },
        Effect.catchTag(
          ['ContactEmailAddressIsNotFound', 'NameIsNotAvailable'],
          error => new Queries.UnableToQuery({ cause: error }),
        ),
      ),
      hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests,
      optInToNotificationsForReviewsPublishedInResponseToRequests: Effect.fnUntraced(function* (orcidId) {
        const input = {
          orcidId,
          optedInAt: yield* Temporal.currentInstant,
        }

        yield* optInToNotificationsForReviewsPublishedInResponseToRequests(input)
      }),
      optOutOfNotificationsForReviewsPublishedInResponseToRequests: Effect.fnUntraced(function* (orcidId) {
        const input = {
          orcidId,
          optedOutAt: yield* Temporal.currentInstant,
        }

        yield* optOutOfNotificationsForReviewsPublishedInResponseToRequests(input)
      }),
      connectOrcidRecord: yield* ConnectOrcidRecord,
      disconnectOrcidRecord: yield* DisconnectOrcidRecord,
      importOrcidRecordConnection: yield* ImportOrcidRecordConnection,
      importReviewOnAnOrcidRecord: yield* ImportReviewOnAnOrcidRecord,
      getOrcidRecordConnection: yield* GetOrcidRecordConnection,
      getReviewsOnAnOrcidRecord: yield* GetReviewsOnAnOrcidRecord,
      recordReviewAddedToAnOrcidRecord: yield* RecordReviewAddedToAnOrcidRecord,
      recordReviewRemovedFromAnOrcidRecord: yield* RecordReviewRemovedFromAnOrcidRecord,
      recordPrereviewerRemovedAReviewFromTheirOrcidRecord: yield* RecordPrereviewerRemovedAReviewFromTheirOrcidRecord,
    }
  }),
)
