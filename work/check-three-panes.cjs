const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { promisify } = require('node:util');
const testDependencies = path.join(require('node:os').tmpdir(), 'cartography-test-dependencies');
const less = require(require.resolve('less', { paths: [__dirname, testDependencies] }));
const { chromium } = require('C:/Users/latyp/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const directory = path.resolve('outputs/CartographyService-three-panes');
for (const file of fs.readdirSync(directory).filter(file => file.endsWith('.js'))) {
    new vm.Script(fs.readFileSync(path.join(directory, file), 'utf8'), { filename: file });
}
const styles = fs.readFileSync(path.join(directory, 'UsrCartographyThreePaneStyles.less'), 'utf8');

/**
 * Проверяет раскладку, кнопки, вкладки, фильтры и изоляцию стилей после компиляции LESS.
 * @returns {Promise<void>} Завершение проверок в Edge.
 */
async function usrCheckLayout() {
    // LESS 1.x передаёт в callback строку, более новые версии — объект с полем css.
    const result = await promisify(less.render.bind(less))(styles, {});
    const css = typeof result === 'string' ? result : result.css;
    for (const gap of [76, 112, 12]) {
        assert.ok(css.includes(`calc(100% - ${gap}px)`), 'LESS не должен вычитать пиксели из процентов');
    }
    const browser = await chromium.launch({ headless: true, channel: 'msedge' });
    try {
        const page = await browser.newPage();
        page.setDefaultTimeout(3000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        // Боковая панель занимает место в строке, а её содержимое привязано к окну.
        await page.setContent(`<!doctype html><style>
            body { margin: 0; font: 14px Arial; }
            .section-header { height: 80px; }
            #ActionsButtonContainer { margin: 8px 16px 0; }
            #SeparateModeActionButtonsContainer { display: flex; justify-content: space-between; }
            #SeparateModeActionButtonsRightContainer { display: flex; }
            #ActionsButtonContainer.inline #SeparateModeActionButtonsContainer { display: flow-root; }
            #ActionsButtonContainer.inline #SeparateModeActionButtonsLeftContainer { float: left; }
            #ActionsButtonContainer.inline #SeparateModeActionButtonsRightContainer { display: block; float: right; }
            main { margin: 0 16px; }
            #SectionContainer { display: flex; }
            #SectionContainer.with-toolbar { display: block; }
            .left-section-container { flex-shrink: 0; min-width: 327px; }
            .left-section-container .left-inner-el, [id*="ExtendedFilterContainer"] {
                position: fixed; top: 80px; left: 16px; width: 380px; height: calc(100vh - 92px);
            }
            #GridUtilsContainerContainer, #OtherGridUtilsContainerContainer {
                position: fixed; top: 80px; left: 0; z-index: 10; width: 100vw; min-width: 760px; height: 100vh;
                display: flex; flex-wrap: wrap; justify-content: space-between; min-height: 90px;
                background: white;
            }
            .display-none { display: none; }
            .schema-wrap { height: 100vh; overflow: hidden; }
            #DataGrid .row { height: 30px; border-bottom: 1px solid #ddd; }
        </style><div class="section-header">
            <header id="mainHeaderContainer"><span>Картография</span><span></span></header>
            <div id="ActionsButtonContainer"><div id="SeparateModeActionButtonsContainer">
                <div id="SeparateModeActionButtonsLeftContainer"><button>Добавить</button><button>Действия</button></div>
                <div id="SeparateModeActionButtonsRightContainer"></div>
            </div></div>
        </div>
        <main><div id="SectionContainer"></div></main>
        <aside hidden><div id="OtherGridUtilsContainerContainer"></div></aside>`);
        await page.addStyleTag({ content: css });
        await page.evaluate(() => {
            window.BPMSoft = {
                ViewItemType: { CONTAINER: 7, BUTTON: 5 },
                controls: { ButtonEnums: { style: { TRANSPARENT: 'transparent' } } },
                DataValueType: { TEXT: 1 },
                ViewModelColumnType: { VIRTUAL_COLUMN: 2 }
            };
            class UsrCartographyMap {
                /** Имитирует обновление карты при проверке размеров её контейнера. */
                usrRefresh() {}
                /** Имитирует освобождение карты при закрытии раздела. */
                usrDestroy() {}
            }
            const modules = { UsrCartographyMap, ConfigurationEnums: { CardStateV2: { EDIT: 'edit' } } };
            /**
             * Подключает фабрики раскладки, раздела и страницы с имитацией карты.
             * @param {string} name Имя схемы.
             * @param {string[]} dependencies Список AMD-зависимостей.
             * @param {Function} factory Фабрика модели раздела.
             */
            window.define = (name, dependencies, factory) => {
                modules[name] = factory(...dependencies.map(id => modules[id]));
                if (name === 'CartographyService') window.sectionDefinition = modules[name];
                if (name === 'UsrCartographyAccountTabsPage') window.tabsDefinition = modules[name];
            };
        });
        for (const name of ['UsrCartographyPaneSplitter', 'UsrCartographyLayout', 'UsrCartographyAccountTabsPage',
            'CartographyService']) {
            await page.addScriptTag({ path: path.join(directory, name + '.js') });
        }
        await page.evaluate(() => {
            const nodes = {
                SeparateModeActionButtonsRightContainer: {
                    name: 'SeparateModeActionButtonsRightContainer', values: {},
                    items: [{ name: 'SeparateModeViewOptionsButton',
                        values: { id: 'ViewOptionButtonButton', itemType: BPMSoft.ViewItemType.BUTTON, caption: 'Вид' }, items: [] }]
                },
                SectionContainer: { name: 'SectionContainer', values: {}, items: [] },
                LeftSectionContainer: {
                    name: 'LeftSectionContainer', values: { wrapClass: ['left-section-container', 'display-none'] }, items: []
                },
                FoldersContainer: {
                    name: 'FoldersContainer', values: { wrapClass: ['folders-container-wrapClass', 'left-inner-el'] }, items: []
                },
                ExtendedFiltersContainer: {
                    name: 'ExtendedFiltersContainer', items: [],
                    values: {
                        id: 'ExtendedFiltersContainer', wrapClass: ['extended-filters-container-wrapClass', 'left-inner-el'],
                        controlConfig: { visible: { bindTo: 'IsExtendedFiltersVisible' } }
                    }
                },
                QuickFilterViewContainer: { name: 'QuickFilterViewContainer', values: {}, items: [] },
                GridUtilsContainer: { name: 'GridUtilsContainer', values: {}, items: [] },
                LeftGridUtilsContainer: { name: 'LeftGridUtilsContainer', values: {}, items: [] },
                RightGridUtilsContainer: {
                    name: 'RightGridUtilsContainer', values: {},
                    items: [{ name: 'SortButton', values: { itemType: BPMSoft.ViewItemType.BUTTON, caption: 'Сортировка' }, items: [] }]
                },
                DataViewsContainer: { name: 'DataViewsContainer', values: {}, items: [] },
                GridDataViewContainer: { name: 'GridDataViewContainer', values: {}, items: [] },
                DataGrid: { name: 'DataGrid', values: {}, items: [] }
            };
            nodes.SectionContainer.items.push(nodes.LeftSectionContainer, nodes.QuickFilterViewContainer, nodes.DataViewsContainer);
            nodes.LeftSectionContainer.items.push(nodes.FoldersContainer, nodes.ExtendedFiltersContainer);
            nodes.QuickFilterViewContainer.items.push(nodes.GridUtilsContainer);
            nodes.GridUtilsContainer.items.push(nodes.LeftGridUtilsContainer, nodes.RightGridUtilsContainer);
            nodes.DataViewsContainer.items.push(nodes.GridDataViewContainer);
            nodes.GridDataViewContainer.items.push(nodes.DataGrid);
            for (const operation of window.sectionDefinition.diff) {
                if (operation.operation === 'insert') {
                    if (nodes[operation.name] || !nodes[operation.parentName]) throw new Error('Invalid insert');
                    const node = { name: operation.name, values: operation.values, items: [] };
                    nodes[operation.name] = node;
                    nodes[operation.parentName].items.splice(operation.index ?? nodes[operation.parentName].items.length, 0, node);
                } else if (operation.operation === 'move') {
                    const node = nodes[operation.name];
                    if (!node || !nodes[operation.parentName]) throw new Error('Invalid move');
                    const parent = Object.values(nodes).find(candidate => candidate.items.includes(node));
                    parent.items.splice(parent.items.indexOf(node), 1);
                    nodes[operation.parentName].items.splice(operation.index ?? nodes[operation.parentName].items.length, 0, node);
                } else if (operation.operation === 'merge') {
                    Object.assign(nodes[operation.name].values, operation.values);
                }
            }
            window.modelValues = { IsCardVisible: false };
            const captions = {};
            for (const [name, attribute] of Object.entries(sectionDefinition.attributes)) {
                modelValues[name] = attribute.value;
            }
            /**
             * Строит DOM-дерево по diff и имитирует суффикс Container у панели инструментов и её групп.
             * @param {object} node Описание узла с именем name, настройками values и потомками items.
             * @returns {HTMLElement} Корневой элемент отрисованного поддерева.
             */
            const render = node => {
                const button = node.values.itemType === BPMSoft.ViewItemType.BUTTON;
                const element = document.createElement(button ? 'button' : 'div');
                element.id = node.values.id || node.name;
                element.className = (node.values.wrapClass || node.values.classes?.wrapperClass || []).join(' ');
                if (node.name.endsWith('GridUtilsContainer')) {
                    element.id += 'Container';
                } else {
                    element.dataset.itemMarker = node.name;
                }
                if (button) {
                    const caption = node.values.caption;
                    if (caption.bindTo) {
                        captions[caption.bindTo] = element;
                        element.textContent = modelValues[caption.bindTo];
                    } else {
                        element.textContent = caption;
                    }
                    if (node.values.click) {
                        /** Вызывает привязанный в diff обработчик в контексте раздела. */
                        element.onclick = () => window.model[node.values.click.bindTo]();
                    }
                }
                if (node.name === 'GridUtilsContainer') {
                    element.innerHTML = '<div style="width:100%">Быстрые фильтры</div>';
                }
                if (node.name === 'LeftSectionContainer') {
                    element.style.width = '380px';
                }
                if (node.name === 'ExtendedFiltersContainer') {
                    element.dataset.visibleBinding = node.values.controlConfig.visible.bindTo;
                    element.hidden = true;
                }
                if (node.name === 'FoldersContainer') {
                    element.textContent = 'Группы';
                    element.hidden = true;
                }
                if (node.name === 'DataGrid') {
                    element.innerHTML = Array.from({ length: 100 }, (_, index) => '<div class="row">Запись ' + index + '</div>').join('');
                }
                node.items.forEach(child => element.appendChild(render(child)));
                return element;
            };
            for (const name of ['SectionContainer', 'SeparateModeActionButtonsRightContainer']) {
                document.getElementById(name).replaceWith(render(nodes[name]));
            }
            window.modelEvents = {};
            window.tabsLoads = 0;
            // Имитируем два независимых сообщения BasePageV2 в общий заголовок.
            const header = document.getElementById('mainHeaderContainer');
            const accountPage = {
                /** Имитирует обработку InitDataViews при открытии полной карточки. */
                initHeader() {
                    header.firstElementChild.textContent = 'Контрагенты';
                },
                /**
                 * Имитирует UpdatePageHeaderCaption после загрузки или изменения записи.
                 * @param {string} [changedColumnName] Имя изменённой колонки.
                 */
                updatePageHeaderCaption(changedColumnName) {
                    if (!changedColumnName || changedColumnName === 'Name') {
                        header.lastElementChild.textContent = this.name;
                    }
                },
                /** Имитирует очистку заголовка записи при уничтожении полной карточки. */
                clearPageHeaderCaption() {
                    header.lastElementChild.textContent = '';
                }
            };
            window.fullPage = Object.assign(Object.create(accountPage), { name: 'Обычная запись' });
            window.model = Object.assign({
                sandbox: {
                    id: 'TestSection',
                    /**
                     * Имитирует инициализацию заголовков и применяет diff к дереву AccountPageV2.
                     * @param {string} name Имя модуля карточки.
                     * @param {object} config Контейнер renderTo и конфигурация записи instanceConfig.
                     */
                    loadModule(name, config) {
                        const host = document.getElementById(config.renderTo);
                        const page = config.instanceConfig;
                        if (name !== 'CardModuleV2' || page.schemaName !== 'UsrCartographyAccountTabsPage' ||
                            page.entitySchemaName !== tabsDefinition.entitySchemaName || host.childElementCount) {
                            throw new Error('Некорректная загрузка вкладок');
                        }
                        const shell = document.createElement('div');
                        shell.className = 'schema-wrap';
                        shell.innerHTML = `<div id="CardContentWrapper">
                            <div id="LeftModulesContainer">Профиль</div>
                            <div id="CardContentContainer">
                                <div id="HeaderContainer">Шапка</div>
                                <div id="TabsContainer"><div id="Tabs">
                                    <div style="height:1800px" id="TestDetail">Деталь</div>
                                </div></div>
                            </div></div>`;
                        const tabBranch = shell.querySelector('#TabsContainer');
                        for (const change of tabsDefinition.diff) {
                            if (change.operation === 'insert' && !change.parentName) {
                                shell.appendChild(render({ ...change, items: [] }));
                            } else if (change.operation === 'move' && change.propertyName === 'items') {
                                shell.querySelector('#' + change.parentName).appendChild(shell.querySelector('#' + change.name));
                            } else if (change.operation === 'remove') {
                                shell.querySelector('#' + change.name).remove();
                            } else {
                                throw new Error('Неизвестная операция в diff страницы');
                            }
                        }
                        if (shell.childElementCount !== 1 || shell.querySelector('#TabsContainer') !== tabBranch) {
                            throw new Error('Ветка вкладок потеряна или у страницы несколько корневых элементов');
                        }
                        host.appendChild(shell);
                        this.tabsPage = Object.assign(Object.create(accountPage), tabsDefinition.methods,
                            { name: 'Вложенная запись' });
                        this.tabsPage.initHeader();
                        this.tabsPage.updatePageHeaderCaption();
                        window.tabsLoads++;
                    },
                    /**
                     * Вызывает очистку заголовка и убирает представление из нижней панели.
                     * @param {string} id Идентификатор модуля.
                     * @param {string} renderTo DOM-идентификатор контейнера.
                     */
                    unloadModule(id, renderTo) {
                        this.tabsPage.clearPageHeaderCaption();
                        this.tabsPage = null;
                        document.getElementById(renderTo).replaceChildren();
                    }
                },
                callParent() {},
                get(name) { return window.modelValues[name]; },
                /**
                 * Обновляет привязанную к атрибуту подпись в имитации представления.
                 * @param {string} name Имя атрибута.
                 * @param {string} value Новая подпись кнопки.
                 */
                set(name, value) {
                    window.modelValues[name] = value;
                    if (captions[name]) captions[name].textContent = value;
                },
                on(name, callback) { window.modelEvents[name] = callback; },
                un(name, callback) { if (window.modelEvents[name] === callback) delete window.modelEvents[name]; }
            }, window.sectionDefinition.methods);
            /**
             * Подставляет тестовый идентификатор контрагента для проверки встраивания.
             * @returns {object} Параметры карточки с GUID тестовой записи.
             */
            window.model.usrGetTabsPageConfig = function() {
                return { ...sectionDefinition.methods.usrGetTabsPageConfig(),
                    primaryColumnValue: 'a5b92de6-7b3e-42cb-bad7-059a0b50487c' };
            };
            window.model.onRender();
            window.gridScrollTarget = nodes.DataGrid.values.controlConfig.scrollElId;
        });
        const root = page.locator('#UsrCartographyWorkspace');
        const registry = page.locator('#UsrCartographyRegistry');
        const vertical = page.locator('#UsrCartographySplitter');
        const right = page.locator('#UsrCartographyRight');
        const horizontal = page.locator('#UsrCartographyHorizontalSplitter');
        const map = page.locator('#UsrCartographyTopContent > #UsrCartographyMapHost');
        const bottom = page.locator('#UsrCartographyBottomContent');
        const actions = page.locator('#ActionsButtonContainer');
        const toggleMap = actions.locator('#UsrCartographyToggleMapButton');
        const viewOptions = actions.locator('#ViewOptionButtonButton');
        assert.deepEqual(await actions.getByRole('button').allTextContents(),
            ['Добавить', 'Действия', 'Расширить карту', 'Вид']);
        const detail = bottom.locator('.usr-cartography-tabs-root > #TabsContainer > #Tabs > #TestDetail');
        const captions = page.locator('#mainHeaderContainer > span');
        assert.deepEqual(await captions.allTextContents(), ['Картография', '']);
        await page.evaluate(() => {
            const embedded = window.model.sandbox.tabsPage;
            embedded.name = 'Изменённая запись';
            embedded.updatePageHeaderCaption('Name');
            embedded.initHeader();
        });
        assert.deepEqual(await captions.allTextContents(), ['Картография', '']);
        assert.ok(await detail.isVisible());
        assert.equal(await bottom.locator('#CardContentWrapper, #HeaderContainer, #LeftModulesContainer').count(), 0);
        assert.equal(await bottom.locator('.schema-wrap').evaluate(node => node.clientHeight), 1800);
        assert.deepEqual(await root.evaluate(node => Array.from(node.children, child => child.id)),
            ['UsrCartographyRegistry', 'UsrCartographySplitter', 'UsrCartographyRight']);
        assert.deepEqual(await right.evaluate(node => Array.from(node.children, child => child.id)),
            ['UsrCartographyTopContent', 'UsrCartographyHorizontalSplitter', 'UsrCartographyBottomContent']);
        const sidebar = page.locator('#LeftSectionContainer');
        const extended = page.locator('#ExtendedFiltersContainer');
        const folders = page.locator('#FoldersContainer');
        const quick = page.locator('#QuickFilterViewContainer');
        const tools = page.locator('#GridUtilsContainerContainer');
        const leftTools = tools.locator('#LeftGridUtilsContainerContainer');
        const rightTools = tools.locator('#RightGridUtilsContainerContainer');
        const views = page.locator('#DataViewsContainer');
        const firstRow = page.locator('#DataGrid .row').first();
        assert.equal(await page.locator('#OtherGridUtilsContainerContainer').evaluate(node => getComputedStyle(node).position),
            'fixed');
        assert.deepEqual(await registry.evaluate(node => Array.from(node.children, child => child.id)),
            ['QuickFilterViewContainer', 'LeftSectionContainer', 'DataViewsContainer']);
        assert.equal(await extended.getAttribute('data-visible-binding'), 'IsExtendedFiltersVisible');
        assert.equal(await sidebar.locator('#ExtendedFiltersContainer').count(), 1);

        /**
         * Имитирует видимость унаследованных контейнеров и загрузку редактора условий.
         * @param {'quick'|'extended'|'folders'} mode Режим фильтров или показ групп.
         * @returns {Promise<void>} Завершение переключения режима в браузере.
         */
        async function usrShowFilters(mode) {
            await page.evaluate(mode => {
                const panel = document.getElementById('LeftSectionContainer');
                const editor = document.getElementById('ExtendedFiltersContainer');
                panel.classList.toggle('display-none', mode === 'quick');
                editor.hidden = mode !== 'extended';
                document.getElementById('FoldersContainer').hidden = mode !== 'folders';
                editor.innerHTML = editor.hidden ? '' : '<div id="ExtendedFilterContainer">' +
                    '<div class="conditions" style="height:100px">Условия</div><button>Применить</button></div>';
            }, mode);
        }

        /**
         * Проверяет доступность верхнего края и центра видимой части элемента для указателя.
         * @param {import('playwright').Locator} target Фильтр, инструмент, разделитель или панель.
         * @returns {Promise<void>} Завершение проверки на перекрытие соседними блоками.
         */
        async function usrCheckHitTarget(target) {
            const blocked = await target.evaluate(node => {
                const rect = node.getBoundingClientRect();
                if (!rect.width || !rect.height) return node.id + ' не имеет размеров';
                const visibleHeight = Math.min(rect.bottom, node.parentElement.getBoundingClientRect().bottom,
                    window.innerHeight) - rect.top;
                for (const offset of [2, visibleHeight / 2]) {
                    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + offset);
                    if (!node.contains(hit)) return node.id + ' перекрыт ' + (hit?.closest('[id]')?.id || hit?.tagName);
                }
                return null;
            });
            assert.equal(blocked, null);
        }

        /**
         * Проверяет две колонки под быстрыми фильтрами до прокрутки реестра.
         * @param {import('playwright').Locator} content Видимое содержимое панели фильтров или групп.
         * @returns {Promise<void>} Завершение проверки расположения и доступной ширины записей.
         */
        async function usrCheckSidebar(content) {
            const bar = await quick.boundingBox();
            const panel = await sidebar.boundingBox();
            const filter = await content.boundingBox();
            const data = await views.boundingBox();
            const row = await firstRow.boundingBox();
            await usrCheckHitTarget(content);
            await usrCheckHitTarget(tools);
            assert.deepEqual(await tools.boundingBox(), bar);
            assert.equal(panel.x, bar.x);
            assert.equal(panel.y, bar.y + bar.height);
            assert.equal(data.y, panel.y);
            assert.equal(row.y, data.y);
            assert.ok(Math.abs(panel.width - Math.min(380, bar.width * 0.45)) <= 1);
            assert.ok(Math.abs(panel.x + panel.width - data.x) <= 1);
            assert.ok(Math.abs(data.x + data.width - (bar.x + bar.width)) <= 1);
            assert.ok(filter.x >= panel.x && filter.x + filter.width <= data.x);
            assert.ok(row.x >= data.x && row.width > 0);
        }
        /**
         * Проверяет положение кнопки карты слева от крайней правой кнопки «Вид» в обеих раскладках панели.
         * @returns {Promise<void>} Завершение проверки расположения кнопок в браузере.
         */
        async function usrCheckActionButtons() {
            for (const inline of [true, false]) {
                await actions.evaluate((node, useFloat) => node.classList.toggle('inline', useFloat), inline);
                const bar = await actions.boundingBox();
                const button = await toggleMap.boundingBox();
                const view = await viewOptions.boundingBox();
                assert.equal(view.x + view.width, bar.x + bar.width);
                assert.equal(button.y, view.y);
                assert.equal(view.x - (button.x + button.width), 8);
            }
        }

        assert.equal(await map.count(), 1);
        assert.equal(await page.getByRole('separator').count(), 2);
        assert.equal(await vertical.getAttribute('aria-orientation'), 'vertical');
        assert.equal(await horizontal.getAttribute('aria-orientation'), 'horizontal');
        for (const splitter of [vertical, horizontal]) {
            assert.equal(await splitter.evaluate(node => node.tabIndex), 0);
            assert.equal(await splitter.getAttribute('aria-valuenow'), '50');
        }
        assert.equal(await page.evaluate(() => window.gridScrollTarget), 'UsrCartographyRegistry');
        const results = [];
        for (const [width, height] of [[1366, 768], [1920, 1080], [1000, 520], [640, 520]]) {
            await page.setViewportSize({ width, height });
            await page.waitForFunction(expectedHeight => {
                const bounds = document.getElementById('UsrCartographyWorkspace').getBoundingClientRect();
                return window.innerHeight === expectedHeight && bounds.bottom === expectedHeight - 12;
            }, height);
            const dimensions = await page.evaluate(() => {
                /**
                 * Считывает геометрию области и её прокручиваемого содержимого.
                 * @param {string} id Идентификатор DOM-узла.
                 * @returns {object} Границы, клиентские размеры и высота содержимого в пикселях.
                 */
                const rect = id => {
                    const element = document.getElementById(id);
                    return {
                        ...element.getBoundingClientRect().toJSON(),
                        client: element.clientHeight, scroll: element.scrollHeight
                    };
                };
                return {
                    root: rect('UsrCartographyWorkspace'),
                    left: rect('UsrCartographyRegistry'),
                    columns: rect('UsrCartographySplitter'),
                    right: rect('UsrCartographyRight'),
                    top: rect('UsrCartographyTopContent'),
                    map: rect('UsrCartographyMapHost'),
                    rows: rect('UsrCartographyHorizontalSplitter'),
                    bottom: rect('UsrCartographyBottomContent'),
                    pageHeight: document.documentElement.scrollHeight,
                    pageWidth: document.documentElement.scrollWidth
                };
            });
            const { root: area, left, columns, right: stack, top, rows, bottom: lower, map: host } = dimensions;
            assert.equal(columns.width, 8);
            assert.equal(rows.height, 8);
            assert.ok(Math.abs(left.width - stack.width) <= 1 && Math.abs(top.height - lower.height) <= 1);
            assert.ok(Math.abs(left.right - columns.x) <= 1 && Math.abs(columns.right - stack.x) <= 1);
            assert.ok(Math.abs(top.bottom - rows.y) <= 1 && Math.abs(rows.bottom - lower.y) <= 1);
            assert.ok(Math.abs(left.x - area.x) <= 1 && Math.abs(stack.right - area.right) <= 1);
            assert.ok(Math.abs(top.y - area.y) <= 1 && Math.abs(lower.bottom - area.bottom) <= 1);
            for (const panel of [left, columns, stack]) {
                assert.ok(Math.abs(panel.y - area.y) <= 1 && Math.abs(panel.height - area.height) <= 1);
            }
            for (const panel of [top, rows, lower]) {
                assert.ok(Math.abs(panel.x - stack.x) <= 1 && Math.abs(panel.width - stack.width) <= 1);
            }
            for (const edge of ['top', 'bottom', 'left', 'right']) {
                assert.ok(Math.abs(host[edge] - top[edge]) <= 1, edge);
            }
            assert.ok(dimensions.pageHeight <= height && dimensions.pageWidth <= width);
            await usrCheckActionButtons();
            await usrCheckHitTarget(leftTools.getByRole('button', { name: 'Режим отображения', exact: true }));
            await usrCheckHitTarget(rightTools.getByRole('button', { name: 'Сортировка', exact: true }));
            const modeGroup = await leftTools.boundingBox();
            const sortGroup = await rightTools.boundingBox();
            assert.equal(modeGroup.y, sortGroup.y);
            assert.ok(modeGroup.x + modeGroup.width <= sortGroup.x);
            assert.ok(left.scroll > left.client && lower.scroll > lower.client);
            const initial = await firstRow.boundingBox();
            assert.equal(initial.width, (await quick.boundingBox()).width);
            const neighbors = [vertical, horizontal, map, bottom];
            const bounds = await Promise.all(neighbors.map(node => node.boundingBox()));
            for (const mode of ['extended', 'folders', 'extended', 'quick']) {
                await usrShowFilters(mode);
                assert.deepEqual(await root.boundingBox(), { x: area.x, y: area.y, width: area.width, height: area.height });
                assert.deepEqual(await right.boundingBox(), { x: stack.x, y: stack.y, width: stack.width, height: stack.height });
                assert.equal(await extended.isVisible(), mode === 'extended');
                assert.equal(await folders.isVisible(), mode === 'folders');
                for (const [index, node] of neighbors.entries()) {
                    await usrCheckHitTarget(node);
                    assert.deepEqual(await node.boundingBox(), bounds[index]);
                }
                const row = await firstRow.boundingBox();
                if (mode === 'quick') {
                    assert.equal(await sidebar.isVisible(), false);
                    assert.deepEqual(row, initial);
                    continue;
                }
                await usrCheckSidebar(mode === 'extended' ? extended : folders);
                if (mode === 'extended') {
                    assert.deepEqual(await extended.locator('#ExtendedFilterContainer').boundingBox(), await extended.boundingBox());
                }
                assert.ok(row.y + row.height <= left.bottom);
            }
            results.push({ width, height, workspaceHeight: area.height, equalColumns: true, equalRows: true, pageOverflow: false });
        }
        // Генератор может добавить префикс и суффикс Container без data-item-marker.
        await usrShowFilters('extended');
        await registry.evaluate(node => {
            for (const child of node.querySelectorAll('[data-item-marker], #ExtendedFilterContainer')) {
                child.removeAttribute('data-item-marker');
                child.id = 'Section' + child.id + 'Container';
            }
        });
        const generated = registry.locator('#SectionExtendedFilterContainerContainer');
        await usrCheckHitTarget(generated);
        const diagnostic = fs.readFileSync(path.join(directory, 'diagnose-layout.js'), 'utf8');
        const reportRows = await page.evaluate(diagnostic);
        assert.ok(reportRows.find(row => row.id === 'GridUtilsContainerContainer').parentChain
            .startsWith('SectionQuickFilterViewContainerContainer'));
        assert.equal(reportRows.find(row => row.id === 'SectionExtendedFilterContainerContainer').coveredBy, '');
        const filter = await generated.boundingBox();
        const toolbar = await tools.boundingBox();
        const records = await registry.locator('#SectionDataViewsContainerContainer').boundingBox();
        assert.equal(filter.y, toolbar.y + toolbar.height);
        assert.equal(filter.x + filter.width, records.x);
        assert.equal(filter.y, records.y);
        await usrCheckHitTarget(vertical);
        // Панель инструментов внутри представления должна остаться над записями.
        await tools.evaluate(node => document.getElementById('SectionGridDataViewContainerContainer').prepend(node));
        await usrCheckHitTarget(generated);
        await usrCheckHitTarget(tools);
        assert.equal((await tools.boundingBox()).x, records.x);
        assert.equal((await tools.boundingBox()).width, records.width);
        // Если панель расположена в реестре отдельно, её высота учитывается один раз.
        await tools.evaluate(node => document.getElementById('UsrCartographyRegistry').appendChild(node));
        assert.deepEqual(await generated.boundingBox(), filter);
        assert.deepEqual(await tools.boundingBox(), toolbar);
        // Общая панель раздела может оказаться соседом рабочей области после применения diff.
        await tools.evaluate(node => {
            const section = document.getElementById('SectionContainer');
            section.classList.add('with-toolbar');
            section.appendChild(node);
        });
        await usrWaitForShare(vertical, 0.5);
        await usrCheckHitTarget(generated);
        await usrCheckHitTarget(vertical);
        await usrCheckHitTarget(map);
        const external = await tools.boundingBox();
        assert.equal(external.y + external.height, (await root.boundingBox()).y);
        const before = await right.boundingBox();
        await generated.evaluate(node => { node.closest('.left-section-container').hidden = true; });
        assert.deepEqual(await right.boundingBox(), before);
        await registry.evaluate(node => {
            document.getElementById('SectionContainer').classList.remove('with-toolbar');
            node.querySelector('.left-section-container').hidden = false;
            document.getElementById('SectionQuickFilterViewContainerContainer').appendChild(
                document.getElementById('GridUtilsContainerContainer'));
            for (const child of node.querySelectorAll('[id^="Section"]')) {
                child.id = child.id.slice('Section'.length, -'Container'.length);
                if (child.id !== 'ExtendedFilterContainer') child.dataset.itemMarker = child.id;
            }
        });
        await usrWaitForShare(vertical, 0.5);
        await usrShowFilters('quick');
        // При большом числе условий кнопка доступна прокруткой панели, а первая запись остаётся видна.
        await usrShowFilters('extended');
        await extended.locator('.conditions').evaluate(node => { node.style.height = '1200px'; });
        await usrCheckSidebar(extended);
        const panel = await sidebar.boundingBox();
        const left = await registry.boundingBox();
        assert.ok(panel.y + panel.height <= left.y + left.height);
        await extended.getByRole('button', { name: 'Применить' }).click();
        assert.ok(await sidebar.evaluate(node => node.scrollTop > 0));
        assert.equal(await registry.evaluate(node => node.scrollTop), 0);
        await firstRow.hover();
        await page.mouse.wheel(0, 600);
        await page.waitForFunction(() => document.getElementById('UsrCartographyRegistry').scrollTop >= 500);
        assert.equal((await sidebar.boundingBox()).y, left.y);
        assert.ok((await firstRow.boundingBox()).y < left.y);
        await usrShowFilters('quick');
        const leftScroll = await registry.evaluate(node => node.scrollTop);
        assert.equal(await bottom.evaluate(node => node.scrollTop), 0);
        await bottom.hover();
        await page.mouse.wheel(0, 600);
        await page.waitForFunction(() => document.getElementById('UsrCartographyBottomContent').scrollTop > 0);
        assert.equal(await registry.evaluate(node => node.scrollTop), leftScroll);
        assert.equal(await map.evaluate(node => node.scrollTop), 0);
        assert.equal(await page.evaluate(() => window.scrollY), 0);

        /**
         * Ждёт пересчёта обеих панелей. На краю скрытая область должна занимать ровно ноль пикселей.
         * @param {import('playwright').Locator} splitter Вертикальный или горизонтальный разделитель.
         * @param {number} share Ожидаемая доля первой панели от 0 до 1.
         * @param {number} [shift] Дополнительное смещение при управлении стрелками в пикселях.
         * @returns {Promise<void>} Достижение ожидаемых размеров.
         */
        async function usrWaitForShare(splitter, share, shift = 0) {
            const id = await splitter.getAttribute('id');
            await page.waitForFunction(({ id, share, shift }) => {
                const bar = document.getElementById(id);
                const size = bar.getAttribute('aria-orientation') === 'vertical' ? 'offsetWidth' : 'offsetHeight';
                const space = bar.parentElement[size] - bar[size];
                const first = bar.previousElementSibling[size];
                const second = bar.nextElementSibling[size];
                const target = space * share + shift;
                const root = document.getElementById('UsrCartographyWorkspace');
                return root.getBoundingClientRect().bottom === window.innerHeight - 12 && bar[size] > 0 &&
                    Math.abs(first - target) <= 1 && Math.abs(second - (space - target)) <= 1 &&
                    (share !== 0 || first === 0) && (share !== 1 || second === 0);
            }, { id, share, shift });
        }

        /**
         * Перетаскивает разделитель мышью с последующей проверкой размеров.
         * @param {import('playwright').Locator} splitter Вертикальный или горизонтальный разделитель.
         * @param {number} share Доля первой панели по соответствующей оси от 0 до 1.
         * @returns {Promise<void>} Завершение перетаскивания и пересчёта.
         */
        async function usrDragSplitter(splitter, share) {
            const columns = splitter === vertical;
            const area = await (columns ? root : right).boundingBox();
            const handle = await splitter.boundingBox();
            const x = handle.x + handle.width / 2;
            const y = handle.y + handle.height / 2;
            await page.mouse.move(x, y);
            await page.mouse.down();
            await page.mouse.move(
                columns ? area.x + (area.width - handle.width) * share + handle.width / 2 : x,
                columns ? y : area.y + (area.height - handle.height) * share + handle.height / 2,
                { steps: 4 }
            );
            await page.mouse.up();
            await usrWaitForShare(splitter, share);
        }

        await registry.evaluate(node => { node.scrollTop = 0; });
        await usrShowFilters('extended');
        await usrDragSplitter(vertical, 0.6);
        await usrCheckSidebar(extended);
        await usrDragSplitter(horizontal, 0.4);
        // Обе полосы переходят к краям, реестр и вкладки остаются в DOM.
        const originalMap = await map.boundingBox();
        await toggleMap.click();
        await usrWaitForShare(vertical, 0);
        await usrWaitForShare(horizontal, 1);
        assert.equal(await toggleMap.innerText(), 'Вернуть панели');
        await usrCheckActionButtons();
        assert.ok(await registry.isHidden() && await bottom.isHidden());
        assert.equal(await detail.count(), 1);
        const expandedMap = await map.boundingBox();
        const workspace = await root.boundingBox();
        assert.equal(expandedMap.width, workspace.width - (await vertical.boundingBox()).width);
        assert.equal(expandedMap.height, workspace.height - (await horizontal.boundingBox()).height);
        await toggleMap.click();
        await usrWaitForShare(vertical, 0.6);
        await usrWaitForShare(horizontal, 0.4);
        assert.deepEqual(await map.boundingBox(), originalMap);
        assert.ok(await extended.isVisible() && await detail.isVisible());
        assert.equal(await toggleMap.innerText(), 'Расширить карту');
        // При ручном переходе в тот же режим кнопка также возвращает прежние доли.
        await vertical.press('Home');
        await horizontal.press('End');
        await usrWaitForShare(vertical, 0);
        await usrWaitForShare(horizontal, 1);
        assert.equal(await toggleMap.innerText(), 'Вернуть панели');
        await toggleMap.press('Enter');
        await usrWaitForShare(vertical, 0.6);
        await usrWaitForShare(horizontal, 0.4);
        await usrDragSplitter(horizontal, 1);
        await bottom.waitFor({ state: 'hidden' });
        // Расширение с уже скрытыми вкладками не должно раскрывать их при возврате.
        await toggleMap.click();
        await usrWaitForShare(vertical, 0);
        await page.setViewportSize({ width: 1000, height: 640 });
        await usrWaitForShare(horizontal, 1);
        await toggleMap.click();
        await usrWaitForShare(vertical, 0.6);
        await usrWaitForShare(horizontal, 1);
        assert.equal(await toggleMap.innerText(), 'Расширить карту');
        // Ручной выход из режима карты сбрасывает снимок с ранее скрытыми вкладками.
        await toggleMap.click();
        await usrWaitForShare(vertical, 0);
        await horizontal.click();
        await usrWaitForShare(horizontal, 0.4);
        assert.equal(await toggleMap.innerText(), 'Расширить карту');
        await horizontal.press('End');
        await usrWaitForShare(horizontal, 1);
        await toggleMap.click();
        await usrWaitForShare(vertical, 0.6);
        await usrWaitForShare(horizontal, 0.4);
        await usrDragSplitter(horizontal, 0);
        await map.waitFor({ state: 'hidden' });
        await usrWaitForShare(vertical, 0.6);
        await usrDragSplitter(horizontal, 0.4);
        await usrDragSplitter(vertical, 1);
        await horizontal.waitFor({ state: 'hidden' });
        await usrDragSplitter(vertical, 0);
        await registry.waitFor({ state: 'hidden' });
        await usrWaitForShare(horizontal, 0.4);
        assert.equal(await page.evaluate(() => window.tabsLoads), 1);
        await page.evaluate(() => {
            window.fullPage.initHeader();
            window.fullPage.updatePageHeaderCaption();
            window.modelValues.IsCardVisible = true;
            window.model.onSectionModeChanged();
        });
        await map.waitFor({ state: 'hidden' });
        await vertical.waitFor({ state: 'hidden' });
        await horizontal.waitFor({ state: 'hidden' });
        assert.equal(await detail.count(), 0);
        assert.deepEqual(await captions.allTextContents(), ['Контрагенты', 'Обычная запись']);
        assert.ok(await registry.isVisible());
        await page.evaluate(() => {
            window.fullPage.clearPageHeaderCaption();
            document.getElementById('mainHeaderContainer').firstElementChild.textContent = 'Картография';
            window.modelValues.IsCardVisible = false;
            window.model.onSectionModeChanged();
        });
        await usrWaitForShare(vertical, 0);
        await usrWaitForShare(horizontal, 0.4);
        assert.ok(await detail.isVisible());
        assert.equal(await page.evaluate(() => window.tabsLoads), 2);
        assert.deepEqual(await captions.allTextContents(), ['Картография', '']);
        await usrDragSplitter(vertical, 0.6);
        for (const [width, height] of [[1366, 768], [720, 520]]) {
            await page.setViewportSize({ width, height });
            await usrWaitForShare(vertical, 0.6);
            await usrWaitForShare(horizontal, 0.4);
            await usrCheckSidebar(extended);
        }
        await usrShowFilters('quick');
        await vertical.press('Home');
        await usrWaitForShare(vertical, 0);
        await vertical.click();
        await usrWaitForShare(vertical, 0.6);
        for (const [splitter, previous, next] of [
            [vertical, 'ArrowLeft', 'ArrowRight'], [horizontal, 'ArrowUp', 'ArrowDown']
        ]) {
            await splitter.dblclick();
            await usrWaitForShare(splitter, 0.5);
            await splitter.press(next);
            await usrWaitForShare(splitter, 0.5, 16);
            await splitter.press(previous);
            await usrWaitForShare(splitter, 0.5);
            await splitter.press('Home');
            await usrWaitForShare(splitter, 0);
            await splitter.press('End');
            await usrWaitForShare(splitter, 1);
            await splitter.press('Enter');
            await usrWaitForShare(splitter, 0.5);
            assert.equal(await splitter.getAttribute('aria-valuetext'), '50%');
        }
        await page.evaluate(() => { window.model.destroy(); });
        assert.equal(await detail.count(), 0);
        assert.equal(await page.locator('.usr-cartography-host').count(), 0);
        assert.equal(await page.evaluate(() => Object.keys(window.modelEvents).length), 0);
        assert.deepEqual(errors, []);
        const report = {
            syntax: 'passed', syntheticLayout: results, filterPanelLayout: 'passed', gridUtilsOverlap: 'passed',
            sectionIsolation: 'passed', diagnostics: 'passed',
            independentScroll: 'passed', modeSwitch: 'passed', pageTabsDiff: 'passed on a synthetic page',
            embeddedPageHeader: 'passed with simulated BasePageV2 methods',
            splitters: 'passed', mapToggle: 'passed', collapseAndRestore: 'passed', keyboard: 'passed', resize: 'passed', cleanup: 'passed',
            limitations: 'Synthetic DOM with map and sandbox test doubles. Does not cover the BPMSoft runtime, actual inherited schemas, filters or record loading.'
        };
        fs.writeFileSync('work/three-pane-check-results.json', JSON.stringify(report, null, 2));
        console.log(JSON.stringify(report, null, 2));
    } finally {
        await browser.close();
    }
}

usrCheckLayout().catch(error => { console.error(error); process.exitCode = 1; });
