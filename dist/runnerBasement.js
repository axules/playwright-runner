"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.PageRunnerBasement = void 0;
var _utils = require("./tools/utils");
var _test = require("@playwright/test");
var _resolveCssLocator = require("./tools/resolveCssLocator");
var _lodash = _interopRequireDefault(require("lodash.isstring"));
var _fs = _interopRequireDefault(require("fs"));
var _diffImages = require("./tools/diffImages");
var _ShotMatchError = _interopRequireDefault(require("./tools/ShotMatchError"));
var _expectToBeDefined = require("./tools/expectToBeDefined");
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
class PageRunnerBasement {
  /**
   * Creates a new runner instance (factory method).
   * When called on a subclass, returns an instance of that subclass.
   *
   * @param {import("playwright").Page|import("playwright").Locator} initialLocator - Page or Locator to start from.
   * @param {{ debug?: boolean }} [options={}] - Configuration options.
   * @param {boolean} [options.debug=false] - Enables debug logging with timestamps.
   * @returns {new this}
   */
  static new(initialLocator, options) {
    return new this(initialLocator, options);
  }

  /**
   * Tracks the `self` reference used by the `_withRunnerClone` proxy.
   *
   * @param {Object} params - Additional properties merged into the clone descriptor.
   * @returns {{ runner: this } & Object} Descriptor including a lazy `runner` getter.
   * @protected
   */
  _withRunnerClone(params) {
    const self = this;
    return {
      get runner() {
        return self.clone();
      },
      ...params
    };
  }

  /**
   * Constructs a PageRunner instance.
   *
   * Accepts either a Playwright Page (automatically wraps it with `page.locator('html')`)
   * or a Playwright Locator as the initial locator.
   * Initializes the internal state: action queue, locator stack, debug logger.
   *
   * @param {import("playwright").Page|import("playwright").Locator} initialLocator - Page or Locator to start from.
   * @param {{ debug?: boolean }} [options={}] - Configuration options.
   * @param {boolean} [options.debug=false] - Enables debug logging with timestamps.
   * @throws {Error} If initialLocator is not provided.
   */
  constructor(initialLocator, options = {}) {
    if (!initialLocator) {
      throw new Error('Initial locator should be defined');
    }
    if (!initialLocator.locator) {
      throw new Error('Initial locator should be Page or Locator');
    }
    const locator = (0, _utils.isPage)(initialLocator) ? initialLocator.locator('html') : initialLocator;
    this.init = () => {
      const {
        debug = false
      } = options;
      this._config = options;
      this._instanceId = crypto.randomUUID();
      this.runCallerCounter = 0;
      this._locatorsWay = [locator];
      this.actionsPull = [];
      this.jestExpect = _test.expect;
      if (debug) {
        // eslint-disable-next-line no-console
        this.log = (...args) => console.log(new Date().toISOString().replace('T', ' ').slice(10, 23), ...args);
      }
    };
    this.init();
    this.log('New runner created', locator, options);
  }

  /**
   * Creates a shallow clone of this runner instance.
   *
   * The clone is built with the same constructor, options and initial locator,
   * then given a reference to the same `_locatorsWay` array (shared locator
   * stack, not a copy) and a fresh `actionsPull` queue.
   *
   * @returns {this} A new runner instance sharing the locator stack.
   */
  clone() {
    const cloned = new this.constructor(this.initialLocator, this._config);
    cloned._locatorsWay = this._locatorsWay;
    return cloned;
  }

  /**
   * Wraps an action function with error enrichment and debug logging.
   *
   * On failure, augments the error with the method name, current locator,
   * and original stack trace for easier debugging.
   *
   * @param {Function} caller - Reference to the calling method (used for naming and stack trace).
   * @param {Function} action - Async function implementing the step logic.
   * @param {Error} initError - Error object capturing the initial stack trace.
   * @returns {Function} Wrapped async function that logs and enriches errors.
   * @protected
   */
  _createMatcher(caller, action, initError) {
    return async (...args) => {
      const {
        debug
      } = this._config;
      const counter = `          ${this.runCallerCounter++}`.slice(-10);
      // if (typeof global.expect !== 'undefined') {
      //   global.expect.getState().assertionCalls += 1;
      // }
      const linkToCaller = debug ? initError.stack?.split('\n')?.[1] : '';
      try {
        this.log(`Action ${counter}:`, caller.name, 'in', this.currentLocator);
        if (debug) {
          // eslint-disable-next-line no-console
          console.log(linkToCaller);
        }
        return await action(...args);
      } catch (error) {
        this.log(`Action ${counter} [`, caller.name, '] failed', linkToCaller);
        if (debug) {
          console.error(error);
        }
        error.stack = initError.stack;
        error.message = ['', `Method: ${initError.message}`, `Current locator: ${this.currentLocator}`, 'Message:', error.message, error.stack].join('\n');
        throw error;
      } finally {
        this.log(`Action ${counter} [`, caller.name, '] finished');
      }
    };
  }

