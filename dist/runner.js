"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.PageRunner = void 0;
var _test = require("@playwright/test");
var _makeExpectedError = require("./tools/makeExpectedError");
var _MatcherError = require("./tools/MatcherError");
var _utils = require("./tools/utils");
var _lodash = _interopRequireDefault(require("lodash.isstring"));
var _isFunction = require("./tools/isFunction");
var _expectNetworkListener = require("./tools/expectNetworkListener");
var _exportToBe = require("./tools/exportToBe");
var _runnerBasement = require("./runnerBasement");
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
/** @typedef {string|import("playwright").Locator} LocatorOrString */

/**
 * Asserts that `page.networkListener` is attached and currently recording
 * (`page.networkListener.active === true`).
 *
 * @param {import("playwright").Page} page - The Playwright page to check.
 * @returns {true}
 * @throws {MatcherError} If `page.networkListener` is missing or not active.
 */
function expectNetworkListenerIsActive(page) {
  (0, _expectNetworkListener.expectNetworkListener)(page);
  if (!page.networkListener.active) {
    throw new _MatcherError.MatcherError(`networkListener is not active.\nUse ${(0, _makeExpectedError.toGreenText)('toListenNetwork()')} before action that should send request to activate listening.\n And ${(0, _makeExpectedError.toGreenText)('toStopListenNetwork()')} after checking`, 'page.networkListener.active=false', 'page.networkListener.active=true');
  }
  return true;
}
class PageRunner extends _runnerBasement.PageRunnerBasement {
  /**
   * Asserts that an element is visible. Alias for {@link seeElement}.
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  seeElement(selector = undefined) {
    return this._pushAction(this.seeElement, async () => {
      await (0, _test.expect)(this.find(selector)).toBeVisible();
    });
  }

  /**
   * Asserts that an element is hidden on the page.
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  dontSeeElement(selector = undefined) {
    return this._pushAction(this.dontSeeElement, async () => {
      await (0, _test.expect)(this.find(selector)).toBeHidden();
    });
  }

  /**
   * Asserts that a set of elements has an expected count.
   *
   * @param {number} count - Expected number of matching elements.
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  expectElementsNumber(count, selector = undefined) {
    return this._pushAction(this.expectElementsNumber, async () => {
      await (0, _test.expect)(this.find(selector)).toHaveCount(count);
    });
  }

  /**
   * Asserts that an element is enabled.
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  expectEnabled(selector = undefined) {
    return this._pushAction(this.expectEnabled, async () => {
      await (0, _test.expect)(this.find(selector)).toBeEnabled();
    });
  }

  /**
   * Asserts that a checkbox or radio element is checked.
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  expectChecked(selector = undefined) {
    return this._pushAction(this.expectChecked, async () => {
      await (0, _test.expect)(this.find(selector)).toBeChecked();
    });
  }

  /**
   * Asserts that a checkbox or radio element is not checked.
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  expectNotChecked(selector = undefined) {
    return this._pushAction(this.expectNotChecked, async () => {
      await (0, _test.expect)(this.find(selector)).not.toBeChecked();
    });
  }

  /**
   * Asserts that an element is disabled.
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  expectDisabled(selector = undefined) {
    return this._pushAction(this.expectDisabled, async () => {
      await (0, _test.expect)(this.find(selector)).toBeDisabled();
    });
  }

  /**
   * Asserts that an element is visible. Alias for `seeElement`.
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  expectVisible(selector = undefined) {
    return this._pushAction(this.expectVisible, async () => {
      await (0, _test.expect)(this.find(selector)).toBeVisible();
    });
  }

  /**
   * Asserts that an element is hidden. Alias for `dontSeeElement`.
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  expectHidden(selector = undefined) {
    return this._pushAction(this.expectHidden, async () => {
      await (0, _test.expect)(this.find(selector)).toBeHidden();
    });
  }

  /**
   * Asserts that an element has the expected CSS styles.
   *
   * @param {Object} styles - Map of CSS property names to expected values (e.g., `{ display: 'flex' }`).
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  expectStyles(styles, selector = undefined) {
    return this._pushAction(this.expectStyles, async () => {
      const target = this.find(selector);
      await (0, _utils.promiseFlow)(Object.entries(styles).map(([key, value]) => (0, _test.expect)(target).toHaveCSS(key, value)));
      // const expectedCss = styles.map(el => el.split(':')).reduce((R, [k, v]) => Object.assign(R, { [k.trim()]: v.trim() }), {});
      // const currentCss = await getStyles(target, Object.keys(expectedCss));
      // const result = Object.entries(expectedCss)
      //   .reduce((R, [key, expected]) => {
      //     const current = currentCss[key];
      //     if (expected instanceof RegExp ? !current.match(expected) : current != expected) {
      //       R.push([key, current, expected]);
      //     }
      //     return R;
      //   }, []);
      // if (result.length > 0) {
      //   const received = [];
      //   const expected = [];
      //   result.forEach(([k, r, e], i) => {
      //     received.push(`${i + 1}. ${k}: ${r};`);
      //     expected.push(`${i + 1}. ${k}: ${e};`);
      //   });
      //   expectToBe(`${selector} Styles:`, received.join('\n'), expected.join('\n'));
      // }
    });
  }

  /**
   * Asserts that an element has the expected CSS class.
   *
   * @param {string} className - Expected class name. A leading dot is stripped.
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  expectCssClass(className, selector = undefined) {
    return this._pushAction(this.expectCssClass, async () => {
      await (0, _test.expect)(this.find(selector)).toContainClass(className.replace(/^[.]/, ''));
    });
  }

  /**
   * Asserts that an element does not have the given CSS class.
   *
   * @param {string} className - Class name that must not be present. A leading dot is stripped.
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  dontExpectCssClass(className, selector = undefined) {
    return this._pushAction(this.expectCssClass, async () => {
      await (0, _test.expect)(this.find(selector)).not.toContainClass(className.replace(/^[.]/, ''));
    });
  }

  /**
   * Asserts that an element has the expected attributes.
   *
   * @param {Object<string, string|RegExp>} attr - Map of attribute names to expected values.
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  expectAttributes(attr, selector = undefined) {
    return this._pushAction(this.expectAttributes, async () => {
      const target = this.find(selector);
      await (0, _utils.promiseFlow)(Object.entries(attr).map(([key, value]) => (0, _test.expect)(target).toHaveAttribute(key, value)));
      // const currentAttr = await getAttributes(target, Object.keys(attr));
      // const result = Object.entries(attr)
      //   .reduce((R, [key, expected]) => {
      //     const current = currentAttr[key];
      //     if (expected instanceof RegExp ? !current.match(expected) : current != expected) {
      //       R.push([key, current, expected]);
      //     }
      //     return R;
      //   }, []);
      // if (result.length > 0) {
      //   const received = [];
      //   const expected = [];
      //   result.forEach(([k, r, e], i) => {
      //     received.push(`${i + 1}. ${k}=${r}`);
      //     expected.push(`${i + 1}. ${k}=${e}`);
      //   });
      //   expectToBe(`${selector} Attributes:`, received.join('\n'), expected.join('\n'));
      // }
    });
  }

  /**
   * Clicks an element.
   * https://playwright.dev/docs/api/class-locator#locator-click
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @param {Object} [options] - Playwright click options.
   * @returns {this} runner instance for further chaining.
   */
  click(selector = undefined, options = undefined) {
    return this._pushAction(this.click, async () => {
      await this.findFirst(selector).click(options);
    });
  }

