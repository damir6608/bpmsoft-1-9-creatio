// Проверка клиентских AMD-модулей с настоящим Leaflet и локальными тайлами без обращения к Яндексу.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const less = require('less');
const { chromium } = require('playwright');
const { installMapFixture } = require('./bpmsoft-map-fixture.cjs');
const directory = path.resolve('outputs/CartographyService-three-panes');
const demoCount = 34;
const tile = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">' +
    '<rect width="256" height="256" fill="#e6eee9" stroke="#d2dfd8"/></svg>';

/**
 * Проверяет подсказку в границах панели без смены обзора и выбора трекера.
 * @param {object} target Локатор Playwright для точки или её подписи.
 * @param {object} tooltip Локатор всплывающей подсказки на карте.
 * @returns {Promise<string>} Видимый текст подсказки.
 */
async function usrHoverTracker(target, tooltip) {
    const bounds = await target.evaluate(() => view().map.getBounds());
    const selection = await target.evaluate(() => view().select.value);
    await target.hover();
    await tooltip.waitFor();
    assert.deepEqual(await tooltip.evaluate(() => view().map.getBounds()), bounds);
    assert.ok(await tooltip.evaluate(node => {
        const { host, map, toolbar, legend } = view();
        const panel = host.getBoundingClientRect();
        const rect = node.getBoundingClientRect();
        const controls = [toolbar, legend, map.zoomControl.getContainer(), map.attributionControl.getContainer()];
        return rect.left >= panel.left && rect.right <= panel.right &&
            rect.top >= panel.top && rect.bottom <= panel.bottom && controls.every(control => {
                const box = control.getBoundingClientRect();
                return rect.right <= box.left || rect.left >= box.right || rect.bottom <= box.top || rect.top >= box.bottom;
            });
    }), 'Подсказка должна помещаться в панели карты и не перекрывать инструменты и логотип');
    assert.equal(await tooltip.evaluate(() => view().select.value), selection);
    return tooltip.innerText();
}

/**
 * Проверяет контур Химок, его положение под треком и видимость округа целиком.
 * @param {object} page Страница Playwright с загруженной картой раздела.
 * @returns {Promise<void>} Завершение проверок слоя округа.
 */
async function usrCheckDistrict(page) {
    assert.ok(await page.evaluate(() => {
        const { map, district, route } = view();
        const polygons = [];
        map.eachLayer(layer => { if (layer instanceof L.Polygon) polygons.push(layer); });
        if (polygons.length !== 1 || polygons[0] !== district) return false;
        const path = district.getElement();
        const bounds = district.getBounds();
        return bounds.equals([[55.8742, 37.1340], [56.0778, 37.5072]], 0.0001) &&
            map.getBounds().contains(bounds) && district.getLatLngs()[0].length > 1000 &&
            !district.options.interactive && !path.classList.contains('leaflet-interactive') &&
            path.getAttribute('stroke') === '#cc3942' && Number(path.getAttribute('stroke-width')) >= 2 &&
            path.getAttribute('fill') === '#ff5a62' && Number(path.getAttribute('fill-opacity')) > 0 &&
            Number(path.getAttribute('fill-opacity')) < 0.4 &&
            Boolean(path.compareDocumentPosition(route.getElement()) & Node.DOCUMENT_POSITION_FOLLOWING);
    }), 'Весь округ Химки должен быть виден одним полупрозрачным слоем под треком');
    assert.equal(await page.locator('.usr-map-legend a[href="https://www.openstreetmap.org/copyright"]').count(), 1);
}

/**
 * Переключает раскладку и проверяет размеры карты и сохранение слоя округа.
 * @param {object} page Страница Playwright с загруженной картой раздела.
 * @param {object} normal Исходные ширина width и высота height панели в пикселях.
 * @param {boolean} expanded Ожидается ли расширенная карта после нажатия кнопки.
 * @returns {Promise<void>} Завершение изменения размеров.
 */
async function usrToggleMap(page, normal, expanded) {
    await page.evaluate(() => window.toggleMap());
    await page.waitForFunction(({ expanded, normal }) => {
        const { host, map } = view();
        const size = map.getSize();
        const panel = host.getBoundingClientRect();
        const resized = expanded ? panel.width > normal.width && panel.height > normal.height :
            panel.width === normal.width && panel.height === normal.height;
        return resized && size.x === host.clientWidth && size.y === host.clientHeight;
    }, { expanded, normal });
    assert.ok(await page.evaluate(() => firstMap === view().map && firstDistrict === view().district && providerCalls === 1));
}

