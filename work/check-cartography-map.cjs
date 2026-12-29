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
 * Проверяет запуск карты, смену фильтров, расширение карты, работу разделителей, отказы сервисов и очистку после рендера.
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
            <style>
                body { margin: 80px 16px 0; }
                #GridUtilsContainerContainer { position: fixed; top: 80px; left: 16px; width: 100%; height: 52px; z-index: 2000; }
            </style>
            <main id="SectionContainer"></main>`);
        const styles = fs.readFileSync(path.join(directory, 'UsrCartographyThreePaneStyles.less'), 'utf8');
        await page.addStyleTag({ content: (await less.render(styles)).css });
        await page.addStyleTag({ path: require.resolve('leaflet/dist/leaflet.css') });
        await page.addScriptTag({ path: require.resolve('leaflet') });
        await page.addScriptTag({ path: require.resolve('requirejs/require.js') });
        await page.evaluate(() => {
            window.mode = 'ok';
            window.delayed = [];
            window.BPMSoft = {
                ViewItemType: { CONTAINER: 7, BUTTON: 5 },
                controls: { ButtonEnums: { style: { TRANSPARENT: 'transparent' } } },
                DataValueType: { TEXT: 1 },
                ViewModelColumnType: { VIRTUAL_COLUMN: 2 },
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
                getMapsProviderConfigAsync() {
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
            define('ConfigurationEnums', { CardStateV2: { EDIT: 'edit' } });
        });
        for (const name of ['UsrCartographyMapProvider', 'UsrCartographyTrackers', 'UsrCartographyMap',
            'UsrCartographyPaneSplitter', 'UsrCartographyLayout', 'CartographyService']) {
            await page.addScriptTag({ path: path.join(directory, name + '.js') });
        }
        await page.evaluate(() => new Promise((resolve, reject) => {
            require(['CartographyService'], section => {
                // Берём структуру и классы вложенных панелей из замещающей схемы.
                for (const { operation, name, parentName, values } of section.diff) {
                    if (operation !== 'insert' || values.itemType !== BPMSoft.ViewItemType.CONTAINER) continue;
                    const node = document.createElement('div');
                    node.id = values.id || name;
                    node.classList.add(...values.wrapClass);
                    document.getElementById(parentName).appendChild(node);
                }
                document.getElementById('UsrCartographyRegistry').innerHTML = `
                    <div id="QuickFilterViewContainer">
                        <div id="GridUtilsContainerContainer"><input aria-label="Фильтр"></div>
                    </div>
                    <div id="LeftSectionContainer" class="left-section-container" hidden>
                        <div id="ExtendedFiltersContainer" class="left-inner-el">
                            <div id="ExtendedFilterContainer"><button>Применить</button></div>
                        </div>
                    </div>
                    <div id="DataViewsContainer">Записи</div>`;
                const attributes = { IsCardVisible: true };
                for (const [name, attribute] of Object.entries(section.attributes)) {
                    attributes[name] = attribute.value;
                }
                window.model = Ext.create('BPMSoft.BaseViewModel', {
                    values: attributes,
                    methods: { callParent: BPMSoft.emptyFn, on: BPMSoft.emptyFn, un: BPMSoft.emptyFn, ...section.methods }
                });
                const toggle = section.diff.find(item => item.name === 'UsrCartographyToggleMapButton');
                window.toggleMap = model[toggle.values.click.bindTo].bind(model);
                /**
                 * Оставляет нижнюю панель пустой независимо от GUID, заданного в разделе.
                 * @returns {object} Настройки карточки без выбранной записи.
                 */
                window.model.usrGetTabsPageConfig = function() {
                    return { ...section.methods.usrGetTabsPageConfig(), primaryColumnValue: '' };
                };
                window.view = () => window.model.usrGetTrackerMap();
                window.model.onRender();
                resolve();
            }, reject);
        }));
        const map = page.locator('.usr-cartography-map');
        const vertical = page.locator('#UsrCartographySplitter');
        const horizontal = page.locator('#UsrCartographyHorizontalSplitter');
        const markers = map.locator('.usr-map-marker');
        const select = map.locator('select');
        const popup = map.locator('.usr-map-info');
        const notice = map.locator('.usr-map-notice');
        assert.deepEqual(await page.evaluate(() => window.providerDependencies), ['MapsUtilities']);
        assert.equal(await page.evaluate(() => requirejs.defined('BaseMapsModule')), false);
        assert.equal(await markers.count(), 0);
        assert.equal(requests, 0);
        assert.equal(await page.evaluate(() => providerCalls), 0);
        await page.evaluate(() => { model.set('IsCardVisible', false); model.onSectionModeChanged(); });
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
            window.firstMap = map;
            map.doubleClickZoom.disable();
            map.fire('dblclick', { latlng: map.getCenter() });
            map.doubleClickZoom.enable();
            return provider.module instanceof BPMSoft.YandexMapsModule &&
                provider.model.get('LeafletMap') === map && provider.model.get('IsModalBox') === false;
        }));
        const initialMapBounds = await map.boundingBox();
        // Изменение размера не должно сбрасывать выбранный маркер, подложку или карточку.
        await markers.first().click();
        await popup.waitFor();
        for (const expanded of [true, false]) {
            await page.evaluate(() => window.toggleMap());
            await page.waitForFunction(({ expanded, normal }) => {
                const { host, map } = view();
                const size = map.getSize();
                const panel = host.getBoundingClientRect();
                const resized = expanded ? panel.width > normal.width && panel.height > normal.height :
                    panel.width === normal.width && panel.height === normal.height;
                return resized && size.x === host.clientWidth && size.y === host.clientHeight;
            }, { expanded, normal: initialMapBounds });
            assert.ok(await page.evaluate(() => firstMap === view().map && providerCalls === 1));
            assert.equal(await select.inputValue(), 'ТК-01');
            assert.ok(await popup.isVisible());
        }
        await page.evaluate(() => view().usrShowAll());
        await popup.waitFor({ state: 'hidden' });
        console.log('Leaflet сохранил карту и выбранный трекер при расширении и возврате панелей.');
        // Видимая карта и разделители должны принимать нажатия даже при открытом редакторе условий.
        const sidebar = page.locator('#LeftSectionContainer');
        for (const visible of [true, false]) {
            await sidebar.evaluate((panel, show) => { panel.hidden = !show; }, visible);
            assert.equal(await sidebar.isVisible(), visible);
            if (visible) await sidebar.getByRole('button').click({ trial: true });
            for (const control of [select, map.locator('.leaflet-control-zoom-in'), vertical, horizontal]) {
                await control.click({ trial: true });
            }
            assert.deepEqual(await map.boundingBox(), initialMapBounds);
            assert.ok(await page.evaluate(() => {
                const { map, host } = view();
                const size = map.getSize();
                return map === firstMap && providerCalls === 1 && size.x === host.clientWidth && size.y === host.clientHeight;
            }));
        }
        for (const [width, height] of [[1366, 768], [1920, 1080], [1000, 308], [1000, 520]]) {
            await page.setViewportSize({ width, height });
            await page.waitForFunction(() => {
                const size = view().map.getSize();
                const host = view().host;
                const workspace = document.getElementById('UsrCartographyWorkspace').getBoundingClientRect();
                const divider = document.getElementById('UsrCartographyHorizontalSplitter');
                return size.x === host.clientWidth && size.y === host.clientHeight &&
                    workspace.bottom === window.innerHeight - 12 &&
                    Math.abs(host.offsetHeight - (workspace.height - divider.offsetHeight) / 2) <= 2;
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
            view().usrSetRoute(view().trackers.slice(0, 3));
            view().usrSetTrackers([{ ...view().trackers[0], name: '<b>Данные</b>' }, { lat: NaN, lng: 0 }]);
        });
        assert.equal(await markers.count(), 1);
        await markers.first().click();
        assert.match(await popup.innerText(), /<b>Данные<\/b>/);
        assert.equal(await popup.locator('b').count(), 0);
        for (const [splitter, dx, dy] of [
            [vertical, 90, 0], [horizontal, 0, 60], [vertical, -90, 0], [horizontal, 0, -60]
        ]) {
            const bar = await splitter.boundingBox();
            const [width, height] = await map.evaluate(host => [host.clientWidth, host.clientHeight]);
            const x = bar.x + bar.width / 2;
            const y = bar.y + bar.height / 2;
            await page.mouse.move(x, y);
            await page.mouse.down();
            await page.mouse.move(x + dx, y + dy, { steps: 4 });
            await page.mouse.up();
            await page.waitForFunction(([expectedWidth, expectedHeight]) => {
                const { map, host } = view();
                const size = map.getSize();
                return Math.abs(host.clientWidth - expectedWidth) <= 1 &&
                    Math.abs(host.clientHeight - expectedHeight) <= 1 &&
                    size.x === host.clientWidth && size.y === host.clientHeight;
            }, [width - dx, height + dy]);
            assert.ok(await page.evaluate(() => firstMap === view().map && providerCalls === 1));
            assert.ok(await popup.isVisible());
        }
        // Скрываем отдельно карту, затем всю правую колонку. Меняем размер окна до возврата карты.
        for (const [splitter, key, width, height] of [
            [horizontal, 'Home', 1280, 720], [vertical, 'End', 1000, 520]
        ]) {
            await splitter.press(key);
            await map.waitFor({ state: 'hidden' });
            await page.setViewportSize({ width, height });
            assert.ok(await map.isHidden());
            await splitter.press('Enter');
            await map.waitFor();
            await page.waitForFunction(() => {
                const { map, host } = view();
                return map.getSize().x === host.clientWidth && map.getSize().y === host.clientHeight &&
                    document.getElementById('UsrCartographyWorkspace').getBoundingClientRect().bottom === innerHeight - 12;
            });
            assert.ok(await page.evaluate(() => firstMap === view().map && providerCalls === 1));
            assert.ok(await popup.isVisible());
        }
        assert.equal(await page.evaluate(() => view().route.getLatLngs().length), 3);
        await page.evaluate(() => { model.set('IsCardVisible', true); model.onSectionModeChanged(); });
        await map.waitFor({ state: 'hidden' });
        await page.setViewportSize({ width: 1366, height: 768 });
        await page.evaluate(() => { model.set('IsCardVisible', false); model.onSectionModeChanged(); });
        await map.waitFor();
        assert.ok(await page.evaluate(() => firstMap === view().map && view().map.getSize().x === view().host.clientWidth));
        await page.setViewportSize({ width: 1000, height: 476 });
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
            model.set('IsCardVisible', true);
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
        await page.evaluate(() => { model.set('IsCardVisible', false); model.onSectionModeChanged(); });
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

        // Вложенные элементы появляются уже после onRender(), размеры рабочей области не меняются.
        const beforeLateHost = await page.evaluate(() => {
            window.detachedHost = document.querySelector('.usr-cartography-map');
            window.detachedSplitter = document.getElementById('UsrCartographyHorizontalSplitter');
            detachedHost.remove();
            detachedSplitter.remove();
            model.onRender();
            return providerCalls;
        });
        await page.evaluate(async () => {
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            document.getElementById('UsrCartographyBottomContent').before(detachedSplitter);
            document.getElementById('UsrCartographyTopContent').appendChild(detachedHost);
        });
        await map.locator('.leaflet-tile-loaded').first().waitFor();
        await horizontal.press('ArrowUp');
        await page.waitForFunction(() => Number(detachedSplitter.getAttribute('aria-valuenow')) < 50 &&
            view().map.getSize().y === view().host.clientHeight);
        assert.equal(await page.evaluate(() => providerCalls), beforeLateHost + 1);
        assert.equal(await markers.count(), 4);
        await page.evaluate(() => model.destroy());
        assert.deepEqual(errors, []);
        console.log('В Edge с RequireJS, Leaflet 1.9.4 и LESS проверены расширение карты и возврат с выбранным трекером, оба разделителя при переключении фильтров, трекеры, линия, скрытие и возврат карты, отказы и очистка. BaseMapsModule и YandexMapsModule из .md, окружение и тайлы имитированы.');
    } finally {
        await browser.close();
    }
}

usrCheckMap().catch(error => { console.error(error); process.exitCode = 1; });
