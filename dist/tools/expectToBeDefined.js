"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.expectToBeDefined = expectToBeDefined;
var _MatcherError = require("./MatcherError");
var _makeExpectedError = require("./makeExpectedError");
/**
 * Asserts that a value is defined (not undefined).
 * Throws a MatcherError with the given name label if undefined.
 *
 * @param {string} name - Label for the value in the error message.
 * @param {*} received - The value to check.
 * @returns {true}
 * @throws {MatcherError} If received is undefined.
 */
function expectToBeDefined(name, received) {
  if (typeof received === 'undefined') {
    throw new _MatcherError.MatcherError(`${(0, _makeExpectedError.toRedText)(name)} Should be defined`, 'undefined', 'any');
  }
  return true;
}