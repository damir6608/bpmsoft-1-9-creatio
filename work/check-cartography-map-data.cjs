const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const modules = {};
const requests = [];
const timers = new Map();
const browser = {
    /**
     * Сохраняет запрос для ручной выдачи ответа, в том числе после отмены.
     * @param {string} address Полный адрес с параметрами.
     * @param {object} options Метод, заголовки, режим передачи cookies и сигнал отмены.
     * @returns {Promise<Response>} Ответ, которым управляет тест.
     */
    fetch(address, options) {
        return new Promise((resolve, reject) => {
            requests.push({ url: new URL(address), ...options, resolve, reject });
        });
    },
    /**
     * Запоминает таймер без ожидания реального времени.
     * @param {Function} callback Обработчик тайм-аута.
     * @param {number} delay Задержка в миллисекундах.
     * @returns {Function} Идентификатор для отмены таймера.
     */
    setTimeout(callback, delay) {
        timers.set(callback, delay);
        return callback;
    },
    clearTimeout: timers.delete.bind(timers)
};

/**
 * Подключает настоящие AMD-модули в порядке зависимостей.
 * @param {string} name Имя модуля.
 * @param {string[]} dependencies Имена его зависимостей.
 * @param {Function} factory Фабрика модуля.
 */
function usrDefine(name, dependencies, factory) {
    modules[name] = factory(...dependencies.map(id => modules[id]));
}

for (const suffix of ['Trackers', 'Khimki', 'LuzhnikiRoute', 'MapData']) {
    const filename = path.resolve(__dirname, '../outputs/CartographyService-three-panes/UsrCartography' + suffix + '.js');
    const load = vm.compileFunction(fs.readFileSync(filename, 'utf8'), ['define', 'window', 'document'], { filename });
    load(usrDefine, browser, { baseURI: 'https://test.invalid/0/' });
}
const { UsrCartographyMapData } = modules;
const config = { areaUrl: 'areas?lang=ru&areaId=old', routeUrl: '/routes', timeoutMs: 825 };
const points = [{ lat: 0, lng: 0 }, { lat: 1, lng: 1 }];
const triangle = [...points, { lat: 1, lng: 0 }, points[0]];

test('Заглушки возвращают независимые координаты без запросов и таймеров', async () => {
    const source = new UsrCartographyMapData({});
    for (const [kind, id] of [['area', 'khimki'], ['route', 'ТК-16']]) {
        const values = [];
        const apply = values.push.bind(values);
        await source.usrLoad(kind, id, apply);
        await source.usrLoad(kind, id, apply);
        await source.usrLoad(kind, 'unknown', apply);
        assert.deepEqual(values[0], values[1]);
        assert.notEqual(values[0].points, values[1].points);
        assert.notEqual(values[0].points[0], values[1].points[0]);
        assert.equal(values[2], null);
    }
    assert.equal(requests.length, 0);
    assert.equal(timers.size, 0);
});

test('Можно подключить только один обработчик и оставить заглушку второго слоя', async () => {
    for (const [url, id] of [['areaUrl', 'khimki'], ['routeUrl', 'ТК-16']]) {
        const source = new UsrCartographyMapData({ [url]: config[url] });
        const values = [];
        const apply = values.push.bind(values);
        const area = source.usrLoad('area', 'khimki', apply);
        const route = source.usrLoad('route', 'ТК-16', apply);
        assert.equal(requests.length, 1);
        const request = requests.shift();
        assert.equal(request.url.searchParams.get(url === 'areaUrl' ? 'areaId' : 'trackerId'), id);
        request.resolve(new Response(null, { status: 503 }));
        await Promise.all([area, route]);
        if (url === 'areaUrl') assert.equal(values[0].start, 'Лужники');
        else assert.equal(values[0].name, 'Химки');
        assert.equal(values[1], null);
        assert.equal(timers.size, 0);
    }
});