  /**
   * Appends a step to the action queue (this.actionsPull).
   *
   * Wraps the nextAction in a matcher for error handling and logging.
   * Steps are chained sequentially: each step waits for the previous one to resolve.
   * Returns `this` to enable fluent API chaining.
   *
   * @param {Function} caller - Reference to the calling method (used for error context and logging).
   * @param {Function} nextAction - Async function implementing the step's logic.
   * @returns {this} runner instance for method chaining.
   * @throws {Error} If caller is not provided.
   */
  _pushAction(caller, nextAction) {
    if (!caller) {
      throw new Error('Caller is undefined!');
    }
    const initError = new Error(caller.name);
    Error.captureStackTrace(initError, caller);
    const nextMatcher = this._createMatcher(caller, nextAction, initError);
    if (this.actionsPull.length > 0) {
      const last = this.actionsPull[this.actionsPull.length - 1];
      this.actionsPull.push(last.then(payload => nextMatcher(this._withRunnerClone({
        payload
      }))));
    } else {
      this.actionsPull.push(Promise.resolve(nextMatcher(this._withRunnerClone({
        payload: undefined
      }))));
    }
    return this;
  }

  /**
   * Placeholder log function. Replaced by a console-based logger when `debug: true`.
   * Intentionally does nothing by default.
   */
  log() {}

  /**
   * Initializes internal state. Called automatically from the constructor.
   * Can be overridden or called again to reset state.
   */
  init() {}

  /**
   * Returns the current Playwright Locator (top of the locator stack).
   *
   * @returns {import("playwright").Locator}
   */
  get currentLocator() {
    return this._locatorsWay[this._locatorsWay.length - 1];
  }

  /**
   * Returns the initial Playwright Locator (first of the locator stack).
   *
   * @returns {import("playwright").Locator}
   */
  get initialLocator() {
    return this._locatorsWay[0];
  }

  /**
   * Returns the current Playwright Page extracted from the current locator.
   *
   * @returns {import("playwright").Page}
   */
  get currentPage() {
    this._page = this._page || (0, _utils.getPage)(this.currentLocator);
    return this._page;
  }

  /**
   * Returns the Playwright BrowserContext of the current page.
   *
   * @returns {import("playwright").BrowserContext}
   */
  get context() {
    return this.currentPage.context();
  }

  /**
   * Returns the current page URL as a URL object.
   *
   * @returns {URL}
   */
  get currentUrl() {
    return new URL(this.currentPage.url());
  }

  /**
   * Resolves a CSS selector string using the `:@method(arg)` syntax
   * against the current page (via `resolveCssLocator`).
   *
   * The `|>` shorthand syntax is not supported here.
   *
   * @param {LocatorOrString} locator - CSS selector with optional `:@method(arg)` directives.
   * @returns {import("playwright").Locator}
   */
  resolveLocator(locator) {
    return (0, _resolveCssLocator.resolveCssLocator)(this.currentPage, locator);
  }

