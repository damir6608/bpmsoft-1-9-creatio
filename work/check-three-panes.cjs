const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/latyp/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const directory = path.resolve('outputs/CartographyService-three-panes');
for (const file of fs.readdirSync(directory).filter(file => file.endsWith('.js'))) {
    new vm.Script(fs.readFileSync(path.join(directory, file), 'utf8'), { filename: file });
}
const styles = fs.readFileSync(path.join(directory, 'UsrCartographyThreePaneStyles.less'), 'utf8');

/**
 * Проверяет раскладку раздела на имитации унаследованных контейнеров.
 * @returns {Promise<void>} Завершение проверок в Edge.
 */
async function usrCheckLayout() {
    const browser = await chromium.launch({ headless: true, channel: 'msedge' });
    try {
        const page = await browser.newPage();
        page.setDefaultTimeout(3000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        // Боковая панель занимает место в строке, а её содержимое привязано к окну.
        await page.setContent(`<!doctype html><style>
            body { margin: 0; font: 14px Arial; }
            header { height: 80px; }
            main { margin: 0 16px; }
            #SectionContainer { display: flex; }
            .left-section-container { flex-shrink: 0; min-width: 327px; }
            .left-section-container .left-inner-el, #ExtendedFilterContainer {
                position: fixed; top: 80px; left: 16px; width: 380px; height: calc(100vh - 92px);
            }
            .display-none { display: none; }
            #DataGrid .row { height: 30px; border-bottom: 1px solid #ddd; }
        </style><header>Оболочка приложения</header><main><div id="SectionContainer"></div></main>`);
        await page.addStyleTag({ content: styles });
        await page.evaluate(() => {
            window.BPMSoft = { ViewItemType: { CONTAINER: 7 } };
            class UsrCartographyMap {
                /** Имитирует обновление карты при проверке размеров её контейнера. */
                usrRefresh() {}
                /** Имитирует освобождение карты при закрытии раздела. */
                usrDestroy() {}
            }
            const modules = { UsrCartographyMap };
            /**
             * Подключает фабрики раскладки и раздела с имитацией карты.
             * @param {string} name Имя схемы.
             * @param {string[]} dependencies Список AMD-зависимостей.
             * @param {Function} factory Фабрика модели раздела.
             */
            window.define = (name, dependencies, factory) => {
                modules[name] = factory(...dependencies.map(id => modules[id]));
                if (name === 'CartographyService') window.sectionDefinition = modules[name];
            };
        });
        for (const name of ['UsrCartographyPaneSplitter', 'UsrCartographyLayout', 'CartographyService']) {
            await page.addScriptTag({ path: path.join(directory, name + '.js') });
        }
        await page.evaluate(() => {
            const nodes = {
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
                DataViewsContainer: { name: 'DataViewsContainer', values: {}, items: [] },
                GridDataViewContainer: { name: 'GridDataViewContainer', values: {}, items: [] },
                DataGrid: { name: 'DataGrid', values: {}, items: [] }
            };
            nodes.SectionContainer.items.push(nodes.LeftSectionContainer, nodes.QuickFilterViewContainer, nodes.DataViewsContainer);
            nodes.LeftSectionContainer.items.push(nodes.FoldersContainer, nodes.ExtendedFiltersContainer);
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
            /**
             * Строит DOM-дерево из результата применения операций diff.
             * @param {object} node Описание узла с именем name, настройками values и потомками items.
             * @returns {HTMLElement} Корневой элемент отрисованного поддерева.
             */
            const render = node => {
                const element = document.createElement('div');
                element.id = node.values.id || node.name;
                element.className = (node.values.wrapClass || []).join(' ');
                element.dataset.itemMarker = node.name;
                if (node.name === 'QuickFilterViewContainer') {
                    element.innerHTML = '<div style="height:90px">Быстрые фильтры</div>';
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
                if (node.name === 'UsrCartographyBottomContent') {
                    element.innerHTML = '<div style="height:1800px">Содержимое нижней панели</div>';
                }
                node.items.forEach(child => element.appendChild(render(child)));
                return element;
            };
            document.getElementById('SectionContainer').replaceWith(render(nodes.SectionContainer));
            window.modelEvents = {};
            window.modelValues = { IsCardVisible: false };
            window.model = Object.assign({
                callParent() {},
                get(name) { return window.modelValues[name]; },
                on(name, callback) { window.modelEvents[name] = callback; },
                un(name, callback) { if (window.modelEvents[name] === callback) delete window.modelEvents[name]; }
            }, window.sectionDefinition.methods);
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
        assert.deepEqual(await root.evaluate(node => Array.from(node.children, child => child.id)),
            ['UsrCartographyRegistry', 'UsrCartographySplitter', 'UsrCartographyRight']);
        assert.deepEqual(await right.evaluate(node => Array.from(node.children, child => child.id)),
            ['UsrCartographyTopContent', 'UsrCartographyHorizontalSplitter', 'UsrCartographyBottomContent']);
        const sidebar = page.locator('#LeftSectionContainer');
        const extended = page.locator('#ExtendedFiltersContainer');
        const folders = page.locator('#FoldersContainer');
        const quick = page.locator('#QuickFilterViewContainer');
        const views = page.locator('#DataViewsContainer');
        const firstRow = page.locator('#DataGrid .row').first();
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
            assert.ok(left.scroll > left.client && lower.scroll > lower.client);
            const initial = await firstRow.boundingBox();
            assert.equal(initial.width, (await quick.boundingBox()).width);
            for (const mode of ['extended', 'folders', 'extended', 'quick']) {
                await usrShowFilters(mode);
                assert.deepEqual(await root.boundingBox(), { x: area.x, y: area.y, width: area.width, height: area.height });
                assert.deepEqual(await right.boundingBox(), { x: stack.x, y: stack.y, width: stack.width, height: stack.height });
                assert.equal(await extended.isVisible(), mode === 'extended');
                assert.equal(await folders.isVisible(), mode === 'folders');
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
        await usrDragSplitter(horizontal, 1);
        await bottom.waitFor({ state: 'hidden' });
        await horizontal.click();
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
        await page.evaluate(() => {
            window.modelValues.IsCardVisible = true;
            window.model.onSectionModeChanged();
        });
        await map.waitFor({ state: 'hidden' });
        await vertical.waitFor({ state: 'hidden' });
        await horizontal.waitFor({ state: 'hidden' });
        assert.ok(await registry.isVisible());
        await page.evaluate(() => {
            window.modelValues.IsCardVisible = false;
            window.model.onSectionModeChanged();
        });
        await usrWaitForShare(vertical, 0);
        await usrWaitForShare(horizontal, 0.4);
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
        assert.equal(await page.locator('.usr-cartography-host').count(), 0);
        assert.equal(await page.evaluate(() => Object.keys(window.modelEvents).length), 0);
        assert.deepEqual(errors, []);
        const report = {
            syntax: 'passed', syntheticLayout: results, filterPanelLayout: 'passed', independentScroll: 'passed', modeSwitch: 'passed',
            splitters: 'passed', collapseAndRestore: 'passed', keyboard: 'passed', resize: 'passed', cleanup: 'passed',
            limitations: 'Synthetic DOM with a map test double. Does not cover the BPMSoft runtime, inherited schema, actual filters or data loading.'
        };
        fs.writeFileSync('work/three-pane-check-results.json', JSON.stringify(report, null, 2));
        console.log(JSON.stringify(report, null, 2));
    } finally {
        await browser.close();
    }
}

usrCheckLayout().catch(error => { console.error(error); process.exitCode = 1; });