test('Новый маршрут отменяет только прежний, поздний ответ не поступает в карту', async () => {
    const source = new UsrCartographyMapData(config);
    const values = [];
    const apply = values.push.bind(values);
    const area = source.usrLoad('area', 'Сектор & 1', apply);
    const old = source.usrLoad('route', 'ТК-16', apply);
    const current = source.usrLoad('route', 'К+2/#', apply);
    const [district, stale, tracker] = requests.splice(0);
    assert.equal(district.url.pathname, '/0/areas');
    assert.deepEqual([...district.url.searchParams], [['lang', 'ru'], ['areaId', 'Сектор & 1']]);
    assert.equal(tracker.url.pathname, '/routes');
    assert.deepEqual([...tracker.url.searchParams], [['trackerId', 'К+2/#']]);
    assert.equal(tracker.method, 'GET');
    assert.equal(tracker.credentials, 'same-origin');
    assert.equal(tracker.cache, 'no-store');
    assert.equal(tracker.headers.Accept, 'application/json');
    assert.ok(stale.signal.aborted && !district.signal.aborted && !tracker.signal.aborted);
    assert.equal(timers.size, 2);
    tracker.resolve(Response.json({ points, start: 'А', finish: 'Б', extra: true }));
    await current;
    stale.resolve(Response.json({ points, start: 'Старый' }));
    await old;
    district.resolve(Response.json({ name: ' Север ', points: triangle }));
    await area;
    assert.deepEqual(values, [{ points, start: 'А', finish: 'Б' }, { name: 'Север', points: triangle }]);
    assert.equal(timers.size, 0);
});

test('Ошибки сети, JSON и геометрии не подменяют данные демонстрационными', async () => {
    const source = new UsrCartographyMapData(config);
    for (const [kind, response] of [
        ['route', new Error('offline')],
        ['route', new Response('{')],
        ['route', Response.json({ points }, { status: 403 })],
        ['route', Response.json({ points: [points[0]] })],
        ['route', Response.json({ points: [...points, null] })],
        ['route', Response.json({ points: [...points, { lat: '1', lng: 0 }] })],
        ['route', Response.json({ points: [...points, { lat: 86, lng: 0 }] })],
        ['area', Response.json({ points: [...triangle, { lat: 0, lng: 181 }] })],
        ['area', Response.json({ points: [...points, { lat: 2, lng: 2 }] })]
    ]) {
        const values = [];
        const pending = source.usrLoad(kind, kind === 'area' ? 'khimki' : 'ТК-16', values.push.bind(values));
        const request = requests.shift();
        if (response instanceof Error) request.reject(response);
        else request.resolve(response);
        await pending;
        assert.deepEqual(values, [null]);
        assert.equal(timers.size, 0);
    }
});

test('Тайм-аут охватывает чтение JSON, выгрузка отменяет оба запроса без уведомлений', async () => {
    const source = new UsrCartographyMapData(config);
    const values = [];
    const apply = values.push.bind(values);
    const pending = source.usrLoad('route', '1', apply);
    const slow = requests.shift();
    let finish;
    slow.resolve({ ok: true, json: () => new Promise(resolve => { finish = resolve; }) });
    await Promise.resolve();
    assert.equal(typeof finish, 'function');
    const [[expire, delay]] = timers;
    assert.equal(delay, config.timeoutMs);
    expire();
    assert.ok(slow.signal.aborted);
    assert.equal(timers.size, 0);
    assert.deepEqual(values, [null]);
    finish({ points });
    await pending;
    const area = source.usrLoad('area', '2', apply);
    const route = source.usrLoad('route', '3', apply);
    const [district, tracker] = requests.splice(0);
    source.usrDestroy();
    assert.ok(district.signal.aborted && tracker.signal.aborted);
    assert.equal(timers.size, 0);
    district.resolve(Response.json({ points: triangle }));
    tracker.reject(new Error('aborted'));
    await Promise.all([area, route]);
    assert.deepEqual(values, [null]);
});
