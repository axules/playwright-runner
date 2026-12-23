import {
  toGreenText,
  toRedText,
} from './makeExpectedError';
import { MatcherError } from './MatcherError';

/**
 * Asserts that the page has a `networkListener` property initialized.
 *
 * @param {import("playwright").Page} page - The Playwright page to check.
 * @returns {true}
 * @throws {MatcherError} If page.networkListener is undefined.
 */
export function expectNetworkListener(page) {
  if (!page.networkListener) {
    throw new MatcherError(
      `${toRedText(page.networkListener)} is undefined.\nUse ${toGreenText('page.networkListener = new PageNetworkListener(page)')} after open this page`,
      'undefined',
      'PageNetworkListener object',
    );
  }
  return true;
}