/**
 * Считает трекеры по одиночным меткам и числам на группах при любом размере панели.
 * @param {object} map Локатор Playwright для контейнера карты.
 * @returns {Promise<number>} Суммарное число трекеров на карте.
 */
async function usrTrackerCount(map) {
    return map.evaluate(host => Array.from(host.querySelectorAll('.usr-map-cluster'))
        .reduce((sum, group) => sum + Number(group.textContent), host.querySelectorAll('.usr-map-marker').length));
}

/**
 * Проверяет маршрут курьера, адаптацию подписей к ширине панели, смену обзора и восстановление отдельной линии.
 * @param {object} page Страница Playwright с загруженной картой раздела.
 * @param {object} map Локатор Playwright для контейнера карты.
 * @param {object} normal Исходные ширина width и высота height панели в пикселях.
 * @returns {Promise<void>} Завершение проверок с возвратом к исходному обзору Химок.
 */
async function usrCheckTrackerRoute(page, map, normal) {
    const button = map.locator('.usr-map-route-button');
    const select = map.locator('select');
    const district = map.getByRole('button', { name: 'Химки' });
    assert.equal(await button.innerText(), 'Маршрут ТК-16');
    await button.click();
    assert.equal(await select.inputValue(), 'ТК-16');
    assert.equal(await map.locator('.usr-map-cluster').count(), 0);
    assert.match(await map.innerText(), /Лужники/);
    assert.match(await map.innerText(), /Преображенская пл\., 8/);
    assert.ok(await page.evaluate(() => {
        const { map, route, trackers } = view();
        const points = route.getLatLngs();
        const end = points.at(-1);
        const path = route.getElement();
        const segments = points.slice(1).map((point, i) => point.distanceTo(points[i]));
        const meters = segments.reduce((sum, length) => sum + length, 0);
        return points.length === 598 && points[0].equals([55.714689, 37.552011]) &&
            end.equals([55.794423, 37.712537]) && end.equals(trackers.find(item => item.id === 'ТК-16')) &&
            meters > 16300 && meters < 16500 && Math.max(...segments) < 250 &&
            map.getBounds().contains(route.getBounds()) &&
            !route.options.interactive && path.getTotalLength() > 0 &&
            path.getAttribute('stroke').toLowerCase() === '#005bff' && Number(path.getAttribute('stroke-width')) >= 5;
    }), 'Ярко-синий трек длиной 16,4 км должен идти от Лужников до последней позиции ТК-16');
    if (process.env.MAP_PREVIEW) {
        await map.screenshot({ path: path.join(process.env.MAP_PREVIEW, 'route.png'), animations: 'disabled' });
    }
    // Меняем только ширину карты при том же размере окна, затем возвращаем равные колонки.
    const bar = await page.locator('#UsrCartographySplitter').boundingBox();
    const x = bar.x + bar.width / 2;
    const y = bar.y + bar.height / 2;
    const initialWidth = await map.evaluate(host => host.clientWidth);
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (const width of [460, 461, initialWidth]) {
        await page.mouse.move(x + initialWidth - width, y);
        await page.waitForFunction(width => view().host.clientWidth === width && view().map.getSize().x === width, width);
        assert.equal(await button.evaluate(node => getComputedStyle(node).fontSize === '0px'), width <= 460);
        assert.equal(await map.locator('.usr-map-route-finish > span').evaluate(node => getComputedStyle(node).whiteSpace),
            width <= 460 ? 'normal' : 'nowrap');
        assert.ok(await page.evaluate(() => view().map.getBounds().contains(view().route.getBounds())));
    }
    await page.mouse.up();
    for (const expanded of [true, false]) {
        await usrToggleMap(page, normal, expanded);
        assert.ok(await page.evaluate(() => view().map.getBounds().contains(view().route.getBounds())));
    }
    await page.evaluate(() => { view().map.zoomOut(1, { animate: false }); });
    assert.equal(await select.inputValue(), 'ТК-16');
    assert.equal(await map.locator('.usr-map-cluster').count(), 0);
    assert.equal(await page.evaluate(() => view().route.getLatLngs().length), 598);
    await button.click();
    assert.equal(await map.locator('.usr-map-route-finish').count(), 1);
    await map.getByRole('button', { name: 'Показать все трекеры' }).click();
    assert.equal(await usrTrackerCount(map), demoCount);
    assert.equal(await page.evaluate(() => view().route.getLatLngs().length), 0);

    // У одиночной метки первое нажатие показывает маршрут, на финише открывается карточка.
    await page.evaluate(() => {
        const { map, trackers } = view();
        map.setView(trackers.find(item => item.id === 'ТК-16'), 15, { animate: false });
    });
    await map.locator('.usr-map-marker').filter({ hasText: 'ТК-16' }).click();
    assert.equal(await select.inputValue(), 'ТК-16');
    const finish = map.locator('.usr-map-route-finish');
    await finish.click();
    assert.match(await map.locator('.usr-map-info').innerText(), /ТК-16.*Курьер.*Стоянка/s);
    await map.locator('.leaflet-popup-close-button').click();
    await map.locator('.usr-map-info').waitFor({ state: 'detached' });
    assert.equal(await select.inputValue(), 'ТК-16');
    await district.click();

    await select.selectOption('ТК-16');
    assert.ok(await page.evaluate(() => view().route.getLatLngs().length === 598 &&
        view().map.getBounds().contains(view().route.getBounds())));
    await select.selectOption('ТК-01');
    assert.match(await map.locator('.usr-map-info').innerText(), /ТК-01/);
    assert.equal(await page.evaluate(() => view().route.getLatLngs().length), 0);

    await page.evaluate(() => view().usrSetRoute(view().trackers.slice(0, 2)));
    await button.click();
    // Leaflet оставляет закрытую карточку в DOM до конца анимации исчезновения.
    await map.locator('.usr-map-info').waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => view().route.getLatLngs().length), 598);
    await district.click();
    await usrCheckDistrict(page);
    assert.ok(await page.evaluate(() => {
        const points = view().route.getLatLngs();
        return points.length === 2 && points.every((point, i) => point.equals(view().trackers[i]));
    }), 'После просмотра маршрута должна восстановиться линия, заданная через usrSetRoute');

    await page.evaluate(() => view().usrSetRoute([]));
    await button.click();
    const demo = await page.evaluate(() => view().trackers);
    await page.evaluate(() => view().usrSetTrackers([{ ...view().trackers[0], id: 'ТК-16' }]));
    assert.ok(await button.isHidden());
    await select.selectOption('ТК-16');
    assert.match(await map.locator('.usr-map-info').innerText(), /ТК-16/);
    assert.equal(await page.evaluate(() => view().route.getLatLngs().length), 0);
    await page.evaluate(items => view().usrSetTrackers(items), demo);
    await district.click();
    await map.locator('.usr-map-info').waitFor({ state: 'detached' });
    await usrCheckDistrict(page);
}