  /**
   * Clicks an element identified by its visible text content.
   * Uses the `*:@text(text)` selector syntax to find the element.
   *
   * @param {string} text - The visible text content of the element to click.
   * @param {LocatorOrString} [parent] - Optional parent selector to scope the form fields.
   * @param {Object} [options] - Playwright click options.
   * @returns {this} runner instance for further chaining.
   */
  clickContent(text, parent = undefined, options = undefined) {
    return this._pushAction(this.clickContent, async () => {
      await this.findFirst(this.find(`*:@text(${text})`, parent)).click(options);
    });
  }

  /**
   * Double-clicks an element.
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @param {Object} [options] - Playwright click options.
   * @returns {this} runner instance for further chaining.
   */
  doubleClick(selector = undefined, options = undefined) {
    return this._pushAction(this.doubleClick, async () => {
      await this.findFirst(selector).dblclick(options);
    });
  }

  /**
   * Fills an input field with the specified text.
   *
   * @param {LocatorOrString} selector - CSS selector for the input element.
   * @param {string} text - Text to fill into the input.
   * @param {Object} [options] - Playwright fill options.
   * @returns {this} runner instance for further chaining.
   */
  fill(selector, text, options = undefined) {
    return this._pushAction(this.fill, async () => {
      await this.findFirst(selector).fill(text, options);
    });
  }

