// Проверка клиентских AMD-модулей с настоящим Leaflet и локальными тайлами без обращения к Яндексу.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const less = require('less');
const { chromium } = require('playwright');
const { installMapFixture } = require('./bpmsoft-map-fixture.cjs');
const directory = path.resolve('outputs/CartographyService-three-panes');
const tile = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">' +
    '<rect width="256" height="256" fill="#e6eee9" stroke="#d2dfd8"/></svg>';

/**
 * Проверяет запуск карты, управление, изменение ширины панелей, отказы сервисов и очистку после рендера.
 * @returns {Promise<void>} Завершение проверок в Edge.
 */
async function usrCheckMap() {
    const browser = await chromium.launch({ headless: true, channel: 'msedge' });
    try {
        const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
        page.setDefaultTimeout(4000);
        const errors = [];
        let probes = 0;
        let requests = 0;
        let mixedRequests = 0;
        let delayedProbe;
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.href === 'https://test.invalid/MissingMapsModule.js') return route.abort();
            if (url.origin === 'https://provider.invalid') {
                const mode = url.pathname.split('/')[1];
                if (!/^\/[a-z]+\/\d+\/\d+\/\d+$/.test(url.pathname) || url.search !== '?token=fixture') {
                    errors.push('Искажён шаблон тайлов из конфигурации провайдера');
                }
                if (route.request().resourceType() === 'fetch') {
                    probes++;
                    if (mode === 'network') return route.abort();
                    if (mode === 'pending') {
                        delayedProbe = route;
                        return;
                    }
                } else {
                    requests++;
                    if (mode === 'blocked' || (mode === 'mixed' && ++mixedRequests === 1)) {
                        return route.fulfill({ status: 403, body: 'Forbidden' });
                    }
                }
                return route.fulfill({
                    headers: { 'Access-Control-Allow-Origin': '*' }, contentType: 'image/svg+xml', body: tile
                });
            }
            errors.push('Неожиданный запрос к ' + url.origin);
            return route.abort();
        });
        await page.setContent(`<!DOCTYPE html><base href="https://test.invalid/">
            <style>body{margin:80px 16px 0}</style>
            <main><section id="UsrCartographyWorkspace" class="usr-cartography-workspace">
                <div id="UsrCartographyRegistry" class="usr-cartography-registry"><input aria-label="Фильтр"></div>
                <div id="UsrCartographySplitter" class="usr-cartography-splitter"></div>
                <div id="UsrCartographyMapHost" class="usr-cartography-map"></div>
            </section></main>`);
        const styles = fs.readFileSync(path.join(directory, 'UsrCartographyThreePaneStyles.less'), 'utf8');
        await page.addStyleTag({ content: (await less.render(styles)).css });
        await page.addStyleTag({ path: require.resolve('leaflet/dist/leaflet.css') });
        await page.addScriptTag({ path: require.resolve('leaflet') });
        await page.addScriptTag({ path: require.resolve('requirejs/require.js') });
        await page.evaluate(() => {
            window.mode = 'ok';
            window.delayed = [];
            window.BPMSoft = {
                ViewItemType: { CONTAINER: 7 },
                /** Оставляет двойной щелчок на карте без запроса геокодера. */
                emptyFn() {}
            };
            window.Ext = {};
        });
        await installMapFixture(page, directory);
        await page.evaluate(() => {
            window.providerCalls = 0;
            /**
             * Сохраняет список прямых зависимостей адаптера при загрузке через RequireJS.
             * @param {object} context Контекст RequireJS.
             * @param {object} module Загруженный модуль с идентификатором id.
             * @param {object[]} dependencies Зависимости модуля с идентификаторами id.
             */
            requirejs.onResourceLoad = function(context, module, dependencies) {
                if (module.id === 'UsrCartographyMapProvider') {
                    window.providerDependencies = dependencies.map(item => item.id);
                }
            };
            // Проверяем выбор имени из MapsUtilities.open без зависимости от реализации OsmMapsModule.
            define('OsmMapsModule', ['BaseMapsModule'], BaseMapsModule => class extends BaseMapsModule {
                /** @inheritdoc */
                getMapAttribution() { return 'Тестовый сервис'; }
            });
            BPMSoft.MapsUtilities = {
                /**
                 * Имитирует только получение конфигурации в текущем сеансе BPMSoft.
                 * @returns {Promise<object|null>} Параметры сервиса с шаблоном тайлов или отсутствие конфигурации.
                 */
                getMapsProviderAsync() {
                    window.providerCalls++;
                    if (mode === 'rejected') return Promise.reject(new Error('private-provider-error'));
                    if (mode === 'missing') return Promise.resolve(null);
                    const config = {
                        mapsProviderId: 'fixture',
                        mapsModuleName: mode === 'default' ? null : 'YandexMapsModule',
                        isValid: mode === 'unverified' ? undefined : mode !== 'invalid',
                        useApiKey: mode !== 'default',
                        urlForGettingTiles: 'https://provider.invalid/' + mode + '/{z}/{x}/{y}?token=' +
                            (mode === 'default' ? 'fixture' : '{0}'),
                        yandexMapsTilesApiKey: 'fixture',
                        yandexMapsJavaScriptApiGeocoderKey: 'unused'
                    };
                    if (mode === 'module') config.mapsModuleName = 'MissingMapsModule';
                    if (mode === 'late') return new Promise(resolve => delayed.push(() => resolve(config)));
                    return Promise.resolve(config);
                },

                /**
                 * Отклоняет конфигурацию без предварительной проверки в отдельном сценарии.
                 * @param {object} config Параметры провайдера с признаком isValid.
                 * @returns {boolean} Результат имитации проверки BPMSoft.
                 */
                validateMapsProviderConfig(config) {
                    window.validationCalled = true;
                    return config.isValid === true;
                }
            };
            define('MapsUtilities', BPMSoft.MapsUtilities);
        });
        for (const name of ['UsrCartographyMapProvider', 'UsrCartographyTrackers', 'UsrCartographyMap',
            'UsrCartographyLayout', 'CartographyService']) {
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
        assert.deepEqual(await page.evaluate(() => window.providerDependencies), ['MapsUtilities']);
        assert.equal(await page.evaluate(() => requirejs.defined('BaseMapsModule')), false);
        assert.equal(await markers.count(), 0);
        assert.equal(requests, 0);
        assert.equal(await page.evaluate(() => providerCalls), 0);
        await page.evaluate(() => { window.card = false; model.onSectionModeChanged(); });
        await map.locator('.leaflet-tile-loaded').first().waitFor();
        assert.equal(await markers.count(), 4);
        const logo = map.locator('.leaflet-control-attribution a[href="https://yandex.ru/maps"] img');
        await logo.waitFor();
        assert.equal(await logo.count(), 1);
        assert.equal(await map.locator('.leaflet-control-zoom').count(), 1);
        assert.equal(await page.locator('#maps, #maps-header').count(), 0);
        assert.ok(requests > 0);
        assert.equal(probes, 1);
        assert.equal(await page.evaluate(() => providerCalls), 1);
        assert.ok(await page.evaluate(() => {
            const { provider, map } = view();
            map.doubleClickZoom.disable();
            map.fire('dblclick', { latlng: map.getCenter() });
            map.doubleClickZoom.enable();
            return provider.module instanceof BPMSoft.YandexMapsModule &&
                provider.model.get('LeafletMap') === map && provider.model.get('IsModalBox') === false;
        }));
        for (const [width, height] of [[1366, 768], [1920, 1080], [1000, 308], [1000, 520]]) {
            await page.setViewportSize({ width, height });
            await page.waitForFunction(() => {
                const size = view().map.getSize();
                const host = view().host;
                const workspace = document.querySelector('section').getBoundingClientRect();
                return size.x === host.clientWidth && size.y === host.clientHeight &&
                    workspace.bottom === window.innerHeight - 12 && host.offsetHeight === workspace.height;
            });
            assert.ok(await markers.evaluateAll(items => items.every(item => {
                const rect = item.getBoundingClientRect();
                const label = item.querySelector('span').getBoundingClientRect();
                const host = item.closest('.usr-cartography-map');
                const panel = host.getBoundingClientRect();
                const attribution = host.querySelector('.leaflet-control-attribution').getBoundingClientRect();
                return rect.left >= panel.left && label.right <= panel.right && rect.top >= panel.top &&
                    rect.bottom <= panel.bottom && (label.right <= attribution.left || label.bottom <= attribution.top);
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
        for (const delta of [90, -90]) {
            const bar = await page.locator('#UsrCartographySplitter').boundingBox();
            const width = await map.evaluate(host => host.clientWidth);
            const x = bar.x + bar.width / 2;
            const y = bar.y + bar.height / 2;
            await page.mouse.move(x, y);
            await page.mouse.down();
            await page.mouse.move(x + delta, y, { steps: 4 });
            await page.mouse.up();
            await page.waitForFunction(expected => {
                const { map, host } = view();
                const size = map.getSize();
                return Math.abs(host.clientWidth - expected) <= 1 &&
                    size.x === host.clientWidth && size.y === host.clientHeight;
            }, width - delta);
            assert.ok(await page.evaluate(() => firstMap === view().map && providerCalls === 1));
            assert.ok(await popup.isVisible());
        }
        assert.equal(await page.evaluate(() => view().route.getLatLngs().length), 3);
        await page.evaluate(() => { window.card = true; model.onSectionModeChanged(); });
        await map.waitFor({ state: 'hidden' });
        await page.setViewportSize({ width: 1366, height: 768 });
        await page.evaluate(() => { window.card = false; model.onSectionModeChanged(); });
        await map.waitFor();
        assert.ok(await page.evaluate(() => firstMap === view().map && view().map.getSize().x === view().host.clientWidth));
        await page.setViewportSize({ width: 1000, height: 278 });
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
        await page.evaluate(() => {
            window.previous = { model: view().provider.model, module: view().provider.module, canvas: view().canvas.id };
            window.mode = 'default';
            model.onRender();
        });
        await map.locator('.leaflet-tile-loaded').first().waitFor();
        assert.equal(await map.locator('.leaflet-control-attribution').innerText(), 'Тестовый сервис');
        assert.equal(await logo.count(), 0);
        const failures = [
            ['invalid', /настройки/], ['unverified', /настройки/], ['rejected', /настройки/],
            ['missing', /настройки/], ['network', /подложку/], ['module', /модуль карты/]
        ];
        for (const [mode, message] of failures) {
            await page.evaluate(mode => { window.mode = mode; model.onRender(); }, mode);
            await notice.locator('button').waitFor();
            assert.match(await notice.innerText(), message);
            assert.doesNotMatch(await notice.innerText(), /private-provider-error|fixture/);
            assert.equal(await map.locator('.leaflet-container').count(), 0);
            await page.getByRole('textbox').fill(mode);
        }
        assert.ok(await page.evaluate(() => validationCalled && previous.model.destroyed && previous.module.destroyed));
        const beforeRetry = await page.evaluate(() => providerCalls);
        await page.evaluate(() => { window.mode = 'blocked'; });
        await notice.locator('button').click();
        await page.waitForFunction(() => document.querySelector('.usr-map-notice').textContent.includes('подложку'));
        assert.doesNotMatch(await notice.innerText(), /blocked/);
        await page.evaluate(() => { window.mode = 'mixed'; });
        await notice.locator('button').click();
        await map.locator('.leaflet-tile-loaded').first().waitFor();
        await page.waitForFunction(() => !view().provider.tiles.isLoading());
        assert.ok(mixedRequests > 1);
        assert.equal(await page.evaluate(() => providerCalls), beforeRetry + 2);
        assert.equal(await notice.textContent(), '');
        assert.equal(await markers.count(), 4);
        assert.ok(await page.evaluate(() => view().canvas.id !== previous.canvas));
        await page.evaluate(() => {
            window.mode = 'late';
            model.onRender();
            window.card = true;
            model.onSectionModeChanged();
        });
        await map.waitFor({ state: 'hidden' });
        await page.waitForFunction(() => delayed.length === 1);
        await page.evaluate(() => {
            view().usrSetRoute(view().trackers.slice(0, 2));
            view().usrSetTrackers([{ ...view().trackers[0], lat: 0, lng: 0 }]);
            delayed.shift()();
        });
        await page.waitForFunction(() => view().provider && !view().loading);
        assert.equal(await map.locator('.leaflet-container').count(), 0);
        await page.evaluate(() => { window.card = false; model.onSectionModeChanged(); });
        await markers.first().waitFor();
        assert.equal(await map.locator('.leaflet-container').count(), 1);
        assert.equal(await markers.count(), 1);
        assert.equal(await page.evaluate(() => view().route.getLatLngs().length), 2);
        assert.ok(await page.evaluate(() => view().markers.getLayers()[0].getLatLng().equals([0, 0])));
        const finalProbes = probes;
        await page.evaluate(() => { window.mode = 'late'; model.onRender(); });
        await page.waitForFunction(() => delayed.length === 1);
        await page.evaluate(() => { model.destroy(); delayed.shift()(); });
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        assert.equal(await map.evaluate(host => host.childElementCount), 0);
        assert.ok(await page.evaluate(() => view() === null));
        assert.equal(probes, finalProbes);
        const pending = page.waitForRequest('https://provider.invalid/pending/**');
        await page.evaluate(() => { window.mode = 'pending'; model.onRender(); });
        await pending;
        await page.evaluate(() => {
            window.stale = view().provider;
            window.mode = 'ok';
            model.onRender();
        });
        await markers.first().waitFor();
        const failed = page.waitForEvent('requestfailed', request => request.url().includes('/pending/'));
        await delayedProbe.abort();
        await failed;
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        assert.ok(await page.evaluate(() => stale.destroyed && !stale.model && !stale.module));
        assert.equal(await page.evaluate(() => maskCalls), 0);
        assert.equal(await map.locator('.leaflet-container').count(), 1);
        assert.equal(await notice.textContent(), '');
        assert.equal(await markers.count(), 4);
        await page.evaluate(() => model.destroy());
        assert.equal(await map.evaluate(host => host.childElementCount), 0);

        // После onRender() разделитель и карта могут появиться без изменения размера рабочей области.
        const beforeLateHost = await page.evaluate(() => {
            window.detachedHost = document.querySelector('.usr-cartography-map');
            window.detachedSplitter = document.querySelector('.usr-cartography-splitter');
            detachedHost.remove();
            detachedSplitter.remove();
            model.onRender();
            return providerCalls;
        });
        await page.evaluate(async () => {
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            document.getElementById('UsrCartographyWorkspace').append(detachedSplitter, detachedHost);
        });
        await map.locator('.leaflet-tile-loaded').first().waitFor();
        await page.getByRole('separator').press('ArrowLeft');
        await page.waitForFunction(() => Number(detachedSplitter.getAttribute('aria-valuenow')) < 50 &&
            view().map.getSize().x === view().host.clientWidth);
        assert.equal(await page.evaluate(() => providerCalls), beforeLateHost + 1);
        assert.equal(await markers.count(), 4);
        await page.evaluate(() => model.destroy());
        assert.deepEqual(errors, []);
        console.log('В Edge с RequireJS, Leaflet 1.9.4 и LESS проверены карта, трекеры, линия, разделитель, размеры, отказы и очистка. BaseMapsModule и YandexMapsModule из .md, окружение и тайлы имитированы.');
    } finally {
        await browser.close();
    }
}

usrCheckMap().catch(error => { console.error(error); process.exitCode = 1; });
