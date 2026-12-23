const fs = require('node:fs');
const vm = require('node:vm');
const { getEventListeners } = require('node:events');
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
const splitter = Object.assign(new EventTarget(), {
    classList: classList(),
    offsetWidth: 16,
    /** Имитирует фокус клавиатуры на разделителе. */
    focus() {},
    /**
     * Запоминает атрибут разделителя для проверки доступности.
     * @param {string} name Имя атрибута.
     * @param {string|number} value Устанавливаемое значение.
     */
    setAttribute(name, value) { this[name] = String(value); },
    /**
     * Запоминает захваченный указатель.
     * @param {number} id Идентификатор указателя.
     */
    setPointerCapture(id) { this.captured = id; },
    /**
     * Проверяет принадлежность указателя разделителю.
     * @param {number} id Идентификатор указателя.
     * @returns {boolean} Признак активного захвата.
     */
    hasPointerCapture(id) { return this.captured === id; },
    /**
     * Завершает захват активного указателя.
     * @param {number} id Идентификатор указателя.
     */
    releasePointerCapture(id) { assert.equal(this.captured, id); delete this.captured; }
});
const root = {
    parentElement: host,
    classList: classList(),
    style: {
        /**
         * Сохраняет значение свойства CSS.
         * @param {string} name Имя свойства.
         * @param {string} value Новое значение.
         */
        setProperty(name, value) { this[name] = value; },
        removeProperty(name) { delete this[name]; }
    },
    /**
     * Имитирует размеры рабочей области.
     * @returns {object} Верхняя граница и ширина в пикселях.
     */
    getBoundingClientRect: () => ({ top, width: 1016 }),
    /**
     * Находит дочерний элемент рабочей области.
     * @param {string} selector Селектор карты или разделителя.
     * @returns {object|null} Имитация узла, если он присутствует.
     */
    querySelector: selector => ({
        '.usr-cartography-splitter': splitter,
        '.usr-cartography-map': mapHost
    })[selector] || null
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
const modules = { UsrCartographyMap };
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
     * Загружает класс раскладки и модель раздела с имитацией модуля карты.
     * @param {string} name Имя схемы.
     * @param {string[]} dependencies Имена зависимостей в порядке аргументов фабрики.
     * @param {Function} factory Фабрика модели раздела.
     */
    define(name, dependencies, factory) {
        const expected = {
            UsrCartographyLayout: ['UsrCartographyMap'],
            CartographyService: ['UsrCartographyLayout', 'css!UsrCartographyThreePaneStyles']
        };
        assert.deepEqual(Array.from(dependencies), expected[name]);
        modules[name] = factory(...dependencies.map(id => modules[id]));
    }
};
for (const name of ['UsrCartographyLayout', 'CartographyService']) {
    vm.runInNewContext(fs.readFileSync(path.join(directory, name + '.js'), 'utf8'), context);
}
const definition = modules.CartographyService;
const parents = {
    UsrCartographyWorkspace: 'SectionContainer',
    UsrCartographyRegistry: 'UsrCartographyWorkspace',
    UsrCartographySplitter: 'UsrCartographyWorkspace',
    UsrCartographyMapHost: 'UsrCartographyWorkspace',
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
assert.ok(definition.diff.find(item => item.name === 'UsrCartographySplitter').values.wrapClass.includes('usr-cartography-splitter'));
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
/**
 * Посылает разделителю событие основного указателя.
 * @param {string} type Тип события указателя.
 * @param {number} x Положение указателя по горизонтали в пикселях.
 * @param {number} [id] Идентификатор указателя.
 */
function usrPointer(type, x, id = 1) {
    splitter.dispatchEvent(Object.assign(new Event(type), { pointerId: id, clientX: x, button: 0, isPrimary: true }));
}
model.onRender();
assert.equal(root.style.height, '646px');
assert.ok(host.classList.contains('usr-cartography-host'));
const firstMap = activeMap;
assert.ok(firstMap);
const afterRender = firstMap.refreshes;
fakeWindow.innerHeight = 520;
listeners.get('resize').forEach(callback => callback());
flush();
assert.equal(root.style.height, '398px');
assert.ok(firstMap.refreshes > afterRender);
assert.equal(splitter['aria-valuenow'], '50');
const beforeDrag = firstMap.refreshes;
usrPointer('pointerdown', 500);
usrPointer('pointermove', 530);
usrPointer('pointermove', 600);
usrPointer('pointerup', 600, 2);
assert.equal(splitter.captured, 1);
assert.equal(frames.size, 1);
flush();
assert.equal(firstMap.refreshes, beforeDrag + 1);
assert.equal(splitter['aria-valuenow'], '60');
cardVisible = true;
events.get('change:IsCardVisible').forEach(callback => callback());
flush();
assert.ok(root.classList.contains('usr-cartography-workspace--suspended'));
assert.equal(root.style.height, undefined);
assert.equal(splitter.captured, undefined);
usrPointer('pointermove', 400);
assert.equal(frames.size, 0);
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
assert.equal(splitter['aria-valuenow'], '60');
usrPointer('pointerdown', 600);
listeners.get('blur').forEach(callback => callback(new Event('blur')));
assert.equal(splitter.captured, undefined);
usrPointer('pointerdown', 600);
usrPointer('pointercancel', 600);
assert.equal(splitter.captured, undefined);
usrPointer('pointerdown', 600);
model.onRender();
assert.equal(splitter.captured, undefined);
assert.equal(splitter['aria-valuenow'], '60');
assert.equal(getEventListeners(splitter, 'pointermove').length, 1);
assert.equal(listeners.get('blur').size, 1);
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
assert.equal(getEventListeners(splitter, 'pointerdown').length, 0);
hasWorkspace = true;
fakeWindow.ResizeObserver = undefined;
mapHost = { id: 'UsrCartographyMapHost' };
model.onRender();
assert.ok(activeMap);
usrPointer('pointerdown', 600);
usrPointer('pointermove', 450);
flush();
assert.equal(splitter['aria-valuenow'], '45');
model.onSectionModeChanged();
assert.equal(frames.size, 1);
model.destroy();
assert.equal(splitter.captured, undefined);
assert.equal(root.style['--usr-registry-share'], undefined);
for (const name of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture', 'keydown', 'dblclick']) {
    assert.equal(getEventListeners(splitter, name).length, 0, name);
}
assert.equal(listeners.get('blur').size, 0);
assert.equal(activeMap, null);
assert.equal(frames.size, 0);
assert.equal(listeners.get('resize').size, 0);
assert.equal(events.get('change:IsCardVisible').size, 0);
assert.equal(activeObservers, 0);
assert.equal(root.style.height, undefined);
assert.ok(!host.classList.contains('usr-cartography-host'));
assert.ok(parentCalls >= 4);
console.log(JSON.stringify({
    javascriptSyntax: files.length + ' files passed',
    amdDefinition: 'passed',
    viewportHeightUpdates: 'passed',
    cardMode: 'passed',
    splitterLifecycle: 'passed',
    rerenderAndCleanup: 'passed',
    missingContainers: 'passed',
    mapLifecycle: 'passed with a test double'
}, null, 2));