  /**
   * Fills a form by mapping field `[name]` attributes to values.
   * For each entry in data, finds the input by `[name="key"]` and fills or clears it.
   *
   * @param {Object<string, string|null>} data - Map of field names to values. Falsy values clear the field.
   * @param {LocatorOrString} [parent] - Optional parent selector to scope the form fields.
   * @returns {this} runner instance for further chaining.
   */
  fillForm(data, parent) {
    return this._pushAction(this.fillForm, async () => {
      const form = this.find(parent);
      await (0, _utils.promiseFlow)(Object.entries(data).map(([name, value]) => async () => {
        const inputSelector = `[name="${name}"]`;
        const field = await form.locator(inputSelector).first();
        if (value) {
          await field.fill(String(value));
        } else {
          await field.clear();
        }
      }));
    });
  }

  /**
   * Internal helper: presses one or more keys on an optional target element or the page keyboard.
   *
   * @param {string|string[]} key - Key or array of keys to press sequentially.
   * @param {string} [element] - Optional CSS selector for the target element.
   * @returns {Promise<void>}
   * @protected
   */
  async _pressKey(key, element = undefined) {
    const target = element && this.find(element).first();
    const {
      keyboard
    } = this.currentPage;
    await (0, _utils.promiseFlow)((Array.isArray(key) ? key : [key]).map(el => (target || keyboard).press(el)));
  }

  /**
   * Presses one or more keys on an optional target element or the page keyboard.
   *
   * @param {string|string[]} key - Key or array of keys to press sequentially.
   * @param {LocatorOrString} [element] - Optional CSS selector for the target element.
   * @returns {this} runner instance for further chaining.
   */
  pressKey(key, element = undefined) {
    return this._pushAction(this.pressKey, async () => {
      await this._pressKey(key, element);
    });
  }

  /**
   * Presses the Enter key on an optional target element or the page keyboard.
   *
   * @param {LocatorOrString} [element] - Optional CSS selector for the target element.
   * @returns {this} runner instance for further chaining.
   */
  pressEnter(element = undefined) {
    return this._pushAction(this.pressEnter, async () => {
      await this._pressKey('Enter', element);
    });
  }

  /**
   * Presses the Escape key on an optional target element or the page keyboard.
   *
   * @param {LocatorOrString} [element] - Optional CSS selector for the target element.
   * @returns {this} runner instance for further chaining.
   */
  pressEsc(element = undefined) {
    return this._pushAction(this.pressEsc, async () => {
      await this._pressKey('Escape', element);
    });
  }

  /**
   * Presses the Tab key on an optional target element or the page keyboard.
   *
   * @param {LocatorOrString} [element] - Optional CSS selector for the target element.
   * @returns {this} runner instance for further chaining.
   */
  pressTab(element = undefined) {
    return this._pushAction(this.pressTab, async () => {
      await this._pressKey('Tab', element);
    });
  }