/**
 * Проверяет слияние групп, раскрытие мышью и клавиатурой и выбор очень близких трекеров.
 * @param {object} page Страница Playwright с четырьмя демонстрационными трекерами.
 * @param {object} map Локатор Playwright для контейнера карты.
 * @returns {Promise<void>} Завершение проверок группировки и восстановления исходного набора.
 */
async function usrCheckClusters(page, map) {
    const groups = map.locator('.usr-map-cluster');
    const markers = map.locator('.usr-map-marker');
    const zoomOut = map.locator('.leaflet-control-zoom-out');
    const select = map.locator('select');
    const popup = map.locator('.usr-map-info');
    await page.evaluate(() => { view().map.setZoom(11, { animate: false }); });
    assert.equal(await markers.count(), 4);
    await zoomOut.click();
    await groups.nth(1).waitFor();
    assert.deepEqual(await groups.allTextContents(), ['2', '2']);
    assert.equal(await markers.count(), 0);
    if (process.env.MAP_PREVIEW) {
        await map.screenshot({ path: path.join(process.env.MAP_PREVIEW, 'clusters.png'), animations: 'disabled' });
    }
    await zoomOut.click();
    await groups.filter({ hasText: '4' }).waitFor();
    assert.equal(await usrTrackerCount(map), 4);
    if (process.env.MAP_PREVIEW) {
        await map.screenshot({ path: path.join(process.env.MAP_PREVIEW, 'merged.png'), animations: 'disabled' });
    }
    await groups.click();
    await groups.nth(1).waitFor();
    assert.deepEqual(await groups.allTextContents(), ['2', '2']);
    await groups.first().press('Enter');
    await markers.nth(3).waitFor();
    assert.equal(await groups.count(), 0);
    assert.deepEqual((await markers.allTextContents()).sort(), ['ТК-01', 'ТК-02', 'ТК-03', 'ТК-04']);

    // На уровне 15 трекеры всё ещё в одной группе. Обновление данных меняет её численность.
    const demo = await page.evaluate(() => view().trackers);
    const near = demo.slice(0, 3).map((item, i) => ({ ...item, lat: 55.75, lng: 37.6 + i * 0.000001 }));
    await page.evaluate(items => view().usrSetTrackers(items), near);
    assert.deepEqual(await groups.allTextContents(), ['3']);
    await page.evaluate(items => view().usrSetTrackers(items), near.slice(1));
    assert.deepEqual(await groups.allTextContents(), ['2']);
    assert.equal(await markers.count(), 0);
    await groups.click();
    assert.ok(await page.evaluate(() => view().map.getZoom() === view().map.getMaxZoom()));
    assert.deepEqual(await page.evaluate(() => view().trackers), near.slice(1));
    for (const marker of await markers.all()) {
        await marker.click({ trial: true });
    }
    assert.equal(await page.evaluate(() => view().leaders.getLatLngs().length), 2);
    if (process.env.MAP_PREVIEW) {
        await select.hover();
        await map.screenshot({ path: path.join(process.env.MAP_PREVIEW, 'separated.png'), animations: 'disabled' });
    }
    await page.evaluate(() => view().usrShowAll());
    assert.equal(await page.evaluate(() => view().leaders.getLatLngs().length), 0);
    assert.deepEqual(await groups.allTextContents(), ['2']);
    await select.selectOption('ТК-03');
    await popup.waitFor();
    assert.match(await popup.innerText(), /ТК-03.*Экипаж/s);
    assert.equal(await select.inputValue(), 'ТК-03');
    assert.ok(await page.evaluate(() => view().map.getZoom() === view().map.getMaxZoom()));
    assert.deepEqual((await markers.allTextContents()).sort(), ['ТК-02', 'ТК-03']);
    await page.evaluate(() => { view().map.setZoom(15, { animate: false }); });
    await popup.waitFor({ state: 'hidden' });
    assert.equal(await select.inputValue(), '');
    assert.deepEqual(await groups.allTextContents(), ['2']);
    await page.evaluate(() => {
        const { map, select } = view();
        map.once('zoomanim', () => {
            select.value = 'ТК-02';
            select.dispatchEvent(new Event('change'));
            map.fire('resize');
        });
        map.zoomOut();
    });
    await page.waitForFunction(() => document.querySelector('.usr-map-info')?.innerText.includes('ТК-02'));
    assert.equal(await select.inputValue(), 'ТК-02');
    await usrCheckOverlaps(page, map, demo);
    await page.evaluate(items => view().usrSetTrackers(items), demo);
    assert.equal(await usrTrackerCount(map), 4);
    assert.ok(await page.evaluate(() => view().map === firstMap && view().district === firstDistrict && providerCalls === 1));
}

