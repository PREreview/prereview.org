import { Array, Effect, Match } from 'effect'
import type { UrlParams } from 'effect/http'
import { format } from 'fp-ts-routing'
import { Locale } from '../../../Context.ts'
import { Clubs } from '../../../Domain/Clubs/index.ts'
import { PreprintReviews } from '../../../Domain/PreprintReviews/index.ts'
import { Preprints, type IndeterminatePreprintId } from '../../../Domain/Preprints/index.ts'
import { FeatureFlags } from '../../../FeatureFlags.ts'
import * as Routes from '../../../routes.ts'
import { LoggedInUser } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { RedirectResponse, type Response } from '../../Response/index.ts'
import { RouteForCommand } from '../RouteForCommand.ts'
import * as AddToAClubForm from './AddToAClubForm.ts'
import { renderAddToAClubPage } from './AddToAClubPage.ts'

export const AddToAClubPage: ({
  preprintId,
}: {
  preprintId: IndeterminatePreprintId
}) => Effect.Effect<Response, never, Clubs | FeatureFlags | Locale | LoggedInUser | Preprints | PreprintReviews> =
  Effect.fn('ReviewAPreprintFlow.AddToAClubPage')(
    function* ({ preprintId }) {
      const clubs = yield* Clubs
      const featureFlags = yield* FeatureFlags
      const locale = yield* Locale
      const user = yield* LoggedInUser
      const preprints = yield* Preprints
      const preprintReviews = yield* PreprintReviews

      if (!featureFlags.canClubLeadsAddReviewsToClubs) {
        return yield* PageNotFound
      }

      const ledClubs = yield* clubs.getClubsThatAPrereviewerLeads(user.orcid)

      if (!Array.isReadonlyArrayNonEmpty(ledClubs)) {
        return yield* PageNotFound
      }

      const preprint = yield* preprints.getPreprintTitle(preprintId)

      if (preprint._tag === 'WithdrawnPreprintTitle') {
        return RedirectResponse({ location: format(Routes.writeReviewMatch.formatter, { id: preprint.id }) })
      }
      const choice = yield* preprintReviews.checkIfUserCanAddToAClub({ preprintId: preprint.id, orcidId: user.orcid })

      const form = AddToAClubForm.fromChoice(choice)

      return renderAddToAClubPage({ clubs: ledClubs, form, locale, preprint })
    },
    (result, { preprintId }) =>
      Effect.catchTags(result, {
        PreprintIsNotFound: () => PageNotFound,
        PreprintIsUnavailable: () => HavingProblemsPage,
        PreprintReviewNotFound: () =>
          Effect.succeed(RedirectResponse({ location: format(Routes.writeReviewMatch.formatter, { id: preprintId }) })),
        UnableToQuery: () => HavingProblemsPage,
      }),
  )

export const AddToAClubSubmission: ({
  body,
  preprintId,
}: {
  body: UrlParams.UrlParams
  preprintId: IndeterminatePreprintId
}) => Effect.Effect<Response, never, Clubs | FeatureFlags | Locale | LoggedInUser | Preprints | PreprintReviews> =
  Effect.fn('ReviewAPreprintFlow.AddToAClubSubmission')(
    function* ({ body, preprintId }) {
      const clubs = yield* Clubs
      const featureFlags = yield* FeatureFlags
      const locale = yield* Locale
      const user = yield* LoggedInUser
      const preprints = yield* Preprints
      const preprintReviews = yield* PreprintReviews

      if (!featureFlags.canClubLeadsAddReviewsToClubs) {
        return yield* PageNotFound
      }

      const ledClubs = yield* clubs.getClubsThatAPrereviewerLeads(user.orcid)

      if (!Array.isReadonlyArrayNonEmpty(ledClubs)) {
        return yield* PageNotFound
      }

      const preprint = yield* preprints.getPreprintTitle(preprintId)

      if (preprint._tag === 'WithdrawnPreprintTitle') {
        return RedirectResponse({ location: format(Routes.writeReviewMatch.formatter, { id: preprint.id }) })
      }

      const form = AddToAClubForm.fromBody(body)

      return yield* Match.valueTags(form, {
        CompletedForm: Effect.fnUntraced(function* (form: AddToAClubForm.CompletedForm) {
          if (form.addToClub === 'not-a-club-review') {
            yield* preprintReviews.markReviewAsNotInAClub({ preprintId: preprint.id, orcidId: user.orcid })
          } else {
            yield* preprintReviews.addReviewToAClub({
              preprintId: preprint.id,
              orcidId: user.orcid,
              clubId: form.addToClub,
            })
          }

          const nextExpectedCommand = yield* preprintReviews.getNextExpectedCommand({
            preprintId: preprint.id,
            orcidId: user.orcid,
          })

          return RedirectResponse({ location: RouteForCommand(nextExpectedCommand).href({ preprintId: preprint.id }) })
        }),
        InvalidForm: Effect.fnUntraced(function* (form: AddToAClubForm.InvalidForm) {
          return yield* Effect.succeed(renderAddToAClubPage({ clubs: ledClubs, form, locale, preprint }))
        }),
      })
    },
    (result, { preprintId }) =>
      Effect.catchTags(result, {
        PreprintIsNotFound: () => PageNotFound,
        PreprintIsUnavailable: () => HavingProblemsPage,
        PreprintReviewNotFound: () =>
          Effect.succeed(RedirectResponse({ location: format(Routes.writeReviewMatch.formatter, { id: preprintId }) })),
        UnableToHandleCommand: () => HavingProblemsPage,
        UnableToQuery: () => HavingProblemsPage,
        UnknownClub: () => HavingProblemsPage,
      }),
  )
