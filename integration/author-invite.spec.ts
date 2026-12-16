import {
  areLoggedIn,
  canLogIn,
  expect,
  hasAnUnverifiedEmailAddress,
  hasAVerifiedEmailAddress,
  invitedMyselfToBeADatasetReviewAuthor,
  invitedToBeADatasetReviewAuthor,
  invitedToBeAnAuthor,
  test,
} from './base.ts'

test.extend(canLogIn).extend(hasAVerifiedEmailAddress).extend(invitedToBeADatasetReviewAuthor)(
  'can accept an invite to appear on a PREreview of a dataset',
  async ({ page }) => {
    const opener = page.waitForEvent('popup')
    await page.getByRole('link', { name: 'Be listed as an author' }).click()
    page = await opener

    await expect(page.getByRole('main')).toContainText('Authored by Red Wolf and 2 other authors')

    await page.getByRole('button', { name: 'Start now' }).click()
    await page.getByLabel('Josiah Carberry').check()
    await page.getByRole('button', { name: 'Save and continue' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Check your details')
    await expect(page.getByRole('main')).toContainText('Published name Josiah Carberry')

    await page.getByRole('button', { name: 'Update PREreview' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Name added')

    await page.getByRole('link', { name: 'see the PREreview' }).click()

    await expect(page.getByRole('main')).toContainText('Authored by Red Wolf, Josiah Carberry, and 1 other author')
  },
)

test.extend(canLogIn).extend(hasAVerifiedEmailAddress).extend(invitedToBeAnAuthor)(
  'can accept an invite to appear on a PREreview of a preprint',
  async ({ page }) => {
    const opener = page.waitForEvent('popup')
    await page.getByRole('link', { name: 'Be listed as an author' }).click()
    page = await opener

    await expect(page.getByRole('main')).toContainText('Authored by Red Wolf and 1 other author')

    await page.getByRole('button', { name: 'Start now' }).click()
    await page.getByLabel('Josiah Carberry').check()
    await page.getByRole('button', { name: 'Save and continue' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Check your details')
    await expect(page.getByRole('main')).toContainText('Published name Josiah Carberry')

    await page.getByRole('button', { name: 'Update PREreview' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Name added')

    await page.getByRole('link', { name: 'see the PREreview' }).click()

    await expect(page.getByRole('main')).toContainText('Authored by Red Wolf and Josiah Carberry')
  },
)

test.extend(invitedToBeADatasetReviewAuthor)('can choose a locale before starting', async ({ page }) => {
  const opener = page.waitForEvent('popup')
  await page.getByRole('link', { name: 'Be listed as an author' }).click()
  page = await opener

  await page.getByRole('link', { name: 'português (Brasil)' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aparecer como autor')
})

test.extend(invitedToBeADatasetReviewAuthor)(
  'can decline an invite to appear on a PREreview of a dataset',
  async ({ page }) => {
    await page.getByRole('link', { name: 'declining this invitation' }).click()

    await page.getByRole('button', { name: 'Decline the invitation' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Invitation declined')
  },
)

test.extend(invitedToBeAnAuthor)('can decline an invite to appear on a PREreview of a preprint', async ({ page }) => {
  await page.getByRole('link', { name: 'declining this invitation' }).click()

  await page.getByRole('button', { name: 'Decline the invitation' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Invitation declined')
})

test.extend(canLogIn).extend(invitedToBeADatasetReviewAuthor)(
  "can't decline an invite once it has been accepted",
  async ({ page: emailPage }) => {
    const opener = emailPage.waitForEvent('popup')
    await emailPage.getByRole('link', { name: 'Be listed as an author' }).click()
    const page = await opener

    await page.getByRole('button', { name: 'Start now' }).click()

    await expect(page.getByRole('group', { name: 'What name would you like to use?' })).toBeVisible()

    await emailPage.getByRole('link', { name: 'declining this invitation' }).click()

    await expect(emailPage.getByRole('heading', { level: 1 })).toHaveText('Page not found')
  },
)

test.extend(invitedToBeADatasetReviewAuthor)('can choose a locale before declining an invite', async ({ page }) => {
  await page.getByRole('link', { name: 'declining this invitation' }).click()

  await page.getByRole('link', { name: 'português (Brasil)' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Recusar o convite')
})

test.extend(canLogIn).extend(areLoggedIn).extend(hasAVerifiedEmailAddress).extend(invitedToBeADatasetReviewAuthor)(
  'can accept an invite using a pseudonym',
  async ({ page }) => {
    const opener = page.waitForEvent('popup')
    await page.getByRole('link', { name: 'Be listed as an author' }).click()
    page = await opener

    await expect(page.getByRole('main')).toContainText('Authored by Red Wolf and 2 other authors')

    await page.getByRole('button', { name: 'Start now' }).click()
    await page.getByLabel('Orange Panda').check()
    await page.getByRole('button', { name: 'Save and continue' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Check your details')
    await expect(page.getByRole('main')).toContainText('Published name Orange Panda')

    await page.getByRole('button', { name: 'Update PREreview' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Name added')

    await page.getByRole('link', { name: 'see the PREreview' }).click()

    await expect(page.getByRole('main')).toContainText('Authored by Red Wolf, Orange Panda, and 1 other author')
  },
)

test.extend(canLogIn).extend(areLoggedIn).extend(hasAVerifiedEmailAddress).extend(invitedToBeADatasetReviewAuthor)(
  'are returned to the next step if you have already started the flow',
  async ({ page: emailPage }) => {
    const opener1 = emailPage.waitForEvent('popup')
    await emailPage.getByRole('link', { name: 'Be listed as an author' }).click()
    const page1 = await opener1

    await page1.getByRole('button', { name: 'Start now' }).click()
    await page1.getByLabel('Josiah Carberry').check()
    await page1.getByRole('button', { name: 'Save and continue' }).click()

    const opener2 = emailPage.waitForEvent('popup')
    await emailPage.getByRole('link', { name: 'Be listed as an author' }).click()
    const page2 = await opener2

    await expect(page2.getByRole('main')).toContainText('Authored by Red Wolf and 2 other authors')

    await page2.getByRole('button', { name: 'Start now' }).click()

    await expect(page2.getByRole('main')).toContainText('As you’ve already started')

    await page2.getByRole('button', { name: 'Continue' }).click()

    await expect(page2.getByRole('heading', { level: 1 })).toHaveText('Check your details')
  },
)

test.extend(canLogIn).extend(areLoggedIn).extend(invitedMyselfToBeADatasetReviewAuthor)(
  "don't appear twice if you invited yourself",
  async ({ page }) => {
    const opener = page.waitForEvent('popup')
    await page.getByRole('link', { name: 'Be listed as an author' }).click()
    page = await opener

    await expect(page.getByRole('main')).toContainText('Authored by Josiah Carberry and 2 other authors')

    await page.getByRole('button', { name: 'Start now' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Name added')

    await page.getByRole('link', { name: 'see the PREreview' }).click()

    await expect(page.getByRole('main')).toContainText('Authored by Josiah Carberry and 1 other author')
  },
)

test.extend(canLogIn).extend(areLoggedIn).extend(hasAVerifiedEmailAddress).extend(invitedToBeADatasetReviewAuthor)(
  "don't appear twice if you accept multiple invites",
  async ({ page: emailPage, emails }) => {
    const opener1 = emailPage.waitForEvent('popup')
    await emailPage.getByRole('link', { name: 'Be listed as an author' }).click()
    const page1 = await opener1

    await expect(page1.getByRole('main')).toContainText('Authored by Red Wolf and 2 other authors')

    await page1.getByRole('button', { name: 'Start now' }).click()

    await emailPage.setContent(String(emails[1]?.html))
    const opener2 = emailPage.waitForEvent('popup')
    await emailPage.getByRole('link', { name: 'Be listed as an author' }).click()
    const page2 = await opener2

    await expect(page2.getByRole('main')).toContainText('Authored by Red Wolf and 2 other authors')

    await page2.getByRole('button', { name: 'Start now' }).click()
    await page2.getByLabel('Josiah Carberry').check()
    await page2.getByRole('button', { name: 'Save and continue' }).click()
    await page2.getByRole('button', { name: 'Update PREreview' }).click()
    await page2.getByRole('link', { name: 'see the PREreview' }).click()

    await expect(page2.getByRole('main')).toContainText('Authored by Red Wolf and Josiah Carberry')
  },
)

test.extend(canLogIn).extend(areLoggedIn).extend(hasAVerifiedEmailAddress).extend(invitedToBeADatasetReviewAuthor)(
  'can change the name after previewing',
  async ({ page }) => {
    const opener = page.waitForEvent('popup')
    await page.getByRole('link', { name: 'Be listed as an author' }).click()
    page = await opener

    await page.getByRole('button', { name: 'Start now' }).click()
    await page.getByLabel('Josiah Carberry').check()
    await page.getByRole('button', { name: 'Save and continue' }).click()

    await expect(page.getByRole('main')).toContainText('Published name Josiah Carberry')

    await page.getByRole('link', { name: 'Change name' }).click()
    await page.getByLabel('Orange Panda').check()
    await page.getByRole('button', { name: 'Save and continue' }).click()

    await expect(page.getByRole('main')).toContainText('Published name Orange Panda')
  },
)

test.extend(canLogIn).extend(areLoggedIn).extend(invitedToBeADatasetReviewAuthor)(
  'have to choose a name',
  async ({ javaScriptEnabled, page }) => {
    await page.goto('/author-invites/ccc27378-d568-42a5-b8e6-a7830478165d/start-now', {
      waitUntil: 'commit',
    })
    await page.getByRole('button', { name: 'Start now' }).click()

    await page.getByRole('button', { name: 'Save and continue' }).click()

    if (javaScriptEnabled) {
      await expect(page.getByRole('alert', { name: 'There is a problem' })).toBeFocused()
    } else {
      await expect(page.getByRole('alert', { name: 'There is a problem' })).toBeInViewport()
    }
    await expect(page.getByRole('group', { name: 'What name would you like to use?' })).toHaveAttribute(
      'aria-invalid',
      'true',
    )

    await page.getByRole('link', { name: 'Select the name that you would like to use' }).click()

    await expect(page.getByLabel('Josiah Carberry')).toBeFocused()
  },
)

test.extend(canLogIn).extend(areLoggedIn).extend(invitedToBeADatasetReviewAuthor)(
  'can use the invite email address',
  async ({ page }) => {
    const opener = page.waitForEvent('popup')
    await page.getByRole('link', { name: 'Be listed as an author' }).click()
    page = await opener

    await page.getByRole('button', { name: 'Start now' }).click()
    await page.getByLabel('Josiah Carberry').check()
    await page.getByRole('button', { name: 'Save and continue' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contact details')

    await page.getByLabel('jcarberry@example.com').check()
    await page.getByRole('button', { name: 'Save and continue' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Check your details')
  },
)

test.extend(canLogIn).extend(areLoggedIn).extend(invitedToBeADatasetReviewAuthor)(
  'can use a different email address',
  async ({ emails, javaScriptEnabled, page }) => {
    const opener1 = page.waitForEvent('popup')
    await page.getByRole('link', { name: 'Be listed as an author' }).click()
    page = await opener1

    await page.getByRole('button', { name: 'Start now' }).click()
    await page.getByLabel('Josiah Carberry').check()
    await page.getByRole('button', { name: 'Save and continue' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contact details')

    await page.getByLabel('A different one').check()
    await page.getByLabel('What is your email address?').fill('notjcarberry@example.com')
    await page.getByRole('button', { name: 'Save and continue' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verify your email address')

    await page.setContent(String(emails.at(-1)?.html))

    const opener2 = page.waitForEvent('popup')
    await page.getByRole('link', { name: 'Verify email address' }).click()
    page = await opener2

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Check your details')
    if (javaScriptEnabled) {
      await expect(page.getByRole('alert', { name: 'Success' })).toBeFocused()
    } else {
      await expect(page.getByRole('alert', { name: 'Success' })).toBeInViewport()
    }

    await page.reload()

    await expect(page.getByRole('alert', { name: 'Success' })).toBeHidden()
  },
)

test.extend(canLogIn).extend(areLoggedIn).extend(hasAnUnverifiedEmailAddress).extend(invitedToBeADatasetReviewAuthor)(
  'have to verify your email address',
  async ({ emails, javaScriptEnabled, page }) => {
    const opener1 = page.waitForEvent('popup')
    await page.getByRole('link', { name: 'Be listed as an author' }).click()
    page = await opener1

    await page.getByRole('button', { name: 'Start now' }).click()
    await page.getByLabel('Josiah Carberry').check()
    await page.getByRole('button', { name: 'Save and continue' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contact details')
    await expect(page.getByLabel('A different one')).toBeChecked()
    await expect(page.getByLabel('What is your email address?')).toHaveValue('jcarberry@example.com')

    await page.getByRole('button', { name: 'Save and continue' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Verify your email address')

    await page.setContent(String(emails.at(-1)?.html))

    const opener2 = page.waitForEvent('popup')
    await page.getByRole('link', { name: 'Verify email address' }).click()
    page = await opener2

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Check your details')
    if (javaScriptEnabled) {
      await expect(page.getByRole('alert', { name: 'Success' })).toBeFocused()
    } else {
      await expect(page.getByRole('alert', { name: 'Success' })).toBeInViewport()
    }
  },
)

test.extend(canLogIn).extend(areLoggedIn).extend(invitedToBeADatasetReviewAuthor)(
  'have to enter an email address',
  async ({ javaScriptEnabled, page }) => {
    const opener = page.waitForEvent('popup')
    await page.getByRole('link', { name: 'Be listed as an author' }).click()
    page = await opener

    await page.getByRole('button', { name: 'Start now' }).click()
    await page.getByLabel('Josiah Carberry').check()
    await page.getByRole('button', { name: 'Save and continue' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contact details')

    await page.getByRole('button', { name: 'Save and continue' }).click()

    if (javaScriptEnabled) {
      await expect(page.getByRole('alert', { name: 'There is a problem' })).toBeFocused()
    } else {
      await expect(page.getByRole('alert', { name: 'There is a problem' })).toBeInViewport()
    }
    await expect(page.getByRole('group', { name: 'What email address should we use?' })).toHaveAttribute(
      'aria-invalid',
      'true',
    )

    await page.getByRole('link', { name: 'Select the email address that you would like to use' }).click()

    await expect(page.getByLabel('jcarberry@example.com')).toBeFocused()

    await page.getByLabel('A different one').check()
    await page.getByRole('button', { name: 'Save and continue' }).click()

    if (javaScriptEnabled) {
      await expect(page.getByRole('alert', { name: 'There is a problem' })).toBeFocused()
    } else {
      await expect(page.getByRole('alert', { name: 'There is a problem' })).toBeInViewport()
    }
    await expect(page.getByLabel('What is your email address?')).toHaveAttribute('aria-invalid', 'true')

    await page.getByRole('link', { name: 'Enter your email address' }).click()

    await expect(page.getByLabel('What is your email address?')).toBeFocused()
  },
)

test.extend(canLogIn).extend(areLoggedIn).extend(invitedToBeADatasetReviewAuthor)(
  'have to enter a valid email address',
  async ({ javaScriptEnabled, page }) => {
    const opener = page.waitForEvent('popup')
    await page.getByRole('link', { name: 'Be listed as an author' }).click()
    page = await opener

    await page.getByRole('button', { name: 'Start now' }).click()
    await page.getByLabel('Josiah Carberry').check()
    await page.getByRole('button', { name: 'Save and continue' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contact details')

    await page.getByLabel('A different one').check()
    await page.getByLabel('What is your email address?').fill('not an email address')
    await page.getByRole('button', { name: 'Save and continue' }).click()

    if (javaScriptEnabled) {
      await expect(page.getByRole('alert', { name: 'There is a problem' })).toBeFocused()
    } else {
      await expect(page.getByRole('alert', { name: 'There is a problem' })).toBeInViewport()
    }
    await expect(page.getByLabel('What is your email address?')).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByLabel('What is your email address?')).toHaveValue('not an email address')

    await page
      .getByRole('link', { name: 'Enter an email address in the correct format, like name@example.com' })
      .click()

    await expect(page.getByLabel('What is your email address?')).toBeFocused()
  },
)
