# Playwright Runner

> Обёртка над Playwright с плавным цепочечным API для написания декларативных UI-тестов.

---

## Содержание

- [Обзор](#обзор)
- [Установка](#установка)
- [Быстрый старт](#быстрый-старт)
- [Справочник API](#справочник-api)
  - [Точка входа](#точка-входа)
  - [Навигация по DOM](#навигация-по-dom)
  - [Действия](#действия)
  - [Проверки](#проверки)
  - [Скриншоты](#скриншоты)
  - [Сеть](#сеть)
  - [Утилиты](#утилиты)
  - [Fetch / API](#fetch--api)
  - [Вкладки](#вкладки)
  - [Геттеры](#геттеры)
- [Синтаксис селекторов](#синтаксис-селекторов)
  - [CSS-синтаксис `:@method(arg)`](#css-methodarg-syntax)
  - [Краткая запись `|>`](#chain-shorthand-is-not-available-in-pagerunner)
- [Примеры](#примеры)
  - [Базовый тест с проверками](#basic-test-with-assertions)
  - [Пользовательская функция с `act()`](#custom-function-with-act)
  - [Сравнение скриншотов](#screenshot-matching)
  - [Проверка сетевых запросов/ответов](#network-requestresponse-inspection)
- [Скрипты](#скрипты)
- [Важные замечания](#важные-замечания)

---

## Обзор

**Playwright Runner** предоставляет лёгкую декларативную обёртку над Playwright с **плавным цепочечным API**. Каждый вызов метода представляет собой один шаг теста; шаги автоматически выполняются по мере построения цепочки.

### Зачем?

| Проблема                                                       | Решение                                                              |
|----------------------------------------------------------------|----------------------------------------------------------------------|
| Нативный API Playwright многословен для последовательных шагов | Плавный интерфейс (цепочка методов)                                  |
| Управление асинхронным порядком выполнения вручную             | Автоматическая сериализация очереди Promise через `this.actionsPull` |
| Неинформативные сообщения об ошибках проверок                  | Пользовательский `MatcherError` с цветным Expected/Received          |
| Сравнение скриншотов требует шаблонного кода                   | Встроенный `matchShot` с интеграцией pixelmatch                      |
| Отладка шагов теста неудобна                                   | Встроенное журналирование через опцию `debug: true`                  |

---

## Установка

Добавьте в package.json:

```
"playwright-runner": "github:axules/playwright-runner#master",
```

Пакет поставляется как с `dist/` (транспилированный, указан в `main` / `exports`), так и с `src/`:

```js
import { PageRunner } from 'playwright-runner';        // dist/runner.js
import { PageRunner } from 'playwright-runner/runner'; // тот же вход
import { PageRunner } from '../src/runner';            // локальная копия
```

### Зависимости

- **Runtime:** `lodash.isstring`, `jpeg-js`, `pixelmatch`
- **Peer:** `@playwright/test` 1.x - x, `playwright` 1.x - x
- **Dev:** Playwright, Jest, Babel (ES модули), ESLint + плагины, cross-env

---

## Быстрый старт

```js
import { test } from '@playwright/test';

import { PageRunner } from '../src/runner';

test('Пример теста', async ({ page }) => {
  await PageRunner.new(page)
    .goto('https://example.com')
    .seeElement('h1')
    .expectText('Example Domain', 'h1');
});
```

---

## Справочник API

### Точка входа

| Метод                                    | Описание                                                                                                                 |
|------------------------------------------|--------------------------------------------------------------------------------------------------------------------------|
| `PageRunner.new(pageOrLocator, config?)` | Создаёт новый экземпляр раннера. Принимает `Page` Playwright (оборачивается как `page.locator('html')`) или `Locator`. |
| `new PageRunner(pageOrLocator, config?)` | То же самое, вызывается как конструктор.                                                                                 |

**Параметры конфигурации:**

| Параметр | Тип       | По умолчанию | Описание                           |
|----------|-----------|--------------|------------------------------------|
| `debug`  | `boolean` | `false`      | Журналирует каждый шаг с меткой времени |

### Навигация по DOM

Эти методы **добавляют** во внутренний стек локаторов; они никогда его не заменяют. Используйте `withinBack` / `withinInitial` для возврата.

| Метод                      | Описание                                                                                                            |
|----------------------------|---------------------------------------------------------------------------------------------------------------------|
| `within(selector)`         | Добавляет `currentLocator.locator(selector)` (разрешается через `resolveLocator`)                                   |
| `withinChild(selector)`    | Добавляет дочерний элемент текущего локатора, разрешённый через `find(selector)`                                     |
| `withinBody()`             | Добавляет локатор `body`                                                                                            |
| `withinInitial()`          | Сбрасывает весь стек, возвращаясь к исходному локатору                                                              |
| `withinBack(stepsNumber?)` | Удаляет верхний локатор (по умолчанию `1` шаг); возвращается к исходному и предупреждает, если стек слишком мелкий |
| `pushLocator(selector)`    | Добавляет локатор в стек немедленно (не ставится в очередь)                                                         |

### Действия

| Метод                                                                                         | Описание                                                                                                                                                     |
|-----------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `goto(url, waitForSelector?, options?)`                                                       | Перейти по URL, затем опционально дождаться видимости `waitForSelector`. `options` — это опции Playwright `page.goto` (сливаются с `{ waitUntil: 'load' }`) |
| `reloadPage(waitForSelector?, options?)`                                                      | Перезагрузить страницу, затем опционально дождаться `waitForSelector`. `options` — это опции Playwright `page.reload`                                        |
| `click(selector?, options?)`                                                                  | Кликнуть по первому совпавшему элементу                                                                                                                      |
| `clickContent(text, parent?, options?)`                                                                | Кликнуть по первому элементу, чей текст совпадает с `text` (использует `*:@text(...)`). `parent` ограничивает область поиска |
| `doubleClick(selector?, options?)`                                                            | Дважды кликнуть по первому совпавшему элементу                                                                                                               |
| `fill(selector, text, options?)`                                                              | Заполнить поле ввода                                                                                                                                         |
| `fillForm(data, parent?)`                                                                     | Заполнить поля по атрибуту `[name]` в пределах `find(parent)` (по умолчанию текущий локатор). Истинные значения используют `fill(String(value))`, ложные — `clear()` |
| `pressKey(key, element?)`                                                                     | Нажать клавишу(и) на `find(element).first()` или на клавиатуре страницы. `key` может быть массивом, нажатия выполняются последовательно                      |
| `pressEnter(element?)` / `pressEsc(element?)` / `pressTab(element?)` / `pressSpace(element?)` | Сокращения для распространённых клавиш                                                                                                                       |
| `select(selector, values)`                                                                    | Выбрать значение(я) `<option>` (`selectOption`)                                                                                                              |
| `clear(selector?)`                                                                            | Очистить поле ввода                                                                                                                                          |
| `focus(selector?)` / `blur(selector?)`                                                        | Установить / убрать фокус с элемента                                                                                                                         |
| `hover(selector?)`                                                                            | Навести курсор мыши на элемент                                                                                                                               |
| `uploadFile(selector, files)`                                                                 | Загрузить файл(ы) через `setInputFiles`                                                                                                                      |
| `scrollIntoViewIfNeeded(selector?, options?)`                                                 | Прокрутить элемент в область видимости                                                                                                                       |
| `dragTo(selector, target, options?)`                                                          | Перетащить элемент на `find(target)`                                                                                                                         |
| `drop(selector, payload, options?)`                                                           | Сбросить `payload` на элемент                                                                                                                                |
| `highlight(selector?)`                                                                        | Подсветить элемент (отладочная функция Playwright)                                                                                                           |
| `highlightOff(selector?)`                                                                     | Убрать подсветку (`hideHighlight`)                                                                                                                           |

### Проверки

| Метод                                    | Описание                                         | Аналог Playwright               |
|------------------------------------------|--------------------------------------------------|---------------------------------|
| `seeElement(selector?)`                  | Элемент видим                                    | `toBeVisible()`                 |
| `dontSeeElement(selector?)`              | Элемент скрыт                                    | `toBeHidden()`                  |
| `expectVisible(selector?)`               | Элемент видим (псевдоним `seeElement`)           | `toBeVisible()`                 |
| `expectHidden(selector?)`                | Элемент скрыт (псевдоним `dontSeeElement`)       | `toBeHidden()`                  |
| `expectText(text, selector?)`            | Локатор содержит текст                           | `toContainText()`               |
| `dontExpectText(text, selector?)`        | Локатор не содержит текст                        | `not.toContainText()`           |
| `expectExactText(text, selector?)`       | Локатор имеет ровно этот текст                   | `toHaveText()`                  |
| `expectEnabled(selector?)`               | Элемент включён                                  | `toBeEnabled()`                 |
| `expectDisabled(selector?)`              | Элемент отключён                                 | `toBeDisabled()`                |
| `expectChecked(selector?)`               | Чекбокс/радиокнопка отмечена                     | `toBeChecked()`                 |
| `expectNotChecked(selector?)`            | Чекбокс/радиокнопка не отмечена                  | `not.toBeChecked()`             |
| `expectValue(selector, value)`           | Поле ввода имеет указанное значение               | `toHaveValue()`                 |
| `expectStyles(styles, selector?)`        | Проверка CSS-стилей (`{ display: 'flex' }`)      | `toHaveCSS()` для каждого       |
| `expectAttributes(attr, selector?)`      | Проверка атрибутов (`{ href: '/path' }`)          | `toHaveAttribute()` для каждого |
| `expectCssClass(className, selector?)`   | Проверка CSS-класса (`'active'`, `'.active'`)     | `toContainClass()`              |
| `dontExpectCssClass(className, selector?)` | Проверка отсутствия CSS-класса                  | `not.toContainClass()`          |
| `expectElementsNumber(count, selector?)` | Проверка количества совпадающих элементов        | `toHaveCount()`                 |
| `expectUrl(urlOrPath)`                   | Проверка текущего URL страницы                    | `toHaveURL()`                   |
| `expectQueryParams(expectedParams)`      | Проверка параметров URL-запроса                   | колбэк `toHaveURL()`            |
| `expectCookie(expected)`                 | Проверка cookies по имени (объект, regex, функция) | —                              |
| `expectFetch(url, options, expected)`    | Выполнить fetch, затем проверить статус / тело / часть тела | число, функция или объект |

**Использование `expectUrl()`:**

```js
// Полное совпадение URL
runner.expectUrl('https://example.com/page')

// Тот же origin + путь
runner.expectUrl('*/path')

// Любой URL, оканчивающийся на /path
runner.expectUrl('**/path')

// RegExp передаётся Playwright как есть
runner.expectUrl(/example\.com/)
```

**Использование `expectQueryParams()`:**

```js
runner.expectQueryParams({ page: 2, sort: 'date' })
```

**Использование `expectFetch(expected)`:**

Параметр `expected` может быть:

| Формат                                    | Описание                                                                  |
|-------------------------------------------|---------------------------------------------------------------------------|
| `200`                                     | Проверить код HTTP-статуса                                                |
| `(response) => { ... }`                   | Пользовательский колбэк проверки, получает сырой `APIResponse`            |
| `{ status: 200 }`                         | Проверить код HTTP-статуса                                                |
| `{ status: 200, data: 'body text' }`      | Статус + точное совпадение строки тела (`toBe`)                           |
| `{ status: 200, data: { ok: true } }`     | Статус + глубокое сравнение JSON-тела (`toEqual`)                         |
| `{ containsData: { ok: true } }`          | Статус + частичное совпадение JSON (`toMatchObject`)                      |
| `{ containsData: [1, 2] }`                | Статус + проверка подмножества массива (`arrayContaining`, только для JSON-ответов) |
| `{ check: (response) => { ... } }`        | Пользовательский асинхронный колбэк проверки, получает сырой `APIResponse` |

### Скриншоты

`saveShot`, `savePageShot` и `matchShot` требуют установки `runner.screenshotTool` (см. [Сравнение скриншотов](#screenshot-matching)).

| Метод                                     | Описание                                                                                                                                                                                                                                          |
|-------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `saveShot(selector, name)`                | Сохранить скриншот элемента. Если `selector` опущен, используется текущий локатор, но `expectToBeDefined` всё равно выбрасывает ошибку, если `selector` не указан                |
| `savePageShot(name)`                      | Сохранить полноэкранный скриншот страницы                                                                                                                                                                                                         |
| `matchShot(selector, name, saveCurrent?)` | Сравнить с эталоном. Сохраняет, если эталон отсутствует, `saveCurrent` равен `true` или установлен `runner.updateShot`; иначе сравнивает через `diffImages` и выбрасывает `ShotMatchError`. Также выбрасывает ошибку, если `selector` опущен |

### Сеть

Сетевые матчеры требуют ручного подключения `page.networkListener` (экземпляр `PageNetworkListener`) — см. [Проверка сетевых запросов/ответов](#network-requestresponse-inspection).

| Метод                                   | Описание                                                                                                |
|-----------------------------------------|---------------------------------------------------------------------------------------------------------|
| `listenNetwork()`                       | Начать запись запросов, очистив предыдущую историю                                                      |
| `stopListenNetwork()`                   | Остановить запись                                                                                       |
| `matchRequest(url, matcher, timeout?)`  | Передать последний подходящий запрос в `matcher`. Проверяет синхронно — не ожидает в течение `timeout`  |
| `matchResponse(url, matcher, timeout?)` | Передать ответ последнего завершённого подходящего запроса в `matcher`. Тоже синхронно                  |

### Утилиты

| Метод                                                  | Описание                                                                                                                       |
|--------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------|
| `waitTime(ms?)`                                        | Пауза (по умолчанию `500` мс)                                                                                                  |
| `pause()`                                              | Открыть панель отладки Playwright (`page.pause()`)                                                                             |
| `say(text)`                                            | Вывести текст в консоль во время выполнения цепочки                                                                            |
| `sayWhere()`                                           | Вывести текущий локатор                                                                                                        |
| `sayFullPath()`                                        | Вывести весь стек локаторов                                                                                                    |
| `act(func)`                                            | Выполнить функцию как шаг. Получает `{ runner, page, expect }` (`runner` — это клон, разделяющий стек локаторов)                |
| `then(onFulfilled, onRejected)`                        | Thenable-интерфейс; позволяет использовать `await` на экземпляре раннера                                                       |
| `waitForRequestAfterTrigger(checkRequest, triggerFn)`  | Вызвать `triggerFn({ runner, page, waiter, expect })`, затем дождаться подходящего запроса                                     |
| `waitForResponseAfterTrigger(checkResponse, triggerFn)`| То же самое для ответа                                                                                                         |
| `waitForFunction(callback)`                            | **Сломано** — в настоящее время вызывает саму себя рекурсивно вместо `page.waitForFunction`                                    |
| `clone()`                                              | Поверхностное копирование, разделяющее стек локаторов, но с новой очередью действий                                            |

### Fetch / API

| Метод                                | Описание                                                                                                           |
|--------------------------------------|--------------------------------------------------------------------------------------------------------------------|
| `fetch(url, options?)`               | `apiContext.fetch()` с разрешением относительно origin страницы. Возвращает `Promise<APIResponse>` (не цепочечный) |
| `expectFetch(url, options, expected)` | Выполнить fetch и проверить ответ. Цепочечный                                                                     |

Параметр `expected` принимает число статуса, функцию или объект:

```
200                                          // только код статуса
(response) => { ... }                        // пользовательский колбэк проверки
{ status: 200 }                              // проверка статуса
{ status: 200, data: 'body text' }           // статус + точный текст (toBe)
{ status: 200, data: { ok: true } }          // статус + глубокое сравнение JSON (toEqual)
{ containsData: { ok: true } }               // частичное совпадение JSON (toMatchObject)
{ containsData: [1, 2] }                     // проверка подмножества массива (arrayContaining)
{ check: (res) => { ... } }                  // пользовательский колбэк на сыром APIResponse
```

Разрешение URL в `fetch` / `expectFetch`:

| Ввод                | Результат                                  |
|---------------------|--------------------------------------------|
| `https://host/path` | как есть                                    |
| `/path`             | `currentOrigin + path`                     |
| `path`              | `${currentOrigin}${currentPathname}/path`  |

### Геттеры

| Геттер                           | Возвращает                                                                                                                                                            |
|----------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `runner.currentLocator`          | Текущий `Locator` Playwright (верх стека)                                                                                                                             |
| `runner.initialLocator`          | Исходный `Locator` Playwright (первый в стеке)                                                                                                                        |
| `runner.currentPage`             | `Page` Playwright, извлечённый из текущего локатора                                                                                                                   |
| `runner.currentUrl`              | `new URL(page.url())`                                                                                                                                                 |
| `runner.find(selector?)`         | Разрешённый `Locator`. Без аргумента → текущий локатор; селектор, начинающийся с `body` → разрешается от корня страницы; всё остальное → от текущего локатора |
| `runner.findFirst(selector?)`    | То же, что `find()`, затем `.first()` (кроме случая, когда это Page или `'body'`)                                                                                     |
| `runner.resolveLocator(locator)` | Возвращает `resolveCssLocator(currentPage, locator)`. Обратите внимание: несмотря на название, **не** поддерживает краткую запись `\|>`                            |
| `runner.apiContext`              | `page.request` Playwright (APIRequestContext)                                                                                                                         |

### Вкладки

Все три метода работают с `runner.currentPage.context()`.

| Метод          | Описание                                                                                                                   |
|----------------|----------------------------------------------------------------------------------------------------------------------------|
| `newTab(url?)` | Открыть новую страницу в контексте, `bringToFront()`, опционально `goto(url)`. Возвращает `Page` (не ставится в очередь) |
| `getTab(n)`    | Возвращает `context().pages()[n]`. Выбрасывает ошибку, если `n` вне диапазона (не ставится в очередь)                      |
| `focusTab()`   | `currentPage.bringToFront()` (цепочечный)                                                                                 |

---

## Синтаксис селекторов

Раннер понимает один диалект селекторов: CSS с директивами `:@method(arg)`, парсится [`resolveCssLocator`](src/tools/resolveCssLocator.js). Каждый метод, принимающий селектор (`within`, `find`, `click`, `expectText` и т.д.), его поддерживает.

Параметры `selector` также принимают сырой `Locator` Playwright или массив, смешивающий CSS-строки и дескрипторы `{ method, arg, node }`.

### CSS-синтаксис `:@method(arg)`

| Краткая запись                                | Разрешается в                                        | Пример                                         |
|-----------------------------------------------|------------------------------------------------------|------------------------------------------------|
| `div:@text(Submit)`                           | `locator('div').filter({ hasText: 'Submit' })`       | Фильтр по тексту (без узла)                    |
| `*:@text(Submit)`                             | `getByText('Submit')`                                | Поиск дочернего элемента по тексту (с узлом)   |
| `div >*:@text(Submit)`                        | `locator('div').getByText('Submit')`                 | Префикс `>*` превращает `:@text` в `getByText` |
| `div:@role(button)`                           | `locator('div').getByRole('button')`                 | Поиск по ARIA-роли                             |
| `form:@label(email)`                          | `locator('form').getByLabel('email')`                | Поиск по label                                 |
| `input:@placeholder(Enter name)`              | `locator('input').getByPlaceholder('Enter name')`    | Поиск по placeholder                           |
| `a:@title(Click here)`                        | `locator('a').getByTitle('Click here')`              | Поиск по title                                 |
| `div:@text("Submit (123)")`                   | `locator('div').filter({ hasText: 'Submit (123)' })` | Аргумент в кавычках с круглыми скобками        |
| `li:@at(2)`                                   | `locator('li').nth(2)`                               | Выбор n-го элемента (с нуля)                   |
| `li:@first()`                                 | `locator('li').first()`                              | Выбор первого элемента                         |
| `li:@last()`                                  | `locator('li').last()`                               | Выбор последнего элемента                      |

Директивы `:@` можно объединять в одном селекторе (`div:@text(Submit):@role(button)`), и имена методов регистронезависимы. Директива без предшествующего селектора и без узла `*` (например, `` ` :@text(x)` ``) выбрасывает ошибку.

**Поведение подстановочного знака `*`:** для `text`, `label`, `role`, `placeholder` и `title` символ `*` превращается в `.*` регистронезависимого полностью заякоренного RegExp.  
Примеры: `div:@text("*hello*")` → `/^.*hello.*$/i`, `:edit*` → `/^edit.*$/i`.

### Краткая запись `|>` недоступна в PageRunner

[`resolveLocator.js`](src/tools/resolveLocator.js) также экспортирует парсер краткой записи `|>` (`resolveText`, `resolveQueryPiece`, `resolveQuery`, `resolveLocator`). Он используется внутри [`RunnerLocator`](src/tools/RunnerLocator.js) для программного построения селекторов, **не** методами `PageRunner` — ни один параметр селектора `runner.*` через него не проходит.

Если использовать инструменты напрямую:

| Краткая запись                 | Разрешается в                                            |
|--------------------------------|----------------------------------------------------------|
| `button`                       | `locator('button')`                                      |
| `:"Текст"`                     | `getByText('Текст')`                                     |
| `"Текст"`                      | `filter({ hasText: 'Текст' })` (псевдоним без двоеточия) |
| `:~метка`                      | `getByLabel('метка')`                                    |
| `:button"Кнопка"`              | `getByRole('button', { name: 'Кнопка' })`                |
| `*` в любом текстовом аргументе | `/^.*текст.*$/i` (регистронезависимый)                  |

```js
resolveLocator(page.locator('body'), 'div.form |> :button"Сохранить"')
// → locator('body').locator('div.form').getByRole('button', { name: 'Сохранить' })
```

---

## Примеры

### Базовый тест с проверками

Взят из [`examples/zapiski.uitest.js`](examples/zapiski.uitest.js):

```js
import { test } from '@playwright/test';

import { PageRunner } from '../src/runner';

test('Check login and registration forms', async ({ page }) => {
  await PageRunner.new(page, { debug: true })
    .goto('https://zapiski.online')
    .within('.cookiesNotification')
    .expectText('Мы используем cookies для работы сервиса. Продолжая пользоваться сервисом ЗапискиОнлайн, вы принимаете')
    .click('button')
    .dontSeeElement()
    .reloadPage()
    .dontSeeElement()
    .within('#login_frame')
    .expectText('Войти')
    .clickContent('Войти')
    .act(async ({ runner }) => {
      await runner.click('li:@text(Регистрация)');
      await runner.expectText('Повторите пароль');
    })
    .sayWhere()
    .sayFullPath()
    .expectFetch('/json/m_authf/aj_get_info', {}, { status: 200 })
    .act(async ({ page }) => {
      await page.setViewportSize({ width: 640, height: 640 });
    })
    .dontExpectText('12345');
});
```

### Пользовательская функция с `act()`

`act` получает клонированный раннер, разделяющий тот же стек локаторов, поэтому внутри него можно продолжать цепочку:

```js
await PageRunner.new(page)
  .goto('https://example.com')
  .act(async ({ page, expect }) => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.locator('.footer')).toBeVisible();
  })
  .seeElement('.footer');
```

### Сравнение скриншотов

`matchShot` требует `screenshotTool` из [`src/tools/takeScreenshot.js`](src/tools/takeScreenshot.js):

```js
import { screenshotTool } from '../src/tools/takeScreenshot';

const runner = PageRunner.new(page);
runner.screenshotTool = screenshotTool('screenshots/my-test');

await runner
  .goto('https://example.com')
  .matchShot('h1', 'main-heading')
  .savePageShot('full-page');
```

### Проверка сетевых запросов/ответов

Раннер не подключает сетевой слушатель; сделайте это самостоятельно после создания страницы:

```js
import { PageNetworkListener } from '../src/tools/PageNetworkListener';

const runner = PageRunner.new(page);
runner.currentPage.networkListener = new PageNetworkListener(runner.currentPage);

await runner
  .goto('https://example.com')
  .listenNetwork()
  .click('button:@text(Отправить)')
  .matchResponse('/api/submit', async (response) => {
    const data = await response.json();
    expect(data.status).toBe('ok');
  })
  .stopListenNetwork();
```

---

## Скрипты

| Скрипт    | Команда                                                         | Описание                      |
|-----------|-----------------------------------------------------------------|-------------------------------|
| `test`    | `jest`                                                          | Запуск модульных тестов       |
| `example` | `npx playwright test`                                           | Запуск E2E тестов             |
| `report`  | `npx playwright show-report`                                    | Открыть HTML-отчёт Playwright |
| `build`   | `babel --delete-dir-on-start -d dist src --ignore **/*.test.js` | Транспиляция `src/` в `dist/` |

Обновление эталонных скриншотов: `cross-env NODE_MODE=update npx playwright test`.

---

## Важные замечания

1. **`page.networkListener`** — Не подключается автоматически. Создавайте его перед вызовом `listenNetwork()`: `page.networkListener = new PageNetworkListener(page)`.
2. **Большинство методов возвращают `this`** — Именно это обеспечивает цепочечность. Геттеры (`currentLocator`, `find()`, `currentPage`, …) возвращают локаторы, а `fetch()` возвращает `Promise<APIResponse>`.
3. **`matchShot` требует `screenshotTool`** — Установите `runner.screenshotTool` (например, `screenshotTool(dir)`). Он также используется `saveShot` / `savePageShot`. `updateShot` читается из раннера в момент вызова.
4. **`fillForm` использует `fill` / `clear`** — Истинные значения проходят через `fill(String(value))`, ложные — через `clear()`.
5. **`matchRequest` / `matchResponse` не ожидают** — Они проверяют уже записанные запросы и сразу выбрасывают `MatcherError`, если ничего не совпало. Аргумент `timeout` влияет только на сообщение об ошибке. Они также читают `page.requests`, который `PageNetworkListener` не определяет (он хранит записи на самом слушателе), поэтому они не работают, пока это не исправлено.
6. **`expectQueryParams`** — Проверяет через колбэк `toHaveURL()`; при ошибке выбрасывает исключение со списком несовпадающих параметров. Он читает `params[key]` на `URLSearchParams` (всегда `undefined`), поэтому никогда не совпадает с непустыми ожиданиями.
7. **`waitForFunction` сломана** — Вызывает саму себя рекурсивно вместо `page.waitForFunction`.
8. **`within*` добавляет, а не заменяет** — Используйте `withinBack()` / `withinInitial()` для разворачивания стека локаторов.
9. **Не ставятся в очередь** — `fetch()`, `newTab()`, `getTab(n)`, `pushLocator()` и все геттеры выполняются немедленно; используйте `await` или читайте их напрямую.
10. **`clickContent(text)` — третий параметр это `options`** — Сигнатура `clickContent(text, parent?, options?)`, где `parent` ограничивает область поиска текста, а `options` — опции клика Playwright.
11. **Соглашения о коде:** camelCase для переменных/функций, PascalCase для классов, ES модули (`import`/`export`), ESLint flat config v10.