/**
 * Проверяет две соседние пары совпадающих меток и слияние групп с перекрывающимися центрами.
 * @param {object} page Страница Playwright с загруженной картой.
 * @param {object} map Локатор Playwright для контейнера карты.
 * @param {object[]} demo Четыре трекера с разными идентификаторами id и состояниями status.
 * @returns {Promise<void>} Завершение проверок плотной расстановки.
 */
async function usrCheckOverlaps(page, map, demo) {
    await page.evaluate(items => {
        const { map } = view();
        const zoom = map.getMaxZoom();
        const center = map.project([55.75, 37.6], zoom);
        view().usrSetTrackers([0, 0, 32, 32].map((dy, i) => ({
            ...items[i], ...map.unproject(center.add([0, dy]), zoom)
        })));
        map.setView([55.75, 37.6], zoom, { animate: false });
    }, demo);
    const markers = map.locator('.usr-map-marker');
    assert.equal(await markers.count(), 4);
    for (const marker of await markers.all()) {
        await marker.click({ trial: true });
    }
    await page.evaluate(item => {
        const { map } = view();
        const zoom = map.getMaxZoom() - 1;
        const center = map.project([55.75, 37.6], zoom);
        view().usrSetTrackers([0, 47, 47, 47, 47, 49, 49].map((dx, i) => ({
            ...item, id: 'М-' + i, ...map.unproject(center.add([dx, 0]), zoom)
        })));
        map.setView([55.75, 37.6], zoom, { animate: false });
    }, demo[0]);
    assert.deepEqual(await map.locator('.usr-map-cluster').allTextContents(), ['7']);
    assert.ok(await page.evaluate(() => {
        const { map, markers, trackers } = view();
        const center = map.project(markers.getLayers()[0].getLatLng());
        const mean = trackers.reduce((sum, item) => sum + map.project(item).x, 0) / trackers.length;
        return Math.abs(center.x - mean) < 0.01;
    }), 'Центр объединённой группы должен учитывать все семь исходных координат');
}

