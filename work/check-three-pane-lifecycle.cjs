const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const directory = path.resolve('outputs/CartographyService-three-panes');
const files = fs.readdirSync(directory).filter(name => name.endsWith('.js'));
files.forEach(file => new vm.Script(fs.readFileSync(path.join(directory, file), 'utf8'), { filename: file }));

function classList() {
    const values = new Set();
    return {
        add: name => values.add(name),
        remove: name => values.delete(name),
        toggle: (name, force) => force ? values.add(name) : values.delete(name),
        contains: name => values.has(name)
    };
}
const body = {};
const host = { parentElement: body, classList: classList() };
let top = 110;
let hasWorkspace = true;
let mapHost = { id: 'UsrCartographyMapHost' };
const root = {
    parentElement: host,
    classList: classList(),
    style: { removeProperty(name) { delete this[name]; } },
    getBoundingClientRect: () => ({ top }),
    /**
     * Находит контейнер карты внутри рабочей области.
     * @param {string} selector Селектор контейнера.
     * @returns {object|null} Имитация узла карты, если он присутствует.
     */
    querySelector: selector => selector === '.usr-cartography-map' ? mapHost : null
};
let activeMap = null;
class UsrCartographyMap {
    /**
     * Проверяет, что раздел создаёт единственную карту в предназначенном ей узле.
     * @param {object} element Имитация DOM-узла UsrCartographyMapHost.
     */
    constructor(element) {
        assert.ok(mapHost);
        assert.equal(element, mapHost);
        assert.equal(activeMap, null);
        activeMap = this;
        this.refreshes = 0;
    }

    /** Регистрирует обновление действующего экземпляра карты. */
    usrRefresh() {
        assert.equal(activeMap, this);
        this.refreshes++;
    }

    /** Проверяет однократное освобождение действующего экземпляра карты. */
    usrDestroy() {
        assert.equal(activeMap, this);
        activeMap = null;
    }
}
const listeners = new Map();
const frames = new Map();
let sequence = 0;
let definition;
let activeObservers = 0;
const fakeWindow = {
    BPMSoft: { ViewItemType: { CONTAINER: 7 } },
    innerHeight: 768,
    requestAnimationFrame(callback) { frames.set(++sequence, callback); return sequence; },
    cancelAnimationFrame(id) { frames.delete(id); },
    addEventListener(name, callback) { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name).add(callback); },
    removeEventListener(name, callback) { listeners.get(name)?.delete(callback); },
    ResizeObserver: class {
        constructor(callback) { this.callback = callback; activeObservers++; }
        observe() {}
        disconnect() { activeObservers--; }
    }
};
const fakeDocument = {
    body,
    documentElement: { contains: element => hasWorkspace && element === root },
    /**
     * Имитирует поиск корневого элемента раздела.
     * @param {string} id DOM-идентификатор.
     * @returns {object|null} Имитация рабочей области, если она отрисована.
     */
    getElementById: id => hasWorkspace && id === 'UsrCartographyWorkspace' ? root : null
};
const context = {
    window: fakeWindow,
    document: fakeDocument,
    /**
     * Загружает модель раздела с имитацией модуля карты.
     * @param {string} name Имя схемы.
     * @param {string[]} dependencies Имена зависимостей в порядке аргументов фабрики.
     * @param {Function} factory Фабрика модели раздела.
     */
    define(name, dependencies, factory) {
        assert.equal(name, 'CartographyService');
        assert.deepEqual(Array.from(dependencies), ['UsrCartographyMap', 'css!UsrCartographyThreePaneStyles']);
        definition = factory(UsrCartographyMap);
    }
};
vm.runInNewContext(fs.readFileSync(path.join(directory, 'CartographyService.js'), 'utf8'), context);
const parents = {
    UsrCartographyWorkspace: 'SectionContainer',
    UsrCartographyRegistry: 'UsrCartographyWorkspace',
    UsrCartographyRight: 'UsrCartographyWorkspace',
    UsrCartographyTopContent: 'UsrCartographyRight',
    UsrCartographyMapHost: 'UsrCartographyTopContent',
    UsrCartographyBottomContent: 'UsrCartographyRight',
    QuickFilterViewContainer: 'UsrCartographyRegistry',
    DataViewsContainer: 'UsrCartographyRegistry'
};
for (const [name, parent] of Object.entries(parents)) {
    const operation = name.startsWith('Usr') ? 'insert' : 'move';
    const matches = definition.diff.filter(item => item.operation === operation && item.name === name);
    assert.equal(matches.length, 1, name);
    assert.equal(matches[0].parentName, parent, name);
    assert.equal(matches[0].propertyName, 'items', name);
}
const mapValues = definition.diff.find(item => item.name === 'UsrCartographyMapHost').values;
assert.equal(mapValues.id, mapHost.id);
assert.ok(mapValues.wrapClass.includes('usr-cartography-map'));
assert.ok(definition.diff.find(item => item.name === 'UsrCartographyTopContent').values.wrapClass.includes('usr-cartography-three-pane__map-panel'));
assert.equal(definition.diff.find(item => item.name === 'DataGrid').values.controlConfig.scrollElId, 'UsrCartographyRegistry');

