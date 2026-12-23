import { MatcherError } from './MatcherError';
import { toRedText } from './makeExpectedError';

/**
 * Asserts that a value is defined (not undefined).
 * Throws a MatcherError with the given name label if undefined.
 *
 * @param {string} name - Label for the value in the error message.
 * @param {*} received - The value to check.
 * @returns {true}
 * @throws {MatcherError} If received is undefined.
 */
export function expectToBeDefined(name, received) {
  if (typeof received === 'undefined') {
    throw new MatcherError(`${toRedText(name)} Should be defined`, 'undefined', 'any');
  }
  return true;
}