  /**
   * Presses the Space key on an optional target element or the page keyboard.
   *
   * @param {LocatorOrString} [element] - Optional CSS selector for the target element.
   * @returns {this} runner instance for further chaining.
   */
  pressSpace(element = undefined) {
    return this._pushAction(this.pressSpace, async () => {
      await this._pressKey('Space', element);
    });
  }

  /**
   * Asserts that an element contains the expected text.
   *
   * @param {string|RegExp} text - Expected text content (or regex pattern).
   * @param {LocatorOrString} [element] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  expectText(text, element = undefined) {
    return this._pushAction(this.expectText, async () => {
      await (0, _test.expect)(this.find(element)).toContainText(text);
    });
  }

  /**
   * Asserts that an element does NOT contain the expected text.
   *
   * @param {string|RegExp} text - Text or pattern that should NOT be present.
   * @param {LocatorOrString} [element] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  dontExpectText(text, element = undefined) {
    return this._pushAction(this.dontExpectText, async () => {
      await (0, _test.expect)(this.find(element)).not.toContainText(text);
    });
  }

  /**
   * Asserts that an element has the exact expected text.
   *
   * @param {string|RegExp} text - Expected exact text content (or regex pattern).
   * @param {LocatorOrString} [element] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  expectExactText(text, element = undefined) {
    return this._pushAction(this.expectExactText, async () => {
      await (0, _test.expect)(this.find(element)).toHaveText(text);
    });
  }

  /**
   * Asserts that an input field has the expected value.
   *
   * @param {LocatorOrString} field - CSS selector for the input element.
   * @param {string} value - Expected input value.
   * @returns {this} runner instance for further chaining.
   */
  expectValue(field, value) {
    return this._pushAction(this.expectValue, async () => {
      await (0, _test.expect)(this.find(field)).toHaveValue(value);
      // const targetValue = await target.evaluate(el => el.value);
      // if (!matchString(targetValue, value, strict)) {
      //   expectToBe(field, targetValue, strict ? value : `contains '${value}'`);
      // }
    });
  }

  /**
   * Asserts that the current page URL matches the given URL or pattern.
   * Supports wildcard prefixes: strings starting with a star slash match the
   * current origin plus the rest of the string; strings starting with a double
   * star slash match any URL ending with (and containing) the rest.
   *
   * @param {string|RegExp} urlOrPath - URL string, RegExp, or wildcard pattern.
   * @returns {this} runner instance for further chaining.
   */
  expectUrl(urlOrPath) {
    return this._pushAction(this.expectUrl, async () => {
      if ((0, _lodash.default)(urlOrPath) && urlOrPath.startsWith('*/')) {
        await (0, _test.expect)(this.currentPage).toHaveURL(this.currentUrl.origin + urlOrPath.slice(1));
      } else if ((0, _lodash.default)(urlOrPath) && urlOrPath.startsWith('**/')) {
        await (0, _test.expect)(this.currentPage).toHaveURL(new RegExp(`.+${urlOrPath.slice(2)}`));
      } else {
        await (0, _test.expect)(this.currentPage).toHaveURL(urlOrPath);
      }
    });
  }

  /**
   * Asserts that the current page URL contains the expected query parameters.
   *
   * NOTE: the implementation reads each key with `params[key]` on a
   * `URLSearchParams` object, which always yields `undefined`, so the assertion
   * fails for any non-empty `expectedParams`. Use `params.get(key)` instead.
   *
   * @param {Object} expectedParams - Map of query parameter names to expected values.
   * @returns {this} runner instance for further chaining.
   */
  expectQueryParams(expectedParams) {
    return this._pushAction(this.expectQueryParams, async () => {
      const errors = [];
      try {
        await (0, _test.expect)(this.currentPage).toHaveURL(url => {
          const params = url.searchParams;
          Object.entries(expectedParams).forEach(([key, val]) => {
            if (String(params[key]) !== String(val)) {
              errors.push(`Param: ${key};\nExpected: ${val};\nActual: ${val}`);
            }
          }, []);
          return errors.length === 0;
        });
      } catch (e) {
        console.error(e.message);
        const error = new Error(errors.join('\n'));
        error.cause = e;
        throw error;
      }
    });
  }