const events = new Map();
let cardVisible = false;
let parentCalls = 0;
const model = Object.assign({
    get: name => name === 'IsCardVisible' ? cardVisible : undefined,
    on(name, callback) { if (!events.has(name)) events.set(name, new Set()); events.get(name).add(callback); },
    un(name, callback) { events.get(name)?.delete(callback); },
    callParent() { parentCalls++; }
}, definition.methods);
function flush() {
    const pending = Array.from(frames.values());
    frames.clear();
    pending.forEach(callback => callback());
}
model.onRender();
assert.equal(root.style.height, '646px');
assert.ok(host.classList.contains('usr-cartography-three-pane-host'));
const firstMap = activeMap;
assert.ok(firstMap);
const afterRender = firstMap.refreshes;
fakeWindow.innerHeight = 520;
listeners.get('resize').forEach(callback => callback());
flush();
assert.equal(root.style.height, '398px');
assert.ok(firstMap.refreshes > afterRender);
cardVisible = true;
events.get('change:IsCardVisible').forEach(callback => callback());
flush();
assert.ok(root.classList.contains('usr-cartography-three-pane--suspended'));
assert.equal(root.style.height, undefined);
const beforeReturn = firstMap.refreshes;
listeners.get('resize').forEach(callback => callback());
flush();
assert.equal(firstMap.refreshes, beforeReturn);
cardVisible = false;
model.onSectionModeChanged();
flush();
assert.equal(root.style.height, '398px');
assert.equal(activeMap, firstMap);
assert.ok(firstMap.refreshes > beforeReturn);
model.onRender();
assert.ok(activeMap);
assert.notEqual(activeMap, firstMap);
assert.equal(listeners.get('resize').size, 1);
assert.equal(events.get('change:IsCardVisible').size, 1);
assert.equal(activeObservers, 1);
top = 800;
listeners.get('resize').forEach(callback => callback());
flush();
assert.equal(root.style.height, '0px');
top = 110;
mapHost = null;
model.onRender();
assert.equal(activeMap, null);
assert.equal(root.style.height, '398px');
hasWorkspace = false;
model.onRender();
assert.equal(listeners.get('resize').size, 0);
assert.equal(events.get('change:IsCardVisible').size, 0);
assert.equal(activeObservers, 0);
hasWorkspace = true;
mapHost = { id: 'UsrCartographyMapHost' };
model.onRender();
assert.ok(activeMap);
model.onSectionModeChanged();
assert.equal(frames.size, 1);
model.destroy();
assert.equal(activeMap, null);
assert.equal(frames.size, 0);
assert.equal(listeners.get('resize').size, 0);
assert.equal(events.get('change:IsCardVisible').size, 0);
assert.equal(activeObservers, 0);
assert.equal(root.style.height, undefined);
assert.ok(!host.classList.contains('usr-cartography-three-pane-host'));
assert.ok(parentCalls >= 4);
console.log(JSON.stringify({
    javascriptSyntax: files.length + ' files passed',
    amdDefinition: 'passed',
    viewportHeightUpdates: 'passed',
    cardMode: 'passed',
    rerenderAndCleanup: 'passed',
    missingContainers: 'passed',
    mapLifecycle: 'passed with a test double'
}, null, 2));
