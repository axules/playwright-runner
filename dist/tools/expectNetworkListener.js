"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.expectNetworkListener = expectNetworkListener;
var _makeExpectedError = require("./makeExpectedError");
var _MatcherError = require("./MatcherError");
/**
 * Asserts that the page has a `networkListener` property initialized.
 *
 * @param {import("playwright").Page} page - The Playwright page to check.
 * @returns {true}
 * @throws {MatcherError} If page.networkListener is undefined.
 */
function expectNetworkListener(page) {
  if (!page.networkListener) {
    throw new _MatcherError.MatcherError(`${(0, _makeExpectedError.toRedText)(page.networkListener)} is undefined.\nUse ${(0, _makeExpectedError.toGreenText)('page.networkListener = new PageNetworkListener(page)')} after open this page`, 'undefined', 'PageNetworkListener object');
  }
  return true;
}