  /**
   * Clears an input field.
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  clear(selector = undefined) {
    return this._pushAction(this.clear, async () => {
      await this.find(selector).clear();
    });
  }

  /**
   * Selects option values in a `<select>` element.
   *
   * @param {LocatorOrString} selector - CSS selector for the `<select>` element.
   * @param {string|string[]|Object|Array<{value?: string, label?: string, index?: number}>} values -
   *   Value(s) to select; passed to Playwright's `selectOption`.
   * @returns {this} runner instance for further chaining.
   */
  select(selector, values) {
    return this._pushAction(this.select, async () => {
      await this.find(selector).selectOption(values);
    });
  }

  /**
   * Focuses on an element.
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  focus(selector = undefined) {
    return this._pushAction(this.focus, async () => {
      await this.find(selector).focus();
    });
  }

  /**
   * Removes focus from an element (blur).
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  blur(selector = undefined) {
    return this._pushAction(this.blur, async () => {
      await this.find(selector).blur();
    });
  }

  /**
   * Drags an element to a target element.
   *
   * @param {LocatorOrString} selector - CSS selector for the element to drag.
   * @param {string} target - CSS selector for the drop target.
   * @param {Object} [options] - Playwright drag-to options.
   * @returns {this} runner instance for further chaining.
   * @see https://playwright.dev/docs/api/class-locator#locator-drag-to
   */
  dragTo(selector, target, options = undefined) {
    return this._pushAction(this.dragTo, async () => {
      await this.find(selector || undefined).dragTo(this.find(target), options);
    });
  }

  /**
   * Performs a drop action on an element with the given payload.
   *
   * @param {LocatorOrString} selector - CSS selector for the drop target element.
   * @param {Object} payload - Data to drop.
   * @param {Object} [options] - Playwright drop options.
   * @returns {this} runner instance for further chaining.
   * @see https://playwright.dev/docs/api/class-locator#locator-drop
   */
  drop(selector, payload, options = undefined) {
    return this._pushAction(this.drop, async () => {
      await this.find(selector || undefined).drop(payload, options);
    });
  }

  /**
   * Highlights an element in the browser (Playwright debug feature).
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  highlight(selector = undefined) {
    return this._pushAction(this.highlight, async () => {
      // https://playwright.dev/docs/api/class-locator#locator-highlight
      await this.find(selector).highlight();
    });
  }

  /**
   * Removes the highlight from an element.
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  highlightOff(selector = undefined) {
    return this._pushAction(this.highlightOff, async () => {
      // https://playwright.dev/docs/api/class-locator#locator-hide-highlight
      await this.find(selector).hideHighlight();
    });
  }

  /**
   * Hovers over an element.
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @returns {this} runner instance for further chaining.
   */
  hover(selector = undefined) {
    return this._pushAction(this.hover, async () => {
      await this.find(selector).hover();
    });
  }

  /**
   * Uploads file(s) to a file input element.
   *
   * @param {LocatorOrString} selector - CSS selector for the file input element.
   * @param {string|string[]} files - File path or array of file paths to upload.
   * @returns {this} runner instance for further chaining.
   */
  uploadFile(selector, files) {
    return this._pushAction(this.uploadFile, async () => {
      await this.find(selector).setInputFiles(Array.isArray(files) ? files : [files]);
    });
  }

  /**
   * Starts recording network requests/responses on the current page.
   * Requires `page.networkListener` to be attached beforehand.
   *
   * @returns {this} runner instance for further chaining.
   * @throws {MatcherError} If `page.networkListener` is missing.
   */
  listenNetwork() {
    return this._pushAction(this.listenNetwork, async () => {
      const page = this.currentPage;
      (0, _expectNetworkListener.expectNetworkListener)(page);
      page.networkListener.startListen();
    });
  }