  /**
   * Resolves a selector against a parent locator, the page root, or the
   * current locator, returning a Playwright Locator.
   *
   * - If `locatorOrSelector` is omitted, returns `this.currentLocator`.
   *   If a `parent` is given and no selector, resolves `parent` via `find(parent)`.
   * - If `parent` is provided, the selector is resolved against
   *   `this.find(parent)` (recursively resolved) instead of the current locator.
   * - If `parent` is omitted and `locatorOrSelector` is a string starting with
   *   `body` (followed by a non-word character), resolution starts from
   *   `this.currentPage` (page root); the leading `body` prefix is stripped.
   * - Otherwise, resolution starts from `this.currentLocator`.
   *
   * Accepts all selector formats supported by {@link resolveCssLocator}:
   * plain CSS strings (with optional `:@method(arg)` directives), arrays of
   * mixed strings and custom method descriptors, or raw Playwright Locators.
   * The `|>` shorthand syntax is not supported.
   *
   * @param {LocatorOrString|Array<string|{method: string, arg: string, node: string|null}>} [locatorOrSelector] -
   *   Optional selector or Locator. Supports `:@method(arg)` syntax.
   * @param {LocatorOrString|Array<string|{method: string, arg: string, node: string|null}>} [parent] -
   *   Optional selector or Locator used as parent. Supports `:@method(arg)` syntax.
   * @returns {import("playwright").Locator} The resolved Playwright Locator,
   *   or the current locator if no selector is given.
   *
   * @example
   * runner.within('div > div > div');
   * // returns the current locator unchanged: 'div > div > div'
   * runner.find();
   *
   * @example
   * runner.within('div > div > div');
   * // resolves against the current locator: 'div > div > div button:@text(Submit)'
   * runner.find('button:@text(Submit)');
   *
   * @example
   * runner.within('div > div > div');
   * // resolves from the page root (because starts with 'body'): 'body > .header'
   * runner.find('body > .header');
   *
   * @example
   * // resolves 'button:@text(Submit)' against 'div.header'
   * runner.find('button:@text(Submit)', 'div.header');
   */
  find(locatorOrSelector = undefined, parent = undefined) {
    const globalFind = (0, _lodash.default)(locatorOrSelector) && /^body(?![\w-])/.test(locatorOrSelector);
    const preparedLocator = globalFind ? locatorOrSelector.replace(/^body\s?>?/, '').trim() : locatorOrSelector;
    if (!preparedLocator) {
      return parent ? this.find(parent) : this.currentLocator;
    }
    const parentLocator = parent && this.find(parent) || globalFind && this.currentPage || this.currentLocator;
    return (0, _resolveCssLocator.resolveCssLocator)(parentLocator, preparedLocator);
  }

  /**
   * Resolves a selector and returns the first matching element.
   * Returns the resolved value as-is (instead of calling `.first()`) when it is
   * a Page, when the selector is `'body'`, or when it has no `.first` method.
   *
   * @param {LocatorOrString} [locatorOrSelector] - Optional selector or Locator.
   * @returns {import("playwright").Locator} The first matching locator, or the page.
   */
  findFirst(locatorOrSelector = undefined) {
    const result = this.find(locatorOrSelector);
    return (0, _utils.isPage)(result) || locatorOrSelector === 'body' || !result.first ? result : result.first();
  }

  /**
   * Internal helper: waits for the specified timeout in milliseconds.
   *
   * @param {number} timeout - Timeout in milliseconds.
   * @returns {Promise<void>}
   * @protected
   */
  async _waitTime(timeout) {
    if (timeout > 0) {
      await new Promise(resolve => setTimeout(resolve, timeout));
    }
  }

  /**
   * Enables await on the runner instance (Thenable interface).
   * Waits for all queued actions to finish before resolving.
   *
   * @param {Function} onFulfilled - Success callback.
   * @param {Function} onRejected - Error callback.
   * @returns {Promise<void>}
   */
  async then(onFulfilled, onRejected) {
    try {
      this.log('Actions in pull', this.actionsPull.length);
      // if (this.actionsPull.length > 0) {
      //   await this.actionsPull[this.actionsPull.length - 1];
      // }
      // onFulfilled();
      onFulfilled(this.actionsPull[this.actionsPull.length - 1]);
      this.log('Pull is finished');
    } catch (error) {
      error.__runner = this;
      onRejected(error);
    }
  }

  /**
   * Executes an arbitrary user function as a step in the chain.
   *
   * @param {function({runner?: this, page?: import('playwright').Page, expect?: import('@playwright/test').Expect})} func
   *   Async or sync function receiving an object with `runner` and `page`.
   * @returns {this} runner instance for further chaining.
   * @example
   * await PageRunner.new(page)
   *   .act(({ runner, page }) => {
   *     await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
   *   })
   *   .seeElement('.footer');
   */
  act(func) {
    return this._pushAction(this.act, async () => {
      await func(this._withRunnerClone({
        page: this.currentPage,
        expect: _test.expect
      }));
    });
  }

