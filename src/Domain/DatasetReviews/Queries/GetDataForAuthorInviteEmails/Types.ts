import type { LanguageCode } from 'iso-639-1'
import type { Html } from '../../../../html.ts'
import type { EmailAddress, Name, Uuid } from '../../../../types/index.ts'
import type { Persona } from '../../../Prereviewers/index.ts'

export interface InvitationToAppear {
  readonly invitationId: Uuid.Uuid
  readonly name: Name.Name
  readonly emailAddress: EmailAddress.EmailAddress
}

export interface InvitationsToAppear {
  readonly inviter: Persona
  readonly subject: { readonly language: LanguageCode; readonly title: Html }
  readonly invitations: ReadonlyArray<InvitationToAppear>
}