  /**
   * Stops recording network requests/responses.
   *
   * @returns {this} runner instance for further chaining.
   */
  stopListenNetwork() {
    return this._pushAction(this.stopListenNetwork, async () => {
      const page = this.currentPage;
      (0, _expectNetworkListener.expectNetworkListener)(page);
      page.networkListener.stopListen();
    });
  }

  /**
   * Finds a network request by URL pattern and passes it to a matcher function.
   * Must be called between `listenNetwork()` and `stopListenNetwork()`.
   *
   * NOTE: the implementation reads `page.requests`, which `PageNetworkListener`
   * does not define (it stores records on the listener itself), and the
   * `timeout` value is only used in the error message — no wait is performed.
   *
   * @param {string|RegExp} url - URL or pattern to match.
   * @param {function(Request): Promise<void>|void} matcher - Async function that receives the matched Playwright Request object.
   * @param {number} [timeout=2000] - Only used to format the failure message (in milliseconds).
   * @returns {this} runner instance for further chaining.
   */
  matchRequest(url, matcher, timeout = 2000) {
    return this._pushAction(this.matchRequest, async () => {
      const page = this.currentPage;
      expectNetworkListenerIsActive(page);
      const isOk = (await page.requests.findRequests(url).length) > 0;
      if (!isOk) {
        (0, _exportToBe.expectToBe)(`${url}\nRequest is sent for ${timeout / 1000}s`, 'false', 'true');
      }
      const request = page.requests.findRequests(url).pop();
      await matcher(request.request());
    });
  }

  /**
   * Finds a network response by URL pattern and passes it to a matcher function.
   * Must be called between `listenNetwork()` and `stopListenNetwork()`.
   *
   * NOTE: the implementation reads `page.requests`, which `PageNetworkListener`
   * does not define (it stores records on the listener itself), and the
   * `timeout` value is only used in the error message — no wait is performed.
   *
   * @param {string|RegExp} url - URL or pattern to match.
   * @param {function(Response): Promise<void>|void} matcher -
   *   Async function that receives the matched Playwright Response object.
   * @param {number} [timeout=10000] - Only used to format the failure message (in milliseconds).
   * @returns {this} runner instance for further chaining.
   */
  matchResponse(url, matcher, timeout = 10000) {
    return this._pushAction(this.matchResponse, async () => {
      const page = this.currentPage;
      expectNetworkListenerIsActive(page);
      const isOk = (await page.requests.findRequests(url, true).length) > 0;
      if (!isOk) {
        (0, _exportToBe.expectToBe)(`${url}\nRequest is finished for ${timeout / 1000}s`, 'false', 'true');
      }
      const request = page.requests.findRequests(url, true).pop();
      await matcher(request.response());
    });
  }

