import { expect, test, type Page } from '@playwright/test';
import { openHomepage } from './helpers/homepage';

const findRecording = (page: Page) => page.getByLabel('Optagelse fra Nembadminton uden lyd', { exact: true });
const state = (page: Page) => findRecording(page).evaluate((video: HTMLVideoElement) => ({
  time: video.currentTime, duration: video.duration, paused: video.paused, ended: video.ended,
}));

/** The recording has one button; its name and visible text follow what the recording is doing. */
async function expectButton(page: Page, text: 'Pause' | 'Afspil' | 'Afspil igen') {
  const button = page.getByRole('button', { name: /, optagelse$/ });
  await expect(button).toHaveCount(1);
  await expect(button).toHaveAccessibleName(`${text}, optagelse`);
  await expect(button).toHaveText(text);
  return button;
}

async function expectPlaying(page: Page) {
  const { time } = await state(page);
  await expect.poll(async () => (await state(page)).time).toBeGreaterThan(time);
}

async function expectStandingStill(page: Page) {
  const { time } = await state(page);
  await page.waitForTimeout(400);
  expect((await state(page)).time).toBe(time);
}

/** The recording lasts 11 seconds, so jump close to the end and let it finish. */
async function finish(page: Page) {
  await findRecording(page).evaluate((video: HTMLVideoElement) => { video.currentTime = video.duration - 0.3; });
  await expect.poll(async () => (await state(page)).ended).toBe(true);
}