/**
 * Проверяет прямые запросы геометрии, независимый повтор и отмену при смене трекера или экземпляра карты.
 * @param {object} page Страница Playwright с моделью раздела и локальным провайдером.
 * @param {object} map Локатор Playwright для контейнера карты.
 * @returns {Promise<void>} Завершение проверки с загруженной серверной областью.
 */
async function usrCheckMapData(page, map) {
    const headers = { 'Access-Control-Allow-Origin': '*' };
    const area = { name: 'Зона', points: [
        { lat: 56, lng: 38 }, { lat: 56.1, lng: 38 }, { lat: 56.1, lng: 38.1 }
    ] };
    const track = { start: 'Склад', finish: 'Пункт <b>2</b>', points: [
        { lat: 55.7, lng: 37.6 }, { lat: 55.71, lng: 37.61 }, { lat: 55.72, lng: 37.65 }
    ] };
    // Для каждого URL ответы идут по порядку. null оставляет запрос открытым до явного ответа или отмены.
    const replies = {
        '/api/area': [{ status: 503, body: 'private-area-error' }, null, null, { json: area }],
        '/api/route': [{ json: { points: [{ lat: 91, lng: 0 }, track.points.at(-1)] } },
            { json: track }, { json: track }, null]
    };
    const calls = [];
    let delayed;
    await page.route('https://test.invalid/api/**', route => {
        const request = route.request();
        const { pathname, searchParams } = new URL(request.url());
        calls.push([request.method(), pathname, Object.fromEntries(searchParams)]);
        const reply = replies[pathname]?.shift();
        if (reply === undefined) return route.fallback();
        if (reply) return route.fulfill({ headers, ...reply });
        delayed = route;
    });
    const district = map.locator('.usr-map-legend button');
    const button = map.locator('.usr-map-route-button');
    const finish = map.locator('.usr-map-route-finish');
    const select = map.locator('select');
    await page.evaluate(() => {
        /** @inheritdoc */
        model.usrGetMapDataConfig = function() {
            return { routeUrl: '/api/route', areaUrl: '/api/area', areaId: 'тест & 1', timeoutMs: 3000 };
        };
        model.onRender();
    });
    await map.locator('.usr-map-legend button[title*="Повторить"]').waitFor();
    assert.deepEqual(calls, [['GET', '/api/area', { areaId: 'тест & 1' }]]);
    assert.doesNotMatch(await map.innerText(), /Химки|private-area-error/);
    assert.ok(await page.evaluate(() => !view().district.getBounds().isValid()));
    assert.equal(await usrTrackerCount(map), demoCount);

    // Пока повторный запрос контура ожидает ответа, пробуем некорректный и корректный путь.
    await district.click();
    await page.evaluate(() => { view().usrRefresh(); view().usrSetRoute(view().trackers.slice(0, 2)); });
    await button.click();
    await map.locator('.usr-map-route-button[title*="Повторить"]').waitFor();
    assert.equal(await finish.count(), 0);
    assert.match(await map.locator('.usr-map-info').innerText(), /ТК-16/);
    assert.equal(await page.evaluate(() => view().route.getLatLngs().length), 2);
    await button.click();
    await finish.waitFor();
    assert.equal(await finish.innerText(), track.finish);
    assert.equal(await finish.locator('b').count(), 0);
    assert.deepEqual(calls.slice(1), [calls[0], ['GET', '/api/route', { trackerId: 'ТК-16' }],
        ['GET', '/api/route', { trackerId: 'ТК-16' }]]);
    await delayed.fulfill({ headers, json: area });
    await district.filter({ hasText: area.name }).waitFor();
    assert.equal(await map.locator('.usr-map-legend a:visible').count(), 0);
    assert.ok(await page.evaluate(points => {
        const { map, route, trackers } = view();
        const line = route.getLatLngs();
        return line.length === points.length && line.every((point, i) => point.equals(points[i])) &&
            line.at(-1).equals(trackers.find(item => item.id === 'ТК-16')) && map.getBounds().contains(route.getBounds());
    }, track.points), 'Поздняя граница не должна сдвинуть карту с маршрута');
    await district.click();
    assert.ok(await page.evaluate(() => {
        const { map, district, route } = view();
        return district.getBounds().equals([[56, 38], [56.1, 38.1]]) && map.getBounds().contains(district.getBounds()) &&
            route.getLatLngs().length === 2;
    }), 'Обзор загруженной зоны должен вернуть независимую линию раздела');

    // Финиш не совпадает с позицией переданного трекера. Проверяем отказ и отмену повтора другим выбором.
    await page.evaluate(() => view().usrSetTrackers([
        { ...view().trackers[0], id: 'А + 2', hasRoute: true }, view().trackers[1]
    ]));
    await select.selectOption('А + 2');
    await map.locator('.usr-map-route-button[title*="Повторить"]').waitFor();
    assert.deepEqual(calls.at(-1), ['GET', '/api/route', { trackerId: 'А + 2' }]);
    assert.equal(await finish.count(), 0);
    const pending = page.waitForRequest('https://test.invalid/api/route**');
    await button.click();
    const request = await pending;
    const aborted = page.waitForEvent('requestfailed', { predicate: item => item === request, timeout: 1500 });
    await select.selectOption('ТК-02');
    await aborted;
    await delayed.fulfill({ headers, json: track });
    assert.equal(await select.inputValue(), 'ТК-02');
    assert.equal(await page.evaluate(() => view().route.getLatLngs().length), 2);

    const loading = page.waitForRequest('https://test.invalid/api/area**');
    await page.evaluate(() => view().usrLoadArea('Вторая зона'));
    const previous = await loading;
    const cancelled = page.waitForEvent('requestfailed', { predicate: item => item === previous, timeout: 1500 });
    await page.evaluate(() => model.onRender());
    await cancelled;
    await delayed.fulfill({ headers, json: { ...area, name: 'Старая зона' } });
    await district.filter({ hasText: area.name }).waitFor();
    assert.deepEqual(calls.slice(-2), [['GET', '/api/area', { areaId: 'Вторая зона' }], calls[0]]);
    assert.equal(await district.innerText(), area.name);
    assert.equal(await usrTrackerCount(map), demoCount);
    assert.ok(await page.evaluate(() => view().map.getBounds().contains(view().district.getBounds())));

    // У переданного готового пути приоритет перед запросом, даже когда задан hasRoute.
    const requestCount = calls.length;
    await page.evaluate(route => view().usrSetTrackers([{
        ...view().trackers[0], ...route.points.at(-1), hasRoute: true, route
    }]), track);
    await button.click();
    await finish.waitFor();
    assert.equal(await finish.innerText(), track.finish);
    assert.equal(calls.length, requestCount);
}