  /**
   * Resolves a possibly relative URL against the current page URL.
   * Root-relative paths are appended to the origin; other relative paths are
   * appended to the origin plus the current pathname.
   *
   * @param {string} url - Absolute, root-relative, or relative URL.
   * @returns {string} Absolute URL.
   * @protected
   */
  _enhanceUrl(url) {
    if (/^https?:\/\//i.test(url)) return url;
    const {
      currentUrl
    } = this;
    if (url.startsWith('/')) return `${currentUrl.origin}${url}`;
    return `${currentUrl.origin}${currentUrl.pathname}/${url}`;
  }

  /**
   * Asserts the browser context cookies.
   *
   * - When `checks` is an object, each entry is matched against the cookie
   *   with the same `name`; values may be a string (strict equality), a
   *   `RegExp`, or a predicate function receiving the cookie.
   * - When `checks` is a function, it is called as `checks({ cookies, page, expect })` and
   *   must return a truthy value.
   *
   * @param {Object<string, string|RegExp|function(Object): (boolean|Promise<boolean>)>|function({ cookies: Object[], page: import("playwright").Page, expect: import("@playwright/test").Expect }): (boolean|Promise<boolean>)} expected - Expected cookie object or predicate.
   * @returns {this} runner instance for further chaining.
   */
  expectCookie(expected) {
    return this._pushAction(this.expectCookie, async () => {
      const cookies = await this.context.cookies();
      if (typeof expected === 'object') {
        const allCheckPromises = Object.entries(expected).map(async ([key, expected]) => {
          const currentCookie = cookies.find(it => it.name === key);
          if ((0, _isFunction.isFunction)(expected)) {
            const result = await expected(currentCookie);
            _test.expect.soft(result, `Cookie [${key}] did not pass check with value [${currentCookie?.value}]`).toBeTruthy();
          } else if (expected instanceof RegExp) {
            const result = expected.test(currentCookie?.value);
            _test.expect.soft(result, `Cookie [${key}] did not pass check [${expected}] with value [${currentCookie?.value}]`).toBeTruthy();
          } else {
            _test.expect.soft(currentCookie?.value, `Cookie [${key}]: current [${currentCookie?.value}] !== [${expected}] expected`).toBe(expected);
          }
        });
        await Promise.all(allCheckPromises);
        const {
          errors
        } = _test.test.info();
        if (errors.length > 0) {
          const messageError = errors.map(it => it.message).join('\n');
          throw new Error(messageError);
        }
      } else if ((0, _isFunction.isFunction)(expected)) {
        (0, _test.expect)(expected({
          cookies,
          page: this.currentPage,
          expect: _test.expect
        })).toBeTruthy();
      }
    });
  }

  /**
   * Makes an HTTP fetch request relative to the current page's origin.
   *
   * Unlike most methods this is NOT queued: it executes immediately and must be
   * awaited directly (`await runner.fetch('/api')`).
   *
   * @param {string} url - URL (absolute, root-relative, or relative).
   * @param {Object} [options={}] - Fetch options.
   * @returns {Promise<import("playwright").APIResponse>}
   */
  async fetch(url, options = {}) {
    const fullUrl = this._enhanceUrl(url);
    this.log('fetch', fullUrl);
    return this.apiContext.fetch(fullUrl, options);
  }

  /**
   * Asserts the result of an HTTP fetch queued in the action chain.
   *
   * @param {string} url - URL (absolute, root-relative, or relative to the current page).
   * @param {Object} [options] - Fetch options passed to {@link fetch}.
   * @param {number|{ status?: number, data?: string|Object, containsData?: Object|Object[], check?: function(import("playwright").APIResponse): (void|Promise<void>) }|function(import("playwright").APIResponse): (void|Promise<void>)} expected -
   *   Expected status code, expectation object, or a check function.
   * @returns {this} runner instance for further chaining.
   * @throws {Error} If `expected` is not provided.
   */
  expectFetch(url, options, expected) {
    return this._pushAction(this.expectFetch, async () => {
      if (!expected) {
        throw new Error('expected is required');
      }
      const result = await this.fetch(url, options);
      if (Number.isInteger(expected) || expected.status) {
        (0, _test.expect)(result.status()).toBe(expected.status || expected);
      }
      if (expected.data) {
        if ((0, _lodash.default)(expected.data)) {
          const data = await result.text();
          (0, _test.expect)(data).toBe(expected.data);
        } else {
          const data = await result.json();
          (0, _test.expect)(data).toEqual(expected.data);
        }
      }
      if (expected.containsData) {
        const data = await result.json();
        if (Array.isArray(expected.containsData)) {
          (0, _test.expect)(data).toEqual(_test.expect.arrayContaining(expected.containsData));
        } else {
          (0, _test.expect)(data).toMatchObject(expected.containsData);
        }
      }
      if ((0, _isFunction.isFunction)(expected)) {
        await expected(result);
      }
      if (expected.check) {
        await expected.check(result);
      }
    });
  }
}
exports.PageRunner = PageRunner;