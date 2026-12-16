// Проверка клиентских AMD-модулей с настоящим Leaflet и локальными тайлами без обращения к Яндексу.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const less = require('less');
const { chromium } = require('playwright');
const directory = path.resolve('outputs/CartographyService-three-panes');
const tile = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">' +
    '<rect width="256" height="256" fill="#e6eee9" stroke="#d2dfd8"/></svg>';

/** Проверяет инициализацию, управление картой, отказы сервисов и очистку после повторного рендера. */
async function usrCheckMap() {
    const browser = await chromium.launch({ headless: true, channel: 'msedge' });
    try {
        const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
        page.setDefaultTimeout(4000);
        const errors = [];
        let leafletLoads = 0;
        let requests = 0;
        let mixedRequests = 0;
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.href === 'https://test.invalid/leaflet.js') {
                leafletLoads++;
                return route.fulfill({ path: require.resolve('leaflet'), contentType: 'text/javascript' });
            }
            if (url.origin === 'https://tiles.api-maps.yandex.ru' && url.pathname === '/v1/tiles/') {
                requests++;
                const query = url.searchParams;
                const key = query.get('apikey');
                if (query.get('projection') !== 'web_mercator' || !['local-only', 'blocked', 'mixed'].includes(key) ||
                    query.get('l') !== 'map' || query.get('lang') !== 'ru_RU' ||
                    !['x', 'y', 'z'].every(name => /^\d+$/.test(query.get(name)))) {
                    errors.push('Неверные параметры тайлов');
                }
                if (key === 'blocked' || (key === 'mixed' && ++mixedRequests === 1)) {
                    return route.fulfill({ status: 403, body: 'Forbidden' });
                }
                return route.fulfill({ contentType: 'image/svg+xml', body: tile });
            }
            errors.push('Неожиданный запрос к ' + url.origin);
            return route.abort();
        });
        await page.setContent(`<!DOCTYPE html><base href="https://test.invalid/">
            <style>body{margin:80px 16px 0}</style>
            <main><section id="UsrCartographyWorkspace" class="usr-cartography-three-pane">
                <div class="usr-cartography-three-pane__registry"><input aria-label="Фильтр"></div>
                <div class="usr-cartography-three-pane__right">
                    <div class="usr-cartography-three-pane__content usr-cartography-three-pane__map-panel">
                        <div class="usr-cartography-map"></div>
                    </div>
                    <div class="usr-cartography-three-pane__content"></div>
                </div>
            </section></main>`);
        const styles = fs.readFileSync(path.join(directory, 'UsrCartographyThreePaneStyles.less'), 'utf8');
        await page.addStyleTag({ content: (await less.render(styles)).css });
        await page.addScriptTag({ path: require.resolve('requirejs/require.js') });
        await page.evaluate(css => {
            window.mode = 'ok';
            window.keyReads = 0;
            window.delayed = [];
            window.BPMSoft = {
                ViewItemType: { CONTAINER: 7 },
                SysSettings: {
                    /**
                     * Имитирует чтение настроек и отложенный ответ при уходе из раздела.
                     * @param {string} name Код настройки.
                     * @param {Function} done Обработчик значения.
                     */
                    querySysSettingsItem(name, done) {
                        if (name === 'DefaultCartographicServicesLibrary') {
                            const answer = () => done({ value: 'demo-id' });
                            if (window.mode === 'late') window.delayed.push(answer);
                            else answer();
                        } else if (name === 'YandexMapsTilesApiKey') {
                            window.keyReads++;
                            const keys = { noKey: '', blocked: 'blocked', mixed: 'mixed' };
                            done(keys[window.mode] ?? 'local-only');
                        } else throw Error('Настройка не нужна');
                    }
                }
            };
            window.Ext = {
                /**
                 * Создаёт тестовый запрос выбранного картографического сервиса.
                 * @param {string} name Имя класса ESQ.
                 * @param {object} options Объект с полями rootSchemaName и allColumns.
                 * @returns {object} Запрос для чтения одной записи.
                 */
                create(name, options) {
                    if (name !== 'BPMSoft.EntitySchemaQuery' || options.rootSchemaName !== 'SysCartographicServicesLibrary' ||
                        !options.allColumns) throw Error('Справочник не совпадает');
                    return {
                        /**
                         * Возвращает тестовый URL или отказ в чтении справочника.
                         * @param {string} id Идентификатор провайдера.
                         * @param {Function} done Получатель результата ESQ.
                         */
                        getEntity(id, done) {
                            if (id !== 'demo-id') throw Error('Неверная ссылка на картографический сервис');
                            const url = window.mode === 'wrong' ? 'https://tiles.api-maps.yandex.ru.invalid/v1/tiles/' :
                                'https://tiles.api-maps.yandex.ru/v1/tiles/?x={x}&y={y}&z={z}&l=map&lang=ru_RU&apikey={0}';
                            done({ success: window.mode !== 'noAccess',
                                entity: { values: { TilesUrl: url, AddressUrl: 'https://test.invalid/' } } });
                        }
                    };
                }
            };
            define('css', [], () => ({
                /**
                 * Подключает стили локальной библиотеки через плагин RequireJS.
                 * @param {string} name Идентификатор стилей.
                 * @param {Function} localRequire Загрузчик текущего модуля.
                 * @param {Function} done Уведомление о готовности стилей.
                 */
                load(name, localRequire, done) {
                    if (name === 'leaflet') {
                        const style = document.createElement('style');
                        style.textContent = css;
                        document.head.appendChild(style);
                    }
                    done();
                }
            }));
        }, fs.readFileSync(require.resolve('leaflet/dist/leaflet.css'), 'utf8'));
        for (const name of ['UsrCartographyMapProvider', 'UsrCartographyTrackers', 'UsrCartographyMap', 'CartographyService']) {
            await page.addScriptTag({ path: path.join(directory, name + '.js') });
        }
        await page.evaluate(() => new Promise((resolve, reject) => {
            require(['CartographyService'], section => {
                window.card = true;
                window.model = Object.assign({
                    callParent() {}, get() { return window.card; }, on() {}, un() {}
                }, section.methods);
                window.view = () => window.model.usrGetTrackerMap();
                window.model.onRender();
                resolve();
            }, reject);
        }));
        const map = page.locator('.usr-cartography-map');
        const markers = map.locator('.usr-map-marker');
        const select = map.locator('select');
        const popup = map.locator('.usr-map-info');
        const notice = map.locator('.usr-map-notice');
        assert.equal(await markers.count(), 0);
        assert.equal(requests, 0);
        await page.evaluate(() => { window.card = false; model.onSectionModeChanged(); });
        await map.locator('.leaflet-tile-loaded').first().waitFor();
        assert.equal(await markers.count(), 4);
        assert.equal(await map.locator('.usr-map-logo').getAttribute('href'), 'https://yandex.ru/maps/');
        assert.ok(requests > 0);
        assert.equal(leafletLoads, 1);
        for (const [width, height] of [[1366, 768], [1920, 1080], [1000, 308], [1000, 520]]) {
            await page.setViewportSize({ width, height });
            await page.waitForFunction(() => {
                const size = view().map.getSize();
                const host = view().host;
                return size.x === host.clientWidth && size.y === host.clientHeight &&
                    document.querySelector('section').getBoundingClientRect().bottom === window.innerHeight - 12;
            });
            assert.ok(await markers.evaluateAll(items => items.every(item => {
                const rect = item.getBoundingClientRect();
                const label = item.querySelector('span').getBoundingClientRect();
                const panel = item.closest('.usr-cartography-map').getBoundingClientRect();
                return rect.left >= panel.left && label.right <= panel.right && rect.top >= panel.top && rect.bottom <= panel.bottom;
            })));
        }
        if (process.env.MAP_PREVIEW) await map.screenshot({ path: path.join(process.env.MAP_PREVIEW, 'overview.png') });
        await markers.first().click();
        await popup.waitFor();
        assert.match(await popup.innerText(), /38 км\/ч/);
        assert.equal(await select.inputValue(), 'ТК-01');
        await select.selectOption('ТК-04');
        await page.waitForFunction(() => document.querySelector('.usr-map-info')?.innerText.includes('Нет связи'));
        await page.waitForFunction(() => getComputedStyle(document.querySelector('.leaflet-popup')).opacity === '1');
        if (process.env.MAP_PREVIEW) await map.screenshot({ path: path.join(process.env.MAP_PREVIEW, 'popup.png') });
        await map.getByRole('button', { name: 'Показать все трекеры' }).click();
        await popup.waitFor({ state: 'hidden' });
        assert.equal(await select.inputValue(), '');
        await page.evaluate(() => {
            window.firstMap = view().map;
            view().usrSetRoute(view().trackers.slice(0, 3));
            view().usrSetTrackers([{ ...view().trackers[0], name: '<b>Данные</b>' }, { lat: NaN, lng: 0 }]);
        });
        assert.equal(await markers.count(), 1);
        await markers.first().click();
        assert.match(await popup.innerText(), /<b>Данные<\/b>/);
        assert.equal(await popup.locator('b').count(), 0);
        assert.equal(await page.evaluate(() => view().route.getLatLngs().length), 3);
        await page.evaluate(() => { window.card = true; model.onSectionModeChanged(); });
        await map.waitFor({ state: 'hidden' });
        await page.setViewportSize({ width: 1366, height: 768 });
        await page.evaluate(() => { window.card = false; model.onSectionModeChanged(); });
        await map.waitFor();
        assert.ok(await page.evaluate(() => firstMap === view().map && view().map.getSize().x === view().host.clientWidth));
        await page.setViewportSize({ width: 1000, height: 480 });
        await page.waitForFunction(() => {
            const panel = view().host.getBoundingClientRect();
            const popup = document.querySelector('.usr-map-info').getBoundingClientRect();
            return panel.height < 190 && popup.top >= panel.top + 45 && popup.bottom < panel.bottom;
        });
        await page.evaluate(() => { view().usrSetRoute([{ lat: 55, lng: 37 }, { lat: 91, lng: 0 }]); });
        assert.equal(await page.evaluate(() => view().route.getLatLngs().length), 0);
        await page.evaluate(() => { view().usrSetTrackers([]); view().usrSetRoute([]); });
        assert.equal(await markers.count(), 0);
        assert.equal(await page.evaluate(() => view().route.getLatLngs().length), 0);
        const reads = await page.evaluate(() => keyReads);
        for (const [mode, message] of [['wrong', /Выберите/], ['noAccess', /справочник/], ['noKey', /ключу/]]) {
            await page.evaluate(mode => { window.mode = mode; model.onRender(); }, mode);
            await notice.locator('button').waitFor();
            assert.match(await notice.innerText(), message);
            assert.equal(await page.evaluate(() => keyReads), reads + (mode === 'noKey' ? 1 : 0));
            await page.getByRole('textbox').fill(mode);
        }
        await page.evaluate(() => { window.mode = 'blocked'; });
        await notice.locator('button').click();
        await page.waitForFunction(() => document.querySelector('.usr-map-notice').textContent.includes('тайлы'));
        assert.doesNotMatch(await notice.innerText(), /blocked/);
        await page.evaluate(() => { window.mode = 'mixed'; });
        await notice.locator('button').click();
        await map.locator('.leaflet-tile-loaded').first().waitFor();
        await page.waitForFunction(() => !view().provider.tiles.isLoading());
        assert.ok(mixedRequests > 1);
        assert.equal(await notice.textContent(), '');
        assert.equal(await markers.count(), 4);
        assert.equal(leafletLoads, 1);
        await page.evaluate(() => {
            window.mode = 'late';
            model.onRender();
            window.card = true;
            model.onSectionModeChanged();
        });
        await map.waitFor({ state: 'hidden' });
        await page.evaluate(() => delayed.shift()());
        await page.waitForFunction(() => !!view().provider);
        assert.equal(await map.locator('.leaflet-container').count(), 0);
        await page.evaluate(() => { window.card = false; model.onSectionModeChanged(); });
        await markers.first().waitFor();
        assert.equal(await map.locator('.leaflet-container').count(), 1);
        const finalReads = await page.evaluate(() => keyReads);
        await page.evaluate(() => { window.mode = 'late'; model.onRender(); model.destroy(); delayed[0](); });
        assert.equal(await map.evaluate(host => host.childElementCount), 0);
        assert.ok(await page.evaluate(() => view() === null));
        assert.equal(await page.evaluate(() => keyReads), finalReads);
        assert.deepEqual(errors, []);
        console.log('Edge, RequireJS, Leaflet 1.9.4, LESS: карта, трекеры, линия, размеры, отказы и очистка прошли проверку. BPMSoft и тайлы имитированы.');
    } finally {
        await browser.close();
    }
}

usrCheckMap().catch(error => { console.error(error); process.exitCode = 1; });
