const fs = require('node:fs');
const vm = require('node:vm');
const { getEventListeners } = require('node:events');
const assert = require('node:assert/strict');
const path = require('node:path');
const directory = path.resolve('outputs/CartographyService-three-panes');
const files = fs.readdirSync(directory).filter(name => name.endsWith('.js'));
files.forEach(file => new vm.Script(fs.readFileSync(path.join(directory, file), 'utf8'), { filename: file }));

/**
 * Имитирует управление классами DOM-узла.
 * @returns {object} Методы добавления, удаления, переключения и проверки классов.
 */
function classList() {
    const values = new Set();
    return {
        add: name => values.add(name),
        remove: (...names) => names.forEach(name => values.delete(name)),
        toggle: (name, force) => force ? values.add(name) : values.delete(name),
        contains: name => values.has(name)
    };
}
const body = {};
const host = { parentElement: body, classList: classList() };
let top = 110;
let hasWorkspace = true;
let mapHost = { id: 'UsrCartographyMapHost' };
let bottom = { id: 'UsrCartographyBottomContent' };
/**
 * Создаёт сетку для имитации колонок или строк.
 * @returns {object} Классы и изменяемые свойства CSS контейнера.
 */
function usrGrid() {
    return {
        classList: classList(),
        style: {
            /**
             * Сохраняет значение свойства CSS.
             * @param {string} name Имя свойства.
             * @param {string} value Новое значение.
             */
            setProperty(name, value) { this[name] = value; },
            /**
             * Удаляет свойство CSS при отключении раскладки.
             * @param {string} name Имя свойства.
             */
            removeProperty(name) { delete this[name]; }
        }
    };
}

/**
 * Создаёт независимую полосу с поддержкой захвата указателя.
 * @param {object} parent Сетка, размеры которой меняет разделитель.
 * @returns {EventTarget} Узел разделителя с имитацией атрибутов и событий.
 */
