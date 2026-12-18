import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { _electron } from 'playwright-core'

const profile = await mkdtemp(join(tmpdir(), 'chroma-smoke-'))
const app = await _electron.launch({
  args: ['.', `--user-data-dir=${profile}`],
  env: { ...process.env, FISSION_API_KEY: '', FISSION_SEND_DEV: '0' },
})

try {
  const page = await app.firstWindow()
  page.setDefaultTimeout(8_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.getByText('Local preview', { exact: true }).waitFor()
  assert.equal(await page.locator('.swatch').count(), 5)
  assert.equal(await page.locator('#count').textContent(), '0')
  assert.equal(await page.locator('#permission').isVisible(), false)

  // A failed storage write cannot count as a successful save.
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new Error('Storage unavailable') }
  })
  await page.locator('#save').click()
  await page.getByText('Could not save changes to this device.').waitFor()
  assert.equal(await page.locator('#payload').isVisible(), false)
  await page.reload()
  await page.getByText('Local preview', { exact: true }).waitFor()
  await page.locator('#save').click()
  await page.getByText('Recorded locally. No data sent.').waitFor()
  assert.match(await page.locator('#payload').innerText(), /palette\.saved.+electron/)
  assert.equal(await page.locator('#count').textContent(), '1')

  await page.keyboard.press('ArrowRight')
  await page.getByText('Blue hour').waitFor()
  await page.locator('#collection').click()
  await page.getByText('Citrus coast').waitFor()
  await page.locator('#save').click()
  assert.equal(await page.locator('#count').textContent(), '0')
  await page.getByText('Removing a palette records no event.').waitFor()
  assert.equal(await page.locator('#payload').isVisible(), false)
  assert.deepEqual(errors, [])
  console.log('Electron window, persistence, opt-in defaults and offline recording passed.')
} finally {
  await app.close()
  await rm(profile, { recursive: true, force: true, maxRetries: 3 })
}
