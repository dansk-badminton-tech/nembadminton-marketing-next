import { expect, type BrowserContext, type Page } from '@playwright/test';

export async function openHomepage({ page, context, baseURL }: { page: Page; context: BrowserContext; baseURL: string | undefined }) {
  // Cover popup requests too; page-local destination stubs can still override this.
  await context.route('**/*', route =>
    new URL(route.request().url()).origin === new URL(baseURL!).origin
      ? route.continue()
      : route.abort(),
  );
  await page.goto('/');
}

/** The focused control has an outline, lies inside the window and has nothing on top of it. */
export async function expectVisibleFocus(page: Page) {
  const focused = page.locator(':focus');
  await expect(focused).toHaveCount(1);
  // The page may still be scrolling to the control.
  await expect.poll(() => focused.evaluate(element => {
    const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(element);
    if (outlineStyle === 'none' || !parseFloat(outlineWidth)) return 'no outline';
    const outline = parseFloat(outlineWidth) + parseFloat(outlineOffset);
    // A link that wraps has one box per line.
    for (const { left, top, right, bottom } of element.getClientRects()) {
      if (left - outline < 0 || top - outline < 0 || right + outline > innerWidth || bottom + outline > innerHeight) return 'outside the window';
      const [x, y] = [(left + right) / 2, (top + bottom) / 2];
      // The middle and each side: the corners are round.
      for (const [pointX, pointY] of [[x, y], [left + 2, y], [right - 2, y], [x, top + 2], [x, bottom - 2]]) {
        const onTop = document.elementFromPoint(pointX, pointY);
        if (!element.contains(onTop)) return `covered by ${onTop?.outerHTML.slice(0, 80)}`;
      }
    }
    return 'visible';
  }), { message: `focus on "${await focused.innerText()}"` }).toBe('visible');
}