function usrSplitter(parent) {
    return Object.assign(new EventTarget(), {
        parentElement: parent,
        classList: classList(),
        offsetWidth: 8,
        offsetHeight: 8,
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
}
const root = {
    ...usrGrid(),
    parentElement: host,
    clientWidth: 1008,
    /**
     * Имитирует размеры рабочей области.
     * @returns {object} Верхняя граница и ширина в пикселях.
     */
    getBoundingClientRect: () => ({ top, width: 1008 }),
    /**
     * Находит дочерний элемент рабочей области.
     * @param {string} selector Селектор карты, нижней панели или разделителя.
     * @returns {object|null} Имитация узла, если он присутствует.
     */
    querySelector: selector => ({
        '.usr-cartography-splitter--vertical': splitter,
        '.usr-cartography-splitter--horizontal': horizontal,
        '.usr-cartography-bottom': bottom,
        '.usr-cartography-map': mapHost
    })[selector] || null
};
const right = { ...usrGrid(), clientHeight: 408 };
const splitter = usrSplitter(root);
const horizontal = usrSplitter(right);
let activeMap = null;
class UsrCartographyMap {
    /**
     * Проверяет, что раздел создаёт единственную карту в предназначенном ей узле.
     * @param {object} element Имитация DOM-узла UsrCartographyMapHost.
     * @param {object} [config] Настройки источников routeUrl, areaUrl, areaId и тайм-аут timeoutMs в миллисекундах.
     */
    constructor(element, config) {
        assert.ok(mapHost);
        assert.equal(element, mapHost);
        assert.equal(activeMap, null);
        activeMap = this;
        this.config = config;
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
const modules = { UsrCartographyMap, ConfigurationEnums: { CardStateV2: { EDIT: 'edit' } } };
let activeObservers = 0;
const fakeWindow = {
    BPMSoft: {
        ViewItemType: { CONTAINER: 7, BUTTON: 5 },
        controls: { ButtonEnums: { style: { TRANSPARENT: 'transparent' } } },
        DataValueType: { TEXT: 1 },
        ViewModelColumnType: { VIRTUAL_COLUMN: 2 },
        GUID_EMPTY: '00000000-0000-0000-0000-000000000000'
    },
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
            UsrCartographyPaneSplitter: [],
            UsrCartographyLayout: ['UsrCartographyMap', 'UsrCartographyPaneSplitter'],
            CartographyService: ['UsrCartographyLayout', 'ConfigurationEnums', 'css!UsrCartographyThreePaneStyles']
        };
        assert.deepEqual(Array.from(dependencies), expected[name]);
        modules[name] = factory(...dependencies.map(id => modules[id]));
    }
};
for (const name of ['UsrCartographyPaneSplitter', 'UsrCartographyLayout', 'CartographyService']) {
    vm.runInNewContext(fs.readFileSync(path.join(directory, name + '.js'), 'utf8'), context);
}
const definition = modules.CartographyService;
const parents = {
    UsrCartographyDisplayModeButton: 'LeftGridUtilsContainer',
    UsrCartographyToggleMapButton: 'SeparateModeActionButtonsRightContainer',
    UsrCartographyWorkspace: 'SectionContainer',
    UsrCartographyRegistry: 'UsrCartographyWorkspace',
    UsrCartographySplitter: 'UsrCartographyWorkspace',
    UsrCartographyRight: 'UsrCartographyWorkspace',
    UsrCartographyTopContent: 'UsrCartographyRight',
    UsrCartographyHorizontalSplitter: 'UsrCartographyRight',
    UsrCartographyBottomContent: 'UsrCartographyRight',
    UsrCartographyMapHost: 'UsrCartographyTopContent',
    QuickFilterViewContainer: 'UsrCartographyRegistry',
    LeftSectionContainer: 'UsrCartographyRegistry',
    DataViewsContainer: 'UsrCartographyRegistry'
};
for (const [name, parent] of Object.entries(parents)) {
    const operation = name.startsWith('Usr') ? 'insert' : 'move';
    const matches = definition.diff.filter(item => item.operation === operation && item.name === name);
    assert.equal(matches.length, 1, name);
    assert.equal(matches[0].parentName, parent, name);
    assert.equal(matches[0].propertyName, 'items', name);
}
const toggle = definition.diff.find(item => item.name === 'UsrCartographyToggleMapButton').values;
assert.equal(toggle.itemType, fakeWindow.BPMSoft.ViewItemType.BUTTON);
const caption = toggle.caption.bindTo;
const attribute = definition.attributes[caption];
assert.equal(attribute.type, fakeWindow.BPMSoft.ViewModelColumnType.VIRTUAL_COLUMN);
assert.equal(attribute.dataValueType, fakeWindow.BPMSoft.DataValueType.TEXT);
assert.equal(attribute.value, 'Расширить карту');
const modeButton = definition.diff.find(item => item.name === 'UsrCartographyDisplayModeButton').values;
assert.equal(modeButton.itemType, fakeWindow.BPMSoft.ViewItemType.BUTTON);
assert.equal(modeButton.style, fakeWindow.BPMSoft.controls.ButtonEnums.style.TRANSPARENT);
const modeCaption = modeButton.caption.bindTo;
const modeAttribute = definition.attributes[modeCaption];
assert.equal(modeAttribute.type, fakeWindow.BPMSoft.ViewModelColumnType.VIRTUAL_COLUMN);
assert.equal(modeAttribute.value, 'Режим отображения');
assert.deepEqual(Array.from(modeButton.menu.items, item => item.caption), ['Вариант 1', 'Вариант 2']);
const values = { [caption]: attribute.value, [modeCaption]: modeAttribute.value };
const mapValues = definition.diff.find(item => item.name === 'UsrCartographyMapHost').values;
assert.equal(mapValues.id, mapHost.id);
assert.ok(mapValues.wrapClass.includes('usr-cartography-map'));
for (const [name, axis] of [['UsrCartographySplitter', 'vertical'], ['UsrCartographyHorizontalSplitter', 'horizontal']]) {
    const classes = definition.diff.find(item => item.name === name).values.wrapClass;
    assert.ok(classes.includes('usr-cartography-splitter') && classes.includes('usr-cartography-splitter--' + axis));
}
assert.equal(definition.diff.find(item => item.name === 'DataGrid').values.controlConfig.scrollElId, 'UsrCartographyRegistry');

const events = new Map();
let cardVisible = false;
let parentCalls = 0;
const accountId = 'a5b92de6-7b3e-42cb-bad7-059a0b50487c';
let tabsLoads = 0;
let tabsModule = null;
const model = Object.assign({
    sandbox: {
        id: 'Section_1',
        /**
         * Проверяет параметры открытия записи и исключает параллельную загрузку второй карточки.
         * @param {string} name Имя модуля.
         * @param {object} config Параметры экземпляра id, renderTo, keepAlive и instanceConfig.
         */
        loadModule(name, config) {
            assert.equal(tabsModule, null);
            assert.equal(cardVisible, false);
            assert.equal(name, 'CardModuleV2');
            assert.equal(config.id, this.id + '_UsrCartographyPageTabs');
            assert.equal(config.renderTo, bottom.id);
            assert.equal(config.keepAlive, false);
            assert.deepEqual({ ...config.instanceConfig }, {
                schemaName: 'UsrCartographyAccountTabsPage', entitySchemaName: 'Account',
                primaryColumnValue: accountId, operation: 'edit', isSchemaConfigInitialized: true,
                useHistoryState: false, isSeparateMode: true
            });
            tabsModule = config;
            tabsLoads++;
        },
        /**
         * Проверяет выгрузку именно того экземпляра, который находится под картой.
         * @param {string} id Идентификатор экземпляра.
         * @param {string} renderTo DOM-идентификатор панели.
         * @param {boolean} keepAlive Признак сохранения модели в памяти.
         */
        unloadModule(id, renderTo, keepAlive) {
            assert.equal(id, tabsModule.id);
            assert.equal(renderTo, tabsModule.renderTo);
            assert.equal(keepAlive, false);
            tabsModule = null;
        }
    },
    /**
     * Читает состояние штатной карточки или атрибут раздела.
     * @param {string} name Имя атрибута.
     * @returns {boolean|string|undefined} Текущее значение атрибута.
     */
    get(name) { return name === 'IsCardVisible' ? cardVisible : values[name]; },
    /**
     * Записывает подпись кнопки в модель раздела.
     * @param {string} name Имя атрибута.
     * @param {string} value Новая подпись.
     */
    set(name, value) { values[name] = value; },
    on(name, callback) { if (!events.has(name)) events.set(name, new Set()); events.get(name).add(callback); },
    un(name, callback) { events.get(name)?.delete(callback); },
    callParent() { parentCalls++; }
}, definition.methods);
for (const item of modeButton.menu.items) {
    assert.equal(item.className, 'BPMSoft.MenuItem');
    model[item.click.bindTo](item.tag);
    assert.deepEqual(values, { [caption]: attribute.value, [modeCaption]: item.caption });
}
assert.equal(modeAttribute.value, 'Режим отображения');
const toggleMap = model[toggle.click.bindTo].bind(model);
function flush() {
    const pending = Array.from(frames.values());
    frames.clear();
    pending.forEach(callback => callback());
}
/**
 * Посылает разделителю событие основного указателя.
 * @param {string} type Тип события указателя.
 * @param {number} coordinate Положение указателя по рабочей оси в пикселях.
 * @param {EventTarget} [bar] Полоса, которой адресовано событие.
 * @param {number} [id] Идентификатор указателя.
 */
function usrPointer(type, coordinate, bar = splitter, id = 1) {
    bar.dispatchEvent(Object.assign(new Event(type), {
        pointerId: id, button: 0, isPrimary: true,
        clientX: bar === splitter ? coordinate : 0,
        clientY: bar === horizontal ? coordinate : 0
    }));
}
let mockId = '';
/**
 * Имитирует ручной ввод Id в конфигурации раздела.
 * @returns {object} Параметры карточки с тестовым идентификатором.
 */
model.usrGetTabsPageConfig = function() {
    return { ...definition.methods.usrGetTabsPageConfig(), primaryColumnValue: mockId };
};
// При обновлении раскладки до замещения раздела метод настройки карты ещё отсутствует.
delete model.usrGetMapDataConfig;
model.onRender();
assert.equal(activeMap.config, undefined);
assert.equal(root.style.height, '646px');
assert.ok(host.classList.contains('usr-cartography-host'));
assert.equal(splitter['aria-valuenow'], '50');
assert.equal(horizontal['aria-valuenow'], '50');
assert.equal(tabsLoads, 0, 'До подстановки Id модуль не загружается');
model.usrGetMapDataConfig = definition.methods.usrGetMapDataConfig;
mockId = fakeWindow.BPMSoft.GUID_EMPTY;
model.onRender();
assert.deepEqual(activeMap.config, model.usrGetMapDataConfig());
assert.equal(tabsLoads, 0);
mockId = accountId;
const panel = bottom;
bottom = null;
model.onRender();
assert.equal(tabsLoads, 0, 'Нет контейнера для загрузки');
bottom = panel;
model.onSectionModeChanged();
flush();
assert.equal(tabsLoads, 1);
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
usrPointer('pointerup', 600, splitter, 2);
assert.equal(splitter.captured, 1);
assert.equal(frames.size, 1);
flush();
assert.equal(firstMap.refreshes, beforeDrag + 1);
assert.equal(splitter['aria-valuenow'], '60');
assert.equal(horizontal['aria-valuenow'], '50');
usrPointer('pointerup', 600);
// При повторном сдвиге на 16/960 долей реестр должен свернуться без остатка.
root.clientWidth = 968;
splitter.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Enter' }));
for (let step = 0; step < 30; step++) {
    splitter.dispatchEvent(Object.assign(new Event('keydown'), { key: 'ArrowLeft' }));
}
flush();
assert.ok(root.classList.contains('usr-cartography-first-hidden'));
for (let step = 0; step < 36; step++) {
    splitter.dispatchEvent(Object.assign(new Event('keydown'), { key: 'ArrowRight' }));
}
flush();
assert.equal(splitter['aria-valuenow'], '60');
assert.ok(!root.classList.contains('usr-cartography-first-hidden'));
root.clientWidth = 1008;
usrPointer('pointerdown', 200, horizontal);
usrPointer('pointermove', 100, horizontal);
flush();
assert.equal(horizontal['aria-valuenow'], '25');
assert.equal(splitter['aria-valuenow'], '60');
// Переключение во время захвата завершает перетаскивание, обновляет карту за один кадр и сохраняет вкладки.
const beforeToggle = firstMap.refreshes;
const embedded = tabsModule;
toggleMap();
assert.equal(horizontal.captured, undefined);
assert.equal(frames.size, 1);
flush();
assert.equal(firstMap.refreshes, beforeToggle + 1);
assert.equal(model.get(caption), 'Вернуть панели');
assert.equal(splitter['aria-valuenow'], '0');
assert.equal(horizontal['aria-valuenow'], '100');
assert.equal(tabsModule, embedded);
toggleMap();
flush();
assert.equal(model.get(caption), 'Расширить карту');
assert.equal(splitter['aria-valuenow'], '60');
assert.equal(horizontal['aria-valuenow'], '25');
assert.equal(tabsModule, embedded);
// Возобновляем захват для проверки его сброса при открытии штатной карточки.
usrPointer('pointerdown', 100, horizontal);
cardVisible = true;
assert.equal(tabsLoads, 1);
events.get('change:IsCardVisible').forEach(callback => callback());
flush();
assert.equal(tabsModule, null);
assert.ok(root.classList.contains('usr-cartography-workspace--suspended'));
assert.equal(root.style.height, undefined);
assert.equal(splitter.captured, undefined);
assert.equal(horizontal.captured, undefined);
toggleMap();
usrPointer('pointermove', 400, horizontal);
assert.equal(frames.size, 0);
const beforeReturn = firstMap.refreshes;
listeners.get('resize').forEach(callback => callback());
flush();
assert.equal(firstMap.refreshes, beforeReturn);
cardVisible = false;
model.onSectionModeChanged();
flush();
assert.equal(tabsLoads, 2);
assert.equal(root.style.height, '398px');
assert.equal(activeMap, firstMap);
assert.ok(firstMap.refreshes > beforeReturn);
assert.equal(splitter['aria-valuenow'], '60');
assert.equal(horizontal['aria-valuenow'], '25');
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
assert.equal(horizontal['aria-valuenow'], '25');
// Прежняя раскладка должна пережить повторный рендер даже с уже скрытой картой.
horizontal.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Home' }));
flush();
toggleMap();
flush();
model.onRender();
assert.equal(model.get(caption), 'Вернуть панели');
toggleMap();
flush();
assert.equal(splitter['aria-valuenow'], '60');
assert.equal(horizontal['aria-valuenow'], '0');
usrPointer('pointerdown', 0, horizontal);
usrPointer('pointerup', 0, horizontal);
flush();
assert.equal(horizontal['aria-valuenow'], '25');
// Два нажатия до ближайшего кадра не должны терять исходные доли.
toggleMap();
toggleMap();
flush();
assert.equal(model.get(caption), 'Расширить карту');
assert.equal(splitter['aria-valuenow'], '60');
assert.equal(horizontal['aria-valuenow'], '25');
for (const bar of [splitter, horizontal]) {
    assert.equal(getEventListeners(bar, 'pointermove').length, 1);
}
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
toggleMap();
assert.equal(frames.size, 0);
assert.equal(tabsModule, null);
assert.equal(listeners.get('resize').size, 0);
assert.equal(events.get('change:IsCardVisible').size, 0);
assert.equal(activeObservers, 0);
for (const bar of [splitter, horizontal]) {
    assert.equal(getEventListeners(bar, 'pointerdown').length, 0);
}
hasWorkspace = true;
fakeWindow.ResizeObserver = undefined;
mapHost = { id: 'UsrCartographyMapHost' };
model.onRender();
assert.ok(activeMap);
usrPointer('pointerdown', 600);
usrPointer('pointermove', 450);
flush();
assert.equal(splitter['aria-valuenow'], '45');
usrPointer('pointerup', 450);
usrPointer('pointerdown', 100, horizontal);
usrPointer('pointermove', 395, horizontal);
flush();
assert.equal(horizontal['aria-valuenow'], '100');
assert.ok(right.classList.contains('usr-cartography-second-hidden'));
model.onSectionModeChanged();
assert.equal(frames.size, 1);
model.destroy();
assert.equal(tabsModule, null);
for (const bar of [splitter, horizontal]) {
    assert.equal(bar.captured, undefined);
    const grid = bar.parentElement;
    assert.equal(grid.style['--usr-first-share'], undefined);
    assert.equal(grid.style['--usr-second-share'], undefined);
    assert.ok(!grid.classList.contains('usr-cartography-second-hidden'));
    for (const name of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture', 'keydown', 'dblclick']) {
        assert.equal(getEventListeners(bar, name).length, 0, name);
    }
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
    displayModeMenu: 'passed',
    mapToggle: 'passed',
    splitterLifecycle: 'passed',
    rerenderAndCleanup: 'passed',
    missingContainers: 'passed',
    pageTabsLifecycle: 'passed with a sandbox test double',
    mapLifecycle: 'passed with a test double'
}, null, 2));