test.describe('recording', () => {
  test.beforeEach(openHomepage);

  test('plays once by itself, silently and inline, in the version made for the screen', async ({ page }, testInfo) => {
    await expect(findRecording(page)).toBeVisible();
    await expectPlaying(page);
    expect(await findRecording(page).evaluate((video: HTMLVideoElement) => ({
      muted: video.muted, inline: video.playsInline, width: video.videoWidth, height: video.videoHeight,
    }))).toEqual({
      muted: true, inline: true, ...(testInfo.project.name === 'mobile' ? { width: 780, height: 1400 } : { width: 1920, height: 1200 }),
    });
    await expect(page.getByText('Villads står på et for lavt hold. Træneren bytter to spillere, og tjekket er OK. Klub og spillere er opdigtede.', { exact: true })).toBeVisible();

    await finish(page);
    await expectStandingStill(page);
    const { time, duration } = await state(page);
    expect(time).toBeCloseTo(duration, 1);
  });

  test('one button pauses, resumes and replays by pointer', async ({ page }) => {
    await expectPlaying(page);
    await (await expectButton(page, 'Pause')).click();
    await expectButton(page, 'Afspil');
    await expectStandingStill(page);
    const paused = await state(page);

    await (await expectButton(page, 'Afspil')).click();
    await expectButton(page, 'Pause');
    await expectPlaying(page);
    expect((await state(page)).time).toBeGreaterThan(paused.time);

    await finish(page);
    await (await expectButton(page, 'Afspil igen')).click();
    await expectButton(page, 'Pause');
    await expectPlaying(page);
    expect((await state(page)).time).toBeLessThan(paused.duration / 2);
  });

  test('one button pauses, resumes and replays by keyboard and keeps visible focus', async ({ page }) => {
    await expectPlaying(page);
    await page.getByRole('main').getByRole('link', { name: 'Se, hvordan det virker', exact: true }).focus();
    await page.keyboard.press('Tab');
    const button = await expectButton(page, 'Pause');
    await expect(button).toBeFocused();
    expect(await button.evaluate(element => getComputedStyle(element).outlineStyle)).not.toBe('none');

    await page.keyboard.press('Enter');
    await expectButton(page, 'Afspil');
    await expectStandingStill(page);
    await page.keyboard.press('Space');
    await expectButton(page, 'Pause');
    await expectPlaying(page);

    await finish(page);
    await expectButton(page, 'Afspil igen');
    await expect(button).toBeFocused();
    await page.keyboard.press('Enter');
    await expectButton(page, 'Pause');
    await expectPlaying(page);
    expect((await state(page)).time).toBeLessThan(5);
  });

  test('the finding is visible without scrolling', async ({ page }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    const viewport = mobile ? { width: 393, height: 727 } : { width: 1440, height: 900 };
    await page.setViewportSize(viewport);
    await expectPlaying(page);
    // Where the first frame shows "Niveau", "Fejl" and the line naming Villads, as shares of the uncropped picture.
    const finding = mobile ? { left: 0.06, top: 0.07, right: 0.94, bottom: 0.225 } : { left: 0.585, top: 0.51, right: 0.985, bottom: 0.6 };
    const { frame, shown } = await findRecording(page).evaluate((video: HTMLVideoElement, finding) => {
      const { left, top, right, bottom, width, height } = video.getBoundingClientRect();
      const style = getComputedStyle(video);
      if (style.objectFit !== 'cover') throw new Error('Measure the finding again: the recording is no longer cropped with "cover"');
      const scale = Math.max(width / video.videoWidth, height / video.videoHeight);
      const [x, y] = style.objectPosition.split(' ').map(share => parseFloat(share) / 100);
      const pictureLeft = left + (width - video.videoWidth * scale) * x;
      const pictureTop = top + (height - video.videoHeight * scale) * y;
      return {
        frame: { left, top, right, bottom },
        shown: {
          left: pictureLeft + finding.left * video.videoWidth * scale,
          top: pictureTop + finding.top * video.videoHeight * scale,
          right: pictureLeft + finding.right * video.videoWidth * scale,
          bottom: pictureTop + finding.bottom * video.videoHeight * scale,
        },
      };
    }, finding);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(shown.left).toBeGreaterThanOrEqual(Math.max(frame.left, 0));
    expect(shown.top).toBeGreaterThanOrEqual(Math.max(frame.top, 0));
    expect(shown.right).toBeLessThanOrEqual(Math.min(frame.right, viewport.width));
    expect(shown.bottom).toBeLessThanOrEqual(Math.min(frame.bottom, viewport.height));
  });

  test('turning a phone or resizing the window changes to the version made for the new width', async ({ page }, testInfo) => {
    const mobile = testInfo.project.name === 'mobile';
    const videoWidth = () => findRecording(page).evaluate((video: HTMLVideoElement) => video.videoWidth);
    await expectPlaying(page);
    await page.setViewportSize(mobile ? { width: 851, height: 393 } : { width: 500, height: 900 });
    await expect.poll(videoWidth).toBe(mobile ? 1920 : 780);
    await expectButton(page, 'Pause');
    await expectPlaying(page);

    await (await expectButton(page, 'Pause')).click();
    await page.setViewportSize(mobile ? { width: 393, height: 727 } : { width: 1440, height: 900 });
    await expect.poll(videoWidth).toBe(mobile ? 780 : 1920);
    await expectButton(page, 'Afspil');
    await expectStandingStill(page);
  });
});

test('the recording\'s button offers "Afspil" when the browser blocks autoplay', async ({ page, context, baseURL }) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      return navigator.userActivation.hasBeenActive ? play.call(this) : Promise.reject(new DOMException('Autoplay blocked', 'NotAllowedError'));
    };
  });
  const errors: Error[] = [];
  page.on('pageerror', error => errors.push(error));
  await openHomepage({ page, context, baseURL });
  const button = await expectButton(page, 'Afspil');
  await expectStandingStill(page);
  await button.click();
  await expectButton(page, 'Pause');
  await expectPlaying(page);
  expect(errors).toEqual([]);
});

test.describe('recording with animations turned off', () => {
  test.use({ reducedMotion: 'reduce' });
  test.beforeEach(openHomepage);

  test('only the still shows until the visitor presses "Afspil"', async ({ page }) => {
    await expect(findRecording(page)).toBeVisible();
    await page.waitForLoadState('load');
    await expectButton(page, 'Afspil');
    await expectStandingStill(page);
    expect((await state(page)).time).toBe(0);
    await expect.poll(() => page.locator('figure').filter({ has: findRecording(page) }).locator('img')
      .evaluate((still: HTMLImageElement) => still.naturalWidth)).toBeGreaterThan(0);

    await (await expectButton(page, 'Afspil')).click();
    await expectButton(page, 'Pause');
    await expectPlaying(page);
  });
});
