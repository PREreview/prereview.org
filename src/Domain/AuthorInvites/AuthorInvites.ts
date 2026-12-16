import { Context, Effect, flow, Layer } from 'effect'
import { Commands, Queries } from '../Events/index.ts'
import { AcceptInvite } from './AcceptInvite.ts'
import { ChoosePersona } from './ChoosePersona.ts'
import { ConfirmAuthorChoices } from './ConfirmAuthorChoices.ts'
import { DeclineInvite } from './DeclineInvite/index.ts'
import { GetAcceptedInvitations } from './GetAcceptedInvitations/index.ts'
import { GetAuthorChoicesToConfirm } from './GetAuthorChoicesToConfirm.ts'
import { GetConfirmedPersonaChoice } from './GetConfirmedPersonaChoice/index.ts'
import { GetNextExpectedCommandForAPrereviewerOnAReview } from './GetNextExpectedCommandForAPrereviewerOnAReview.ts'
import { GetPersonaChoice } from './GetPersonaChoice.ts'
import { GetReviewForInvitation } from './GetReviewForInvitation/index.ts'
import { GetReviewIdForInvitation } from './GetReviewIdForInvitation.ts'
import { HasAnEmailToInviteAuthorBeenSent } from './HasAnEmailToInviteAuthorBeenSent.ts'
import { HasAPrereviewerConfirmedTheirAuthorChoices } from './HasAPrereviewerConfirmedTheirAuthorChoices.ts'
import { HasInvitationBeenAccepted } from './HasInvitationBeenAccepted/index.ts'
import { HasInvitationBeenAcceptedByAnyone } from './HasInvitationBeenAcceptedByAnyone/index.ts'
import { HasInvitationBeenDeclined } from './HasInvitationBeenDeclined/index.ts'
import { ImportAuthorChoices } from './ImportAuthorChoices.ts'
import { ImportAuthorInviteForAPreprintReview } from './ImportAuthorInviteForAPreprintReview/index.ts'
import { RecordEmailSentToInviteAuthor } from './RecordEmailSentToInviteAuthor.ts'

export class AuthorInvites extends Context.Service<
  AuthorInvites,
  {
    acceptInvite: (
      args: Omit<Parameters<Commands.FromCommand<typeof AcceptInvite>>[0], 'reviewId'>,
    ) => ReturnType<Commands.FromCommand<typeof AcceptInvite>>
    choosePersona: Commands.FromCommand<typeof ChoosePersona>
    confirmAuthorChoices: Commands.FromCommand<typeof ConfirmAuthorChoices>
    declineInvite: DeclineInvite
    getAcceptedInvitations: GetAcceptedInvitations
    getConfirmedPersonaChoice: GetConfirmedPersonaChoice
    getPersonaChoice: Queries.FromOnDemandQuery<typeof GetPersonaChoice>
    getAuthorChoicesToConfirm: Queries.FromOnDemandQuery<typeof GetAuthorChoicesToConfirm>
    hasAPrereviewerConfirmedTheirAuthorChoices: Queries.FromOnDemandQuery<
      typeof HasAPrereviewerConfirmedTheirAuthorChoices
    >
    getReviewForInvitation: GetReviewForInvitation
    getReviewIdForInvitation: Queries.FromOnDemandQuery<typeof GetReviewIdForInvitation>
    getNextExpectedCommandForAPrereviewerOnAReview: Queries.FromOnDemandQuery<
      typeof GetNextExpectedCommandForAPrereviewerOnAReview
    >
    hasAnEmailToInviteAuthorBeenSent: Queries.FromOnDemandQuery<typeof HasAnEmailToInviteAuthorBeenSent>
    hasInvitationBeenAccepted: HasInvitationBeenAccepted
    hasInvitationBeenAcceptedByAnyone: HasInvitationBeenAcceptedByAnyone
    hasInvitationBeenDeclined: HasInvitationBeenDeclined
    recordEmailSentToInviteAuthor: Commands.FromStatelessCommand<typeof RecordEmailSentToInviteAuthor>
    importAuthorChoices: Commands.FromStatelessCommand<typeof ImportAuthorChoices>
    importAuthorInviteForAPreprintReview: ImportAuthorInviteForAPreprintReview
  }
>()('AuthorInvites') {}

export type { NextExpectedCommand } from './GetNextExpectedCommandForAPrereviewerOnAReview.ts'

export const authorInvitesLayer = Layer.effect(
  AuthorInvites,
  Effect.gen(function* () {
    const acceptInvite = yield* Commands.makeCommand(AcceptInvite)
    const getReviewIdForInvitation = yield* Queries.makeOnDemandQuery(GetReviewIdForInvitation)

    return {
      acceptInvite: flow(
        Effect.succeed,
        Effect.bind('reviewId', ({ invitationId }) => getReviewIdForInvitation(invitationId)),
        Effect.andThen(acceptInvite),
        Effect.catchTag('UnableToQuery', error => new Commands.UnableToHandleCommand({ cause: error })),
      ),
      choosePersona: yield* Commands.makeCommand(ChoosePersona),
      confirmAuthorChoices: yield* Commands.makeCommand(ConfirmAuthorChoices),
      declineInvite: yield* DeclineInvite,
      getAcceptedInvitations: yield* GetAcceptedInvitations,
      getConfirmedPersonaChoice: yield* GetConfirmedPersonaChoice,
      getPersonaChoice: yield* Queries.makeOnDemandQuery(GetPersonaChoice),
      getAuthorChoicesToConfirm: yield* Queries.makeOnDemandQuery(GetAuthorChoicesToConfirm),
      hasAPrereviewerConfirmedTheirAuthorChoices: yield* Queries.makeOnDemandQuery(
        HasAPrereviewerConfirmedTheirAuthorChoices,
      ),
      getReviewForInvitation: yield* GetReviewForInvitation,
      getReviewIdForInvitation,
      getNextExpectedCommandForAPrereviewerOnAReview: yield* Queries.makeOnDemandQuery(
        GetNextExpectedCommandForAPrereviewerOnAReview,
      ),
      hasAnEmailToInviteAuthorBeenSent: yield* Queries.makeOnDemandQuery(HasAnEmailToInviteAuthorBeenSent),
      hasInvitationBeenAccepted: yield* HasInvitationBeenAccepted,
      hasInvitationBeenAcceptedByAnyone: yield* HasInvitationBeenAcceptedByAnyone,
      hasInvitationBeenDeclined: yield* HasInvitationBeenDeclined,
      recordEmailSentToInviteAuthor: yield* Commands.makeStatelessCommand(RecordEmailSentToInviteAuthor),
      importAuthorChoices: yield* Commands.makeStatelessCommand(ImportAuthorChoices),
      importAuthorInviteForAPreprintReview: yield* ImportAuthorInviteForAPreprintReview,
    }
  }),
)