/**
 * Проверяет запуск карты, геометрию, группировку, подсказки, фильтры, отказы и очистку узкой панели.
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
        for (const name of ['UsrCartographyMapProvider', 'UsrCartographyLuzhnikiRoute', 'UsrCartographyTrackers',
            'UsrCartographyKhimki', 'UsrCartographyMapData', 'UsrCartographyClusters', 'UsrCartographyMap',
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
        const van = markers.filter({ hasText: 'ТК-01' });
        const courier = markers.filter({ hasText: 'ТК-02' });
        const select = map.locator('select');
        const popup = map.locator('.usr-map-info');
        const tooltip = map.locator('.usr-map-tooltip');
        const notice = map.locator('.usr-map-notice');
        assert.deepEqual(await page.evaluate(() => window.providerDependencies), ['MapsUtilities']);
        assert.equal(await page.evaluate(() => requirejs.defined('BaseMapsModule')), false);
        assert.equal(await usrTrackerCount(map), 0);
        assert.equal(requests, 0);
        assert.equal(await page.evaluate(() => providerCalls), 0);
        await page.evaluate(() => { model.set('IsCardVisible', false); model.onSectionModeChanged(); });
        await map.locator('.leaflet-tile-loaded').first().waitFor();
        assert.equal(await usrTrackerCount(map), demoCount);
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
        const showDistrict = map.getByRole('button', { name: 'Химки' });
        const showTrackers = map.getByRole('button', { name: 'Показать все трекеры' });
        await usrCheckDistrict(page);
        await page.evaluate(() => { window.firstDistrict = view().district; });
        assert.deepEqual(await page.evaluate(() => {
            const { map, district } = view();
            // Химки, Сходня, Лунёво и Брёхово внутри границы, Зеленоград и Долгопрудный снаружи.
            const places = [[55.89173, 37.4397], [55.9512, 37.2995], [56.01132, 37.34895],
                [55.93272, 37.19077], [55.99197, 37.21424], [55.93415, 37.51424]];
            return places.map(point => district.getElement().isPointInFill(map.latLngToLayerPoint(point)));
        }), [true, true, true, true, false, false]);
        if (process.env.MAP_PREVIEW) {
            await map.screenshot({ path: path.join(process.env.MAP_PREVIEW, 'khimki.png'), animations: 'disabled' });
        }
        for (const expanded of [true, false]) {
            await usrToggleMap(page, initialMapBounds, expanded);
            await usrCheckDistrict(page);
        }
        await usrCheckTrackerRoute(page, map, initialMapBounds);
        await showTrackers.click();
        assert.ok(await page.evaluate(() => view().trackers.every(item => view().map.getBounds().contains(item))));
        assert.equal(await usrTrackerCount(map), demoCount);
        assert.equal(await select.locator('option:not([value=""])').count(), demoCount);
        await select.selectOption('ТК-34');
        await popup.waitFor();
        assert.match(await popup.innerText(), /ТК-34.*Фургон/s);
        await showTrackers.click();
        await popup.waitFor({ state: 'hidden' });
        // Для проверки подсказок и слияния двух пар оставляем четыре исходные точки.
        await page.evaluate(() => view().usrSetTrackers(view().trackers.slice(0, 4)));
        const moving = await usrHoverTracker(van, tooltip);
        assert.match(moving, /ТК-01.*Фургон.*В пути.*38\s*км\/ч.*12:46/s);
        assert.ok(await popup.isHidden());
        if (process.env.MAP_PREVIEW) {
            await map.screenshot({ path: path.join(process.env.MAP_PREVIEW, 'hover.png'), animations: 'disabled' });
        }
        await select.hover();
        await tooltip.waitFor({ state: 'hidden' });
        // Автосдвиг карты может закончиться позднее анимации карточки.
        await page.evaluate(() => {
            view().map.once('autopanstart', () => {
                window.popupPan = new Promise(resolve => view().map.once('moveend', () => resolve()));
            });
        });
        await van.click();
        await popup.waitFor();
        await tooltip.waitFor({ state: 'hidden' });
        await page.waitForFunction(() => getComputedStyle(document.querySelector('.leaflet-popup')).opacity === '1');
        await page.evaluate(() => window.popupPan);
        const stopped = await usrHoverTracker(courier, tooltip);
        assert.match(stopped, /ТК-02.*Курьер.*Стоянка.*0\s*км\/ч.*12:45/s);
        assert.match(await popup.innerText(), /ТК-01/);
        await select.hover();
        await tooltip.waitFor({ state: 'hidden' });
        for (const expanded of [true, false]) {
            await usrToggleMap(page, initialMapBounds, expanded);
            assert.equal(await select.inputValue(), 'ТК-01');
            assert.ok(await popup.isVisible());
        }
        await showDistrict.click();
        await popup.waitFor({ state: 'hidden' });
        assert.equal(await select.inputValue(), '');
        await usrCheckDistrict(page);
        await page.evaluate(() => {
            window.demo = view().trackers;
            view().usrSetTrackers([
                { ...demo[0], lat: 55.700, lng: 37.500 },
                { ...demo[1], lat: 55.744, lng: 37.687 }
            ]);
        });
        await van.click({ trial: true });
        await van.locator('span').click({ trial: true });
        await page.evaluate(() => view().usrSetTrackers(demo));
        await showDistrict.click();
        await usrCheckDistrict(page);
        await showTrackers.click();
        await usrCheckClusters(page, map);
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
            assert.equal(await usrTrackerCount(map), 4);
            assert.ok(await map.locator('.usr-map-marker, .usr-map-cluster').evaluateAll(items => items.every(item => {
                const rect = item.getBoundingClientRect();
                const label = item.querySelector('span')?.getBoundingClientRect() || rect;
                const host = item.closest('.usr-cartography-map');
                const panel = host.getBoundingClientRect();
                const attribution = host.querySelector('.leaflet-control-attribution').getBoundingClientRect();
                const legend = host.querySelector('.usr-map-legend').getBoundingClientRect();
                return rect.left >= panel.left && label.right <= panel.right && rect.top >= panel.top &&
                    rect.bottom <= panel.bottom && (label.right <= attribution.left || label.bottom <= attribution.top) &&
                    (rect.left >= legend.right || rect.bottom <= legend.top);
            })));
        }
        if (process.env.MAP_PREVIEW) await map.screenshot({ path: path.join(process.env.MAP_PREVIEW, 'overview.png') });
        await usrHoverTracker(courier, tooltip);
        await select.hover();
        await tooltip.waitFor({ state: 'hidden' });
        const offline = await usrHoverTracker(markers.filter({ hasText: 'ТК-04' }).locator('span'), tooltip);
        assert.match(offline, /ТК-04.*Тягач.*Нет связи.*11:32/s);
        assert.doesNotMatch(offline, /км\/ч/);
        await van.click();
        await popup.waitFor();
        // При быстром переходе Leaflet удаляет обе угасающие подсказки после анимации.
        await page.waitForFunction(() => !document.querySelector('.usr-map-tooltip'));
        assert.match(await popup.innerText(), /38 км\/ч/);
        assert.equal(await select.inputValue(), 'ТК-01');
        await select.selectOption('ТК-04');
        await page.waitForFunction(() => document.querySelector('.usr-map-info')?.innerText.includes('Нет связи'));
        await page.waitForFunction(() => getComputedStyle(document.querySelector('.leaflet-popup')).opacity === '1');
        if (process.env.MAP_PREVIEW) await map.screenshot({ path: path.join(process.env.MAP_PREVIEW, 'popup.png') });
        await showTrackers.click();
        await popup.waitFor({ state: 'hidden' });
        assert.equal(await select.inputValue(), '');
        await markers.filter({ hasText: 'ТК-03' }).focus();
        await tooltip.waitFor();
        assert.match(await tooltip.innerText(), /ТК-03.*Экипаж/s);
        await van.hover();
        await page.waitForFunction(() => {
            const tips = document.querySelectorAll('.usr-map-tooltip');
            return tips.length === 1 && tips[0].textContent.includes('ТК-01');
        });
        await page.evaluate(() => {
            view().usrSetRoute(view().trackers.slice(0, 3));
            view().usrSetTrackers([{ ...view().trackers[0], name: '<b>Данные</b>' }, { lat: NaN, lng: 0 }]);
        });
        assert.equal(await markers.count(), 1);
        await tooltip.waitFor({ state: 'hidden' });
        await markers.first().hover();
        await tooltip.waitFor();
        assert.match(await tooltip.innerText(), /<b>Данные<\/b>/);
        assert.equal(await tooltip.locator('b').count(), 0);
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
        assert.equal(await usrTrackerCount(map), 0);
        assert.equal(await page.evaluate(() => view().route.getLatLngs().length), 0);
        assert.ok(await showDistrict.isEnabled());
        assert.ok(await showTrackers.isDisabled());
        assert.ok(await page.evaluate(() => view().district === firstDistrict));
        await usrCheckDistrict(page);
        await page.evaluate(() => {
            window.previous = { model: view().provider.model, module: view().provider.module, canvas: view().canvas.id };
            window.mode = 'default';
            model.onRender();
        });
        await map.locator('.leaflet-tile-loaded').first().waitFor();
        assert.equal(await map.locator('.leaflet-control-attribution').innerText(), 'Тестовый сервис');
        await usrCheckDistrict(page);
        assert.ok(await page.evaluate(() => view().district !== firstDistrict));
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
        assert.equal(await usrTrackerCount(map), demoCount);
        assert.ok(await page.evaluate(() => view().canvas.id !== previous.canvas));
        await usrCheckDistrict(page);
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
        await map.locator('.usr-map-marker, .usr-map-cluster').first().waitFor();
        const failed = page.waitForEvent('requestfailed', request => request.url().includes('/pending/'));
        await delayedProbe.abort();
        await failed;
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        assert.ok(await page.evaluate(() => stale.destroyed && !stale.model && !stale.module));
        assert.equal(await page.evaluate(() => maskCalls), 0);
        assert.equal(await map.locator('.leaflet-container').count(), 1);
        assert.equal(await notice.textContent(), '');
        assert.equal(await usrTrackerCount(map), demoCount);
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
        assert.equal(await usrTrackerCount(map), demoCount);
        await usrCheckMapData(page, map);
        await page.setViewportSize({ width: 900, height: 520 });
        await page.waitForFunction(() => view().host.classList.contains('usr-cartography-map--narrow'));
        await page.evaluate(() => {
            const instance = view();
            model.destroy();
            instance.usrDestroy();
        });
        assert.equal(await map.evaluate(host => host.classList.contains('usr-cartography-map--narrow')), false);
        assert.deepEqual(errors, []);
        console.log('В Edge с RequireJS, Leaflet 1.9.4 и LESS проверены контур Химок, маршрут ТК-16, прямые запросы области и маршрута, повтор и отмена, группировка трекеров по масштабу, подсказки при наведении, расширение карты и возврат с выбранным трекером, оба разделителя при переключении фильтров, восстановление переданной линии, скрытие и возврат карты, отказы и очистка. BaseMapsModule и YandexMapsModule из .md, окружение, ответы сервера и тайлы имитированы.');
    } finally {
        await browser.close();
    }
}

usrCheckMap().catch(error => { console.error(error); process.exitCode = 1; });
