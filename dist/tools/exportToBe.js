"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.expectToBe = expectToBe;
var _makeExpectedError = require("./makeExpectedError");
var _MatcherError = require("./MatcherError");
/**
 * Asserts that a received value strictly equals an expected value.
 * Throws a MatcherError with the given name label if they differ.
 *
 * @param {string} name - Label for the value in the error message.
 * @param {*} received - The actual value.
 * @param {*} expected - The expected value.
 * @returns {true}
 * @throws {MatcherError} If received !== expected.
 */
function expectToBe(name, received, expected) {
  if (received !== expected) {
    throw new _MatcherError.MatcherError((0, _makeExpectedError.toRedText)(name), received, expected);
  }
  return true;
}