  /**
   * Pauses execution and opens Playwright's built-in debug panel.
   * Useful for interactive debugging during test development.
   *
   * @returns {this} runner instance for further chaining.
   */
  pause() {
    return this._pushAction(this.pause, async () => {
      await this.currentPage.pause();
    });
  }

  /**
   * Pauses execution for the specified timeout.
   * NOT recommended for production tests; prefer deterministic waits.
   *
   * @param {number} [timeout=500] - Timeout in milliseconds.
   * @returns {this} runner instance for further chaining.
   */
  waitTime(timeout = 500) {
    return this._pushAction(this.waitTime, async () => {
      await this._waitTime(timeout);
    });
  }

  /**
   * Triggers an action, then waits for a specific network request to complete.
   *
   * @param {Function|string|RegExp} checkRequest - Playwright-compatible request matcher.
   * @param {Function} triggerFn - Async function that triggers the request.
   * @returns {this} runner instance for further chaining.
   * @see https://playwright.dev/docs/api/class-page#page-wait-for-request
   */
  waitForRequestAfterTrigger(checkRequest, triggerFn) {
    return this._pushAction(this.waitForRequestAfterTrigger, async () => {
      // https://playwright.dev/docs/api/class-page#page-wait-for-request
      const requestToWait = this.currentPage.waitForRequest(checkRequest);
      await triggerFn(this._withRunnerClone({
        page: this.currentPage,
        waiter: requestToWait,
        expect: _test.expect
      }));
      await requestToWait;
    });
  }

  /**
   * Triggers an action, then waits for a specific network request to complete.
   *
   * @param {Function|string|RegExp} checkResponse - Playwright-compatible response matcher.
   * @param {Function} triggerFn - Async function that triggers the response.
   * @returns {this} runner instance for further chaining.
   * @see https://playwright.dev/docs/api/class-page#page-wait-for-response
   */
  waitForResponseAfterTrigger(checkResponse, triggerFn) {
    return this._pushAction(this.waitForResponseAfterTrigger, async () => {
      // https://playwright.dev/docs/api/class-page#page-wait-for-response
      const responseToWait = this.currentPage.waitForResponse(checkResponse);
      await triggerFn(this._withRunnerClone({
        page: this.currentPage,
        waiter: responseToWait,
        expect: _test.expect
      }));
      await responseToWait;
    });
  }

  /**
   * Waits for the given function to return a truthy value.
   *
   * NOTE: the implementation currently calls itself recursively instead of
   * Playwright's `page.waitForFunction`, so it does not work as documented.
   *
   * @param {Function|string} callback - Function or string expression to evaluate.
   * @returns {this} runner instance for further chaining.
   * @see https://playwright.dev/docs/api/class-page#page-wait-for-function
   */
  waitForFunction(callback) {
    return this._pushAction(this.waitForFunction, async () => {
      await this.waitForFunction(callback);
    });
  }

  /**
   * Moves back N steps in the locator stack.
   * If stepsNumber is greater than or equal to the stack depth, the stack is
   * reset to the initial locator (a warning is logged when there was more than
   * one entry).
   *
   * @param {number} [stepsNumber=1] - Number of steps to go back.
   * @returns {this} runner instance for further chaining.
   */
  withinBack(stepsNumber = 1) {
    return this._pushAction(this.withinBack, async () => {
      if (stepsNumber >= this._locatorsWay.length) {
        if (this._locatorsWay.length > 1) {
          console.warn('withinBack :: not enough steps');
        }
        this._locatorsWay = this._locatorsWay.slice(0, 1);
      } else {
        this._locatorsWay = this._locatorsWay.slice(0, this._locatorsWay.length - 1);
      }
    });
  }

  /**
   * Pushes a new locator onto the locator stack without awaiting.
   * Used internally by `within*` methods.
   *
   * @param {LocatorOrString} selector - CSS selector (supports `:@method(arg)` syntax).
   */
  pushLocator(selector) {
    this.log(this.currentLocator, '->', selector);
    this._locatorsWay.push(this.resolveLocator(selector));
  }

