/* eslint-disable no-use-before-define */
import http from 'http';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { chromium } from 'playwright';

import { PageRunner } from '../runner';
import PageNetworkListener from '../tools/PageNetworkListener';


const HTML = `
<!DOCTYPE html>
<html>
<body>
  <h1 id="title">Hello</h1>
  <div id="container">
    <div id="inner"><span class="label">Nested text</span></div>
    <ul id="list">
      <li class="item">One</li>
      <li class="item">Two</li>
      <li class="item">Three</li>
    </ul>
  </div>
  <form id="form">
    <input id="email" name="email" type="text" />
    <input id="name" name="name" type="text" />
    <input id="agree" type="checkbox" />
    <button id="submit" type="button">Submit</button>
    <button id="disabledBtn" disabled>Disabled</button>
    <select id="select">
      <option value="a">A</option>
      <option value="b">B</option>
      <option value="c">C</option>
    </select>
  </form>
  <div id="styled" class="box active" data-test="data" style="color: rgb(255, 0, 0); display: flex;">Styled</div>
  <div id="hidden" style="display: none;">Hidden</div>
  <div id="dropzone">drop here</div>
</body>
</html>
`;

const jsonResponse = (res, data, status = 200) => {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(data));
};

const rejection = async (promise) => {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('Expected promise to reject');
};


