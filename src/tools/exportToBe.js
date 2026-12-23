import { toRedText } from './makeExpectedError';
import { MatcherError } from './MatcherError';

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
export function expectToBe(name, received, expected) {
  if (received !== expected) {
    throw new MatcherError(toRedText(name), received, expected);
  }
  return true;
}