  /**
   * Pushes a new locator onto the locator stack, scoping subsequent actions
   * to the element matched by the selector.
   *
   * @param {LocatorOrString} selector - CSS selector (supports `:@method(arg)` syntax).
   * @returns {this} runner instance for further chaining.
   */
  within(selector) {
    return this._pushAction(this.within, async () => {
      this.pushLocator(selector);
    });
  }

  /**
   * Switches the current locator context to the `body` element.
   *
   * @returns {this} runner instance for further chaining.
   */
  withinBody() {
    return this._pushAction(this.withinBody, async () => {
      this.pushLocator('body');
    });
  }

  /**
   * Pushes a new locator resolved as a child of the current locator
   * using `find()` (CSS / `:@method(arg)` syntax only; no `|>` shorthand).
   *
   * @param {LocatorOrString} selector - Child selector.
   * @returns {this} runner instance for further chaining.
   */
  withinChild(selector) {
    return this._pushAction(this.withinChild, async () => {
      this.pushLocator(this.find(selector));
    });
  }

  /**
   * Resets the locator stack to the initial locator.
   *
   * @returns {this} runner instance for further chaining.
   */
  withinInitial() {
    return this._pushAction(this.withinInitial, async () => {
      this._locatorsWay = this._locatorsWay.slice(0, 1);
    });
  }

  /**
   * Logs the current locator to the console (for debugging).
   *
   * @returns {this} runner instance for further chaining.
   */
  sayWhere() {
    return this._pushAction(this.sayWhere, async () => {
      // eslint-disable-next-line no-console
      console.log('I am here: ', this.currentLocator);
    });
  }

  /**
   * Logs the full locator stack path to the console (for debugging).
   *
   * @returns {this} runner instance for further chaining.
   */
  sayFullPath() {
    return this._pushAction(this.sayFullPath, async () => {
      // eslint-disable-next-line no-console
      console.log(`I was here:\n${this._locatorsWay.join('\n')}`);
    });
  }

  /**
   * Logs a custom text message to the console during chain execution.
   *
   * @param {string} text - The message to display.
   * @returns {this} runner instance for further chaining.
   */
  say(text) {
    return this._pushAction(this.say, async () => {
      // eslint-disable-next-line no-console
      console.info(text);
    });
  }

  /**
   * Navigates the page to the specified URL.
   * Optionally waits for a selector to be visible after navigation.
   *
   * @param {string} url - The URL to navigate to.
   * @param {string} [waitForSelector] - Optional selector to wait for after navigation.
   * @param {Object} [options] - Playwright goto options (merged with `{ waitUntil: 'load' }`).
   * @returns {this} runner instance for further chaining.
   */
  goto(url, waitForSelector = undefined, options = undefined) {
    return this._pushAction(this.goto, async () => {
      await this.currentPage.goto(url, {
        waitUntil: 'load',
        ...options
      });
      if (waitForSelector) {
        await (0, _test.expect)(this.currentPage.locator(waitForSelector)).toBeVisible();
      }
    });
  }

  /**
   * Reloads the current page.
   * Optionally waits for a selector to be visible after reload.
   *
   * @param {string} [waitForSelector] - Optional selector to wait for after reload.
   * @param {Object} [options] - Playwright reload options.
   * @returns {this} runner instance for further chaining.
   */
  reloadPage(waitForSelector = undefined, options = undefined) {
    return this._pushAction(this.reloadPage, async () => {
      const {
        currentPage
      } = this;
      await currentPage.reload({
        waitUntil: 'load',
        ...options
      });
      if (waitForSelector) {
        await (0, _test.expect)(this.find(waitForSelector)).toBeVisible();
      }
    });
  }

  /**
   * Scrolls an element into view if it is not already visible.
   *
   * @param {LocatorOrString} [selector] - Optional CSS selector. Uses current locator if omitted.
   * @param {Object} [options] - Playwright scroll options.
   * @returns {this} runner instance for further chaining.
   */
  scrollIntoViewIfNeeded(selector = undefined, options = undefined) {
    return this._pushAction(this.scrollIntoViewIfNeeded, async () => {
      await this.find(selector).scrollIntoViewIfNeeded(options);
    });
  }