describe('PageRunner', () => {
  let server;
  let baseUrl;
  let browser;
  let context;
  let page;
  let runner;
  let consoleSpies;

  beforeAll(async () => {
    server = http.createServer((req, res) => {
      if (req.url === '/') {
        res.writeHead(200, { 'content-type': 'text/html' });
        res.end(HTML);
      } else if (req.url === '/api') {
        jsonResponse(res, { ok: true, items: ['a', 'b'] });
      } else if (req.url === '/api-array') {
        jsonResponse(res, [1, 2, 3]);
      } else if (req.url === '/text') {
        res.writeHead(200, { 'content-type': 'text/plain' });
        res.end('plain text');
      } else {
        res.writeHead(404, { 'content-type': 'text/plain' });
        res.end('not found');
      }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
    browser = await chromium.launch();
  }, 60000);

  afterAll(async () => {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  });

  const createRunner = (pageInstance, options) => PageRunner.new(pageInstance, options);

  beforeEach(() => {
    consoleSpies = {
      log: jest.spyOn(console, 'log').mockImplementation(() => {}),
      info: jest.spyOn(console, 'info').mockImplementation(() => {}),
      warn: jest.spyOn(console, 'warn').mockImplementation(() => {}),
      error: jest.spyOn(console, 'error').mockImplementation(() => {}),
    };
  });

  afterEach(() => {
    Object.values(consoleSpies).forEach(spy => spy.mockRestore());
  });

  describe('unit: constructor and factory', () => {
    test('PageRunner.new returns a PageRunner instance', () => {
      expect(createRunner(createMockPage())).toBeInstanceOf(PageRunner);
    });

    test('PageRunner.new returns a subclass instance', () => {
      class CustomRunner extends PageRunner {}

      const custom = CustomRunner.new(createMockPage());
      expect(custom).toBeInstanceOf(CustomRunner);
      expect(custom).toBeInstanceOf(PageRunner);
    });

    test('throws when initial locator is missing', () => {
      expect(() => createRunner()).toThrow('Initial locator should be defined');
    });

    test('throws when initial locator is not a Page or Locator', () => {
      expect(() => createRunner({})).toThrow('Initial locator should be Page or Locator');
    });

    test('wraps a Page with page.locator(html)', () => {
      const mockPage = createMockPage();
      const instance = createRunner(mockPage);
      expect(mockPage.locator).toHaveBeenCalledWith('html');
      expect(instance.currentLocator).toBe(mockPage.locators.html);
      expect(instance.initialLocator).toBe(mockPage.locators.html);
    });

    test('accepts a Locator as initial locator', () => {
      const locator = createMockLocator();
      const instance = createRunner(locator);
      expect(instance.initialLocator).toBe(locator);
    });

    test('debug option installs a log function', () => {
      const instance = createRunner(createMockPage(), { debug: true });
      expect(typeof instance.log).toBe('function');
    });

    test('log is a no-op by default', () => {
      const instance = createRunner(createMockPage());
      expect(instance.log).toBeInstanceOf(Function);
      expect(instance.log('x')).toBeUndefined();
    });

    test('init resets state to a fresh queue', () => {
      const instance = createRunner(createMockPage());
      const oldQueue = instance.actionsPull;
      instance.init();
      expect(instance.actionsPull).not.toBe(oldQueue);
      expect(instance.actionsPull).toEqual([]);
      expect(instance.runCallerCounter).toBe(0);
      expect(instance._locatorsWay).toHaveLength(1);
    });
  });

  describe('unit: clone and stacking internals', () => {
    test('clone shares locator stack and starts a fresh queue', () => {
      const instance = createRunner(createMockPage());
      const oldQueue = instance.actionsPull;

      const cloned = instance.clone();
      expect(cloned).toBeInstanceOf(PageRunner);
      expect(cloned._locatorsWay).toBe(instance._locatorsWay);
      expect(cloned.actionsPull).not.toBe(oldQueue);
      expect(cloned.actionsPull).toEqual([]);
    });

    test('_pushAction returns runner for chaining', () => {
      const instance = createRunner(createMockPage());
      expect(instance.act(() => {})).toBe(instance);
    });

    test('_pushAction throws when caller is missing', () => {
      const instance = createRunner(createMockPage());
      expect(() => instance._pushAction(undefined, () => {})).toThrow('Caller is undefined!');
    });

    test('steps run sequentially in registration order even when async', async () => {
      const order = [];
      const instance = createRunner(createMockPage());
      instance
        .act(async () => {
          await new Promise(resolve => setTimeout(resolve, 20));
          order.push('first');
        })
        .act(() => order.push('second'))
        .act(() => order.push('third'));

      await instance;
      expect(order).toEqual(['first', 'second', 'third']);
    });

    test('_createMatcher enriches error with method and locator', async () => {
      const instance = createRunner(createMockPage());
      const initError = new Error('myMethod');
      const matcher = instance._createMatcher({ name: 'myMethod' }, async () => {
        throw new Error('boom');
      }, initError);

      const error = await rejection(matcher());
      expect(error.message).toMatch(/Method: myMethod/);
      expect(error.message).toMatch(/Current locator:/);
      expect(error.message).toMatch(/boom/);
    });

    test('_withRunnerClone exposes a fresh runner clone', () => {
      const instance = createRunner(createMockPage());
      const params = instance._withRunnerClone({ payload: 42 });
      expect(params.payload).toBe(42);
      expect(params.runner).toBeInstanceOf(PageRunner);
      expect(params.runner).not.toBe(instance);
    });
  });

  describe('unit: locators without browser', () => {
    test('pushLocator pushes a resolved locator', () => {
      const instance = createRunner(createMockPage());
      instance.pushLocator('#container');
      expect(instance._locatorsWay).toHaveLength(2);
    });

    test('_locatorsWay getters track top and first entries', () => {
      const instance = createRunner(createMockPage());
      instance.pushLocator('#container');
      instance.pushLocator('#inner');
      expect(instance.initialLocator).toBe(instance._locatorsWay[0]);
      expect(instance.currentLocator).toBe(instance._locatorsWay[2]);
    });

    test('withinBack removes exactly one locator from the stack', async () => {
      const instance = createRunner(createMockPage());
      await instance
        .within('#container')
        .within('#inner')
        .within('.label')
        .withinBack();

      expect(instance._locatorsWay).toHaveLength(3);
    });

    test('withinBack past the beginning resets to initial locator', async () => {
      const instance = createRunner(createMockPage());
      await instance
        .within('#container')
        .within('#inner')
        .withinBack(5);

      expect(instance._locatorsWay).toHaveLength(1);
      expect(consoleSpies.warn).toHaveBeenCalledWith('withinBack :: not enough steps');
    });

    test('withinInitial resets the locator stack', async () => {
      const instance = createRunner(createMockPage());
      await instance
        .within('#container')
        .within('#inner')
        .withinInitial();

      expect(instance._locatorsWay).toHaveLength(1);
    });

    test('find returns current locator when no selector is given', () => {
      const instance = createRunner(createMockPage());
      instance.pushLocator('#container');
      expect(instance.find()).toBe(instance.currentLocator);
    });

    test('find resolves a selector against the current locator', () => {
      const instance = createRunner(createMockPage());
      const parent = instance.currentLocator;
      instance.pushLocator('#container');
      parent.locator.mockClear();

      instance.find('#inner');
      expect(instance.currentLocator.locator).toHaveBeenCalledWith('#inner');
    });

    test('find resolves a body selector from the page root', () => {
      const instance = createRunner(createMockPage());
      instance.pushLocator('#container');
      const result = instance.find('body #title');
      expect(instance.currentPage.locator).toHaveBeenCalledWith('#title');
      expect(result).toBe(instance.currentPage.locators['#title']);
    });

    test('find keeps a selector that only starts with body but is not body', () => {
      const instance = createRunner(createMockPage());
      instance.pushLocator('#container');
      instance.find('body-content');
      expect(instance.currentLocator.locator).toHaveBeenCalledWith('body-content');
    });

    test('find returns parent resolution for a body-only selector', () => {
      const instance = createRunner(createMockPage());
      instance.pushLocator('#container');
      expect(instance.find('body')).toBe(instance.currentLocator);
    });

    test('findFirst returns first() for selector', () => {
      const instance = createRunner(createMockPage());
      const result = instance.findFirst('#container');
      expect(result).toBe(instance.currentLocator.first());
    });
  });

  describe('unit: url helpers', () => {
    test('_enhanceUrl keeps absolute urls', () => {
      const instance = createRunner(createMockPage());
      expect(instance._enhanceUrl('http://other.test/a')).toBe('http://other.test/a');
    });

    test('_enhanceUrl prefixes root-relative urls with origin', () => {
      const instance = createRunner(createMockPage());
      expect(instance._enhanceUrl('/api')).toBe('http://example.test/api');
    });

    test('_enhanceUrl prefixes relative urls with origin and pathname', () => {
      const instance = createRunner(createMockPage('http://example.test/dir/page'));
      expect(instance._enhanceUrl('api')).toBe('http://example.test/dir/page/api');
    });
  });

  describe('unit: non-queued accessors', () => {
    test('getTab does not queue actions', () => {
      const instance = createRunner(createMockPage());
      const tab = instance.getTab(0);
      expect(tab).toBe(instance.currentPage);
      expect(instance.actionsPull).toHaveLength(0);
    });

    test('getTab throws for out of range index', () => {
      const instance = createRunner(createMockPage());
      expect(() => instance.getTab(5)).toThrow('Page doesn\'t exist: 5 >= 1');
    });

    test('apiContext returns page.request', () => {
      const instance = createRunner(createMockPage());
      expect(instance.apiContext).toBe(instance.currentPage.request);
    });
  });

  describe('integration: browser', () => {
    beforeEach(async () => {
      context = await browser.newContext();
      page = await context.newPage();
      await page.goto(baseUrl);
      runner = createRunner(page);
    }, 30000);

    afterEach(async () => {
      await context?.close();
    });

    test('thenable interface awaits queued steps', async () => {
      await runner
        .fill('#email', 'test@example.com')
        .expectValue('#email', 'test@example.com');
    });

    test('within scopes actions and withinInitial resets', async () => {
      await runner
        .within('#container')
        .expectText('Nested text')
        .withinInitial();

      expect(runner._locatorsWay).toHaveLength(1);
    });

    test('withinChild resolves child selector', async () => {
      await runner.within('#container').withinChild('#inner');
      await runner.expectText('Nested text');
    });

    test('withinBody switches context to body', async () => {
      await runner.within('#inner').withinBody();
      await runner.expectText('Hello', '#title');
    });

    test('withinBack steps back one level', async () => {
      await runner.within('#container').within('#inner').withinBack();
      expect(runner._locatorsWay).toHaveLength(2);
      await runner.expectText('Nested text');
    });

    test('withinBack beyond stack resets to initial', async () => {
      await runner.within('#container').within('#inner').withinBack(5);
      expect(runner._locatorsWay).toHaveLength(1);
    });

    test('seeElement and expectVisible pass for visible element', async () => {
      await runner.seeElement('#title').expectVisible('#title');
    });

    test('dontSeeElement passes for missing element', async () => {
      await runner.dontSeeElement('#missing');
    });

    test('expectHidden passes for hidden element', async () => {
      await runner.expectHidden('#hidden');
    });

    test('expectElementsNumber counts elements', async () => {
      await runner.expectElementsNumber(3, '.item');
    });

    test('expectEnabled and expectDisabled work', async () => {
      await runner.expectEnabled('#submit').expectDisabled('#disabledBtn');
    });

    test('expectChecked and expectNotChecked work', async () => {
      await runner.expectNotChecked('#agree').click('#agree').expectChecked('#agree');
    });

    test('expectStyles checks css property', async () => {
      await runner.expectStyles({ color: 'rgb(255, 0, 0)' }, '#styled');
    });

    test('expectCssClass and dontExpectCssClass work', async () => {
      await runner.expectCssClass('active', '#styled').dontExpectCssClass('inactive', '#styled');
    });

    test('expectCssClass strips a leading dot', async () => {
      await runner.expectCssClass('.active', '#styled');
    });

    test('expectAttributes checks attribute values', async () => {
      await runner.expectAttributes({ 'data-test': 'data' }, '#styled');
    });

    test('expectText, dontExpectText and expectExactText work', async () => {
      await runner
        .expectText('Hello', '#title')
        .dontExpectText('Bye', '#title')
        .expectExactText('Hello', '#title');
    });

    test('expectValue checks an input value', async () => {
      await runner
        .fill('#email', 'a@b.c')
        .expectValue('#email', 'a@b.c');
    });

    test('fillForm fills fields and clears falsy values', async () => {
      await runner
        .fill('#name', 'existing')
        .fillForm({ email: 'form@example.com', name: '' })
        .expectValue('#email', 'form@example.com')
        .expectValue('#name', '');
    });

    test('pressKey applies multiple keys sequentially', async () => {
      await runner
        .fill('#email', 'ab')
        .pressKey(['Backspace', 'Backspace'], '#email')
        .expectValue('#email', '');
    });

    test('pressEnter, pressEsc, pressTab and pressSpace work', async () => {
      await runner
        .focus('#email')
        .pressEnter()
        .pressEsc()
        .pressTab()
        .pressSpace();
    });

    test('clear clears an input', async () => {
      await runner
        .fill('#email', 'text')
        .clear('#email')
        .expectValue('#email', '');
    });

    test('select selects an option', async () => {
      await runner.select('#select', 'b').expectValue('#select', 'b');
    });

    test('focus and blur change the active element', async () => {
      await runner.focus('#email');
      expect(await page.evaluate(() => document.activeElement.id)).toBe('email');
      await runner.blur('#email');
      expect(await page.evaluate(() => document.activeElement.id)).not.toBe('email');
    });

    test('hover, highlight and highlightOff run', async () => {
      await runner.hover('#title').highlight('#title').highlightOff('#title');
    });

    test('scrollIntoViewIfNeeded runs', async () => {
      await runner.scrollIntoViewIfNeeded('#title');
    });

    test('dragTo drags an element to a target', async () => {
      await runner.dragTo('#title', '#styled');
    });

    test('drop performs a drop action', async () => {
      await page.evaluate(() => {
        const zone = document.getElementById('dropzone');
        zone.addEventListener('dragover', event => event.preventDefault());
        zone.addEventListener('drop', event => {
          event.preventDefault();
          window.dropped = true;
        });
      });
      await runner.drop('#dropzone', {
        data: { 'text/plain': 'hello' },
      });
      expect(await page.evaluate(() => window.dropped)).toBe(true);
    });

    test('click and clickContent click elements', async () => {
      await runner.click('#submit').clickContent('Submit');
    });

    test('doubleClick triggers dblclick', async () => {
      let count = 0;
      await page.exposeFunction('onDouble', () => {
        count += 1;
      });
      await page.evaluate(() => {
        document.getElementById('submit').addEventListener('dblclick', () => window.onDouble());
      });
      await runner.doubleClick('#submit');
      expect(count).toBe(1);
    });

    test('uploadFile sets input files', async () => {
      const file = path.join(os.tmpdir(), 'runner-test-upload.txt');
      fs.writeFileSync(file, 'hello');
      try {
        await page.setContent('<input id="file" type="file" />');
        await runner.uploadFile('#file', file);
        expect(await page.locator('#file').inputValue()).toContain('runner-test-upload.txt');
      } finally {
        fs.unlinkSync(file);
      }
    });

    test('goto navigates to url and waits for selector', async () => {
      await runner.goto(`${baseUrl}/`, '#title').expectUrl(`${baseUrl}/`);
    });

    test('reloadPage reloads with selector wait', async () => {
      await runner.reloadPage('#title');
    });

    test('expectUrl supports wildcard patterns', async () => {
      await runner.expectUrl('*/').expectUrl('**/');
    });

    test('expectUrl matches regex', async () => {
      await runner.expectUrl(/127\.0\.0\.1/);
    });

    test('say, sayWhere and sayFullPath log', async () => {
      await runner.say('hello').sayWhere().sayFullPath();
      expect(consoleSpies.info).toHaveBeenCalledWith('hello');
      expect(consoleSpies.log).toHaveBeenCalled();
    });

    test('waitTime delays execution', async () => {
      const start = Date.now();
      await runner.waitTime(50);
      expect(Date.now() - start).toBeGreaterThanOrEqual(40);
    });

    test('waitForRequestAfterTrigger waits for a request', async () => {
      await page.setContent(`
        <button id="trigger">go</button>
        <script>
          document.getElementById('trigger').onclick = () => fetch('/api');
        </script>
      `);
      let triggered = false;
      await runner.waitForRequestAfterTrigger('**/api', async ({ page: innerPage }) => {
        triggered = true;
        await innerPage.click('#trigger');
      });
      expect(triggered).toBe(true);
    });

    test('waitForResponseAfterTrigger waits for a response', async () => {
      await page.setContent(`
        <button id="trigger">go</button>
        <script>
          document.getElementById('trigger').onclick = () => fetch('/api');
        </script>
      `);
      let triggered = false;
      await runner.waitForResponseAfterTrigger('**/api', async ({ page: innerPage }) => {
        triggered = true;
        await innerPage.click('#trigger');
      });
      expect(triggered).toBe(true);
    });

    test('fetch requests a relative url', async () => {
      const response = await runner.fetch('/api');
      expect(await response.json()).toEqual({ ok: true, items: ['a', 'b'] });
    });

    test('expectFetch checks status number', async () => {
      await runner.expectFetch('/api', undefined, 200);
    });

    test('expectFetch checks status object', async () => {
      await runner.expectFetch('/api', undefined, { status: 200 });
    });

    test('expectFetch checks exact object data', async () => {
      await runner.expectFetch('/api', undefined, {
        data: { ok: true, items: ['a', 'b'] },
      });
    });

    test('expectFetch checks exact string data', async () => {
      await runner.expectFetch('/text', undefined, { data: 'plain text' });
    });

    test('expectFetch checks containsData object', async () => {
      await runner.expectFetch('/api', undefined, { containsData: { ok: true } });
    });

    test('expectFetch checks containsData array', async () => {
      await runner.expectFetch('/api-array', undefined, { containsData: [2, 3] });
    });

    test('expectFetch supports check callback', async () => {
      let called = false;
      await runner.expectFetch('/api', undefined, {
        check: async (response) => {
          called = true;
          expect(response.ok()).toBe(true);
        },
      });
      expect(called).toBe(true);
    });

    test('expectFetch supports function expected', async () => {
      let called = false;
      await runner.expectFetch('/api', undefined, async (response) => {
        called = true;
        expect(response.status()).toBe(200);
      });
      expect(called).toBe(true);
    });

    test('expectFetch throws when expected is missing', async () => {
      const error = await rejection(runner.expectFetch('/api'));
      expect(error.message).toContain('expected is required');
    });

    test('newTab opens and navigates a new page', async () => {
      const tab = await runner.newTab('/');
      expect(tab).toBeTruthy();
      expect(tab.url()).toBe(`${baseUrl}/`);
      expect(runner.context.pages()).toContain(tab);
    });

    test('getTab returns page by index', () => {
      expect(runner.getTab(0)).toBe(page);
    });

    test('focusTab brings page to front', async () => {
      await runner.focusTab();
    });

    test('listenNetwork and stopListenNetwork toggle active', async () => {
      page.networkListener = new PageNetworkListener(page);
      expect(page.networkListener.active).toBe(false);
      await runner.listenNetwork();
      expect(page.networkListener.active).toBe(true);
      await runner.stopListenNetwork();
      expect(page.networkListener.active).toBe(false);
    });

    test('listenNetwork fails without a network listener', async () => {
      const error = await rejection(runner.listenNetwork());
      expect(error.message).toContain('networkListener');
    });
  });
});


function createMockLocator(page) {
  const locator = {
    page: () => page,
    locator: jest.fn(),
    first: jest.fn(),
  };
  locator.first.mockReturnValue(locator);
  locator.locator.mockReturnValue(locator);
  return locator;
}

function createMockPage(urlString = 'http://example.test/') {
  const locators = {};
  const mockPage = {
    constructor: { name: 'Page' },
    localStorage: {},
    url: () => urlString,
    locator: jest.fn((selector) => {
      if (!locators[selector]) {
        locators[selector] = createMockLocator(mockPage);
      }
      return locators[selector];
    }),
    request: {},
    context: () => ({
      pages: () => [mockPage],
    }),
    locators,
  };
  Object.defineProperty(mockPage, 'constructor', { value: { name: 'Page' } });
  mockPage.locators.html = mockPage.locator('html');
  mockPage.locators.body = mockPage.locator('body');
  return mockPage;
}
