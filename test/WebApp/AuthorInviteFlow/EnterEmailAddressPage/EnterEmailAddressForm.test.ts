import { Result } from 'effect'
import { UrlParams } from 'effect/http'
import { EmailAddress } from '../../../../src/types/EmailAddress.ts'
import { Uuid } from '../../../../src/types/Uuid.ts'
import * as _ from '../../../../src/WebApp/AuthorInviteFlow/EnterEmailAddressPage/EnterEmailAddressForm.ts'
import { describe, expect, it } from '../../../vitest.ts'

const invitationId = Uuid('5bd1c6b4-2b1e-4a8f-9a55-8f6d0b8c2c11')

describe('fromBody', () => {
  describe('with invited addresses', () => {
    it.each<[string, UrlParams.Input, ReturnType<typeof _.fromBody>]>([
      [
        'empty',
        {},
        new _.InvalidForm({
          useInvitedAddress: Result.fail(new _.Missing()),
          otherEmailAddress: Result.succeed(undefined),
        }),
      ],
      [
        'unknown choice',
        { useInvitedAddress: 'yes' },
        new _.InvalidForm({
          useInvitedAddress: Result.fail(new _.Missing()),
          otherEmailAddress: Result.succeed(undefined),
        }),
      ],
      ['invited address', { useInvitedAddress: invitationId }, new _.UseInvitedAddress({ invitationId })],
      [
        'invited address, ignoring another address',
        { useInvitedAddress: invitationId, otherEmailAddress: 'not an email address' },
        new _.UseInvitedAddress({ invitationId }),
      ],
      [
        'another address',
        { useInvitedAddress: 'no', otherEmailAddress: '  \n jcarberry@example.com \t \n' },
        new _.UseOtherAddress({ emailAddress: EmailAddress('jcarberry@example.com') }),
      ],
      [
        'another address, missing',
        { useInvitedAddress: 'no', otherEmailAddress: ' \n \t ' },
        new _.InvalidForm({ useInvitedAddress: Result.succeed('no'), otherEmailAddress: Result.fail(new _.Missing()) }),
      ],
      [
        'another address, invalid',
        { useInvitedAddress: 'no', otherEmailAddress: 'not an email address' },
        new _.InvalidForm({
          useInvitedAddress: Result.succeed('no'),
          otherEmailAddress: Result.fail(new _.Invalid({ value: 'not an email address' })),
        }),
      ],
    ])('%s', (_name, input, expected) => {
      const actual = _.fromBody(UrlParams.fromInput(input), { hasInvitedAddresses: true })

      expect(actual).toStrictEqual(expected)
    })
  })

  describe('without invited addresses', () => {
    it.each<[string, UrlParams.Input, ReturnType<typeof _.fromBody>]>([
      [
        'empty',
        {},
        new _.InvalidForm({ useInvitedAddress: Result.succeed('no'), otherEmailAddress: Result.fail(new _.Missing()) }),
      ],
      [
        'an address',
        { otherEmailAddress: 'jcarberry@example.com' },
        new _.UseOtherAddress({ emailAddress: EmailAddress('jcarberry@example.com') }),
      ],
      [
        'an invalid address',
        { otherEmailAddress: 'not an email address' },
        new _.InvalidForm({
          useInvitedAddress: Result.succeed('no'),
          otherEmailAddress: Result.fail(new _.Invalid({ value: 'not an email address' })),
        }),
      ],
      [
        'an invited address chosen anyway',
        { useInvitedAddress: invitationId, otherEmailAddress: 'jcarberry@example.com' },
        new _.UseOtherAddress({ emailAddress: EmailAddress('jcarberry@example.com') }),
      ],
    ])('%s', (_name, input, expected) => {
      const actual = _.fromBody(UrlParams.fromInput(input), { hasInvitedAddresses: false })

      expect(actual).toStrictEqual(expected)
    })
  })
})