  /**
   * Takes a screenshot of the specified element and saves it.
   *
   * @param {LocatorOrString} selector - CSS selector for the element (required).
   * @param {string} name - Screenshot name / filename.
   * @returns {this} runner instance for further chaining.
   * @throws {MatcherError} If the selector is omitted.
   */
  saveShot(selector, name) {
    return this._pushAction(this.saveShot, async () => {
      let target = this.currentLocator;
      if (selector) {
        target = await this.find(selector);
      }
      (0, _expectToBeDefined.expectToBeDefined)(selector, target);
      await this.screenshotTool(target, name);
      // await target.dispose();
    });
  }

  /**
   * Takes a full-page screenshot and saves it.
   *
   * @param {string} name - Screenshot name / filename.
   * @returns {this} runner instance for further chaining.
   */
  savePageShot(name) {
    return this._pushAction(this.savePageShot, async () => {
      await this.screenshotTool(this.currentPage, {
        name,
        fullPage: true
      });
    });
  }

  /**
   * Compares an element's current screenshot with a reference image.
   * Saves the screenshot if no reference exists, or if `saveCurrent` or `updateShot` is set.
   * Throws a ShotMatchError if pixel differences exceed the threshold.
   *
   * @param {LocatorOrString} selector - CSS selector for the element (required if not using current locator).
   * @param {string} name - Screenshot name / filename.
   * @param {boolean} [saveCurrent=false] - Force save the screenshot even if a reference exists.
   * @returns {this} runner instance for further chaining.
   * @throws {ShotMatchError} If the screenshot does not match the reference.
   */
  matchShot(selector, name, saveCurrent = false) {
    return this._pushAction(this.matchShot, async () => {
      let target = this.currentLocator;
      if (selector) {
        target = await this.find(selector);
      }
      (0, _expectToBeDefined.expectToBeDefined)(selector, target);
      const fullName = this.screenshotTool?.getFullName(name);
      const isExists = fullName && _fs.default.existsSync(fullName);
      const save = saveCurrent || this.updateShot || !isExists;
      const current = await this.screenshotTool(target, {
        name,
        save,
        returnBuffer: !save
      });
      if (save) {
        // eslint-disable-next-line no-console
        console.log('Save shot: ', current);
      } else {
        const {
          count,
          diff
        } = (0, _diffImages.diffImages)(fullName, current);
        if (count > 0) {
          throw new _ShotMatchError.default(this.screenshotTool.getCurrentName(name), count, diff);
        }
      }
    });
  }

  /**
   * Returns the Playwright APIRequestContext for the current page.
   * Useful for making HTTP requests relative to the page's origin.
   *
   * @returns {import("playwright").APIRequestContext}
   */
  get apiContext() {
    return this.currentPage.request;
  }

  /**
   * Opens a new page in the current browser context, brings it to front and
   * optionally navigates to the given URL.
   *
   * Unlike most methods this is NOT queued: it executes immediately and must be
   * awaited directly (`const tab = await runner.newTab('/page')`).
   *
   * @param {string} [url] - URL to navigate to (absolute, root-relative, or relative).
   * @returns {Promise<import("playwright").Page>} The newly opened page.
   */
  async newTab(url) {
    const newTab = await this.context.newPage();
    await newTab.bringToFront();
    if (url) {
      await newTab.goto(this._enhanceUrl(url));
    }
    return newTab;
  }

  /**
   * Returns a page from the current browser context by index.
   *
   * Unlike most methods this is NOT queued: it executes immediately.
   *
   * @param {number} n - Zero-based page index.
   * @returns {import("playwright").Page}
   * @throws {Error} If no page exists at index `n`.
   */
  getTab(n) {
    const pages = this.context.pages();
    if (n >= pages.length) {
      throw new Error(`Page doesn't exist: ${n} >= ${pages.length}`);
    }
    return pages[n];
  }

  /**
   * Brings the current page to front.
   *
   * @returns {this}
   */
  focusTab() {
    return this._pushAction(this.focusTab, async () => {
      await this.currentPage.bringToFront();
    });
  }
}
exports.PageRunnerBasement = PageRunnerBasement;