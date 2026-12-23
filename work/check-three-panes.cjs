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
        await page.setContent('<!doctype html><html><head><style>body{margin:0;font:14px Arial}header{height:80px}main{margin:0 16px}#DataGrid .row{height:30px;border-bottom:1px solid #ddd}</style></head><body><header>Оболочка приложения</header><main><div id="SectionContainer"></div></main></body></html>');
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
        for (const name of ['UsrCartographyLayout', 'CartographyService']) {
            await page.addScriptTag({ path: path.join(directory, name + '.js') });
        }
        await page.evaluate(() => {
            const nodes = {
                SectionContainer: { name: 'SectionContainer', values: {}, items: [] },
                QuickFilterViewContainer: { name: 'QuickFilterViewContainer', values: {}, items: [] },
                DataViewsContainer: { name: 'DataViewsContainer', values: {}, items: [] },
                GridDataViewContainer: { name: 'GridDataViewContainer', values: {}, items: [] },
                DataGrid: { name: 'DataGrid', values: {}, items: [] }
            };
            nodes.SectionContainer.items.push(nodes.QuickFilterViewContainer, nodes.DataViewsContainer);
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
            const render = node => {
                const element = document.createElement('div');
                element.id = node.values.id || node.name;
                element.className = (node.values.wrapClass || []).join(' ');
                element.dataset.itemMarker = node.name;
                if (node.name === 'QuickFilterViewContainer') {
                    element.innerHTML = '<div style="height:90px">Фильтры и пример панели расширенного фильтра</div>';
                }
                if (node.name === 'DataGrid') {
                    element.innerHTML = Array.from({ length: 100 }, (_, index) => '<div class="row">Запись ' + index + '</div>').join('');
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
        const splitter = page.getByRole('separator');
        const map = page.locator('#UsrCartographyMapHost');
        assert.deepEqual(await root.evaluate(node => Array.from(node.children, child => child.id)),
            ['UsrCartographyRegistry', 'UsrCartographySplitter', 'UsrCartographyMapHost']);
        assert.deepEqual(await registry.evaluate(node => Array.from(node.children, child => child.id)),
            ['QuickFilterViewContainer', 'DataViewsContainer']);
        assert.equal(await splitter.getAttribute('aria-orientation'), 'vertical');
        assert.equal(await splitter.evaluate(node => node.tabIndex), 0);
        assert.equal(await page.evaluate(() => window.gridScrollTarget), 'UsrCartographyRegistry');
        const results = [];
        for (const [width, height] of [[1366, 768], [1920, 1080], [1000, 520]]) {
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
                    const r = element.getBoundingClientRect();
                    return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right,
                        client: element.clientHeight, scroll: element.scrollHeight };
                };
                return {
                    root: rect('UsrCartographyWorkspace'),
                    left: rect('UsrCartographyRegistry'),
                    splitter: rect('UsrCartographySplitter'),
                    map: rect('UsrCartographyMapHost'),
                    pageHeight: document.documentElement.scrollHeight,
                    pageWidth: document.documentElement.scrollWidth
                };
            });
            const { root: area, left, splitter: handle, map: right } = dimensions;
            assert.ok(handle.width > 0 && Math.abs(left.width - right.width) <= 1);
            assert.ok(Math.abs(left.right - handle.x) <= 1 && Math.abs(handle.right - right.x) <= 1);
            assert.ok(Math.abs(left.x - area.x) <= 1 && Math.abs(right.right - area.right) <= 1);
            for (const panel of [left, handle, right]) {
                assert.ok(Math.abs(panel.y - area.y) <= 1 && Math.abs(panel.height - area.height) <= 1);
            }
            assert.ok(dimensions.pageHeight <= height && dimensions.pageWidth <= width);
            assert.ok(left.scroll > left.client);
            results.push({ width, height, workspaceHeight: area.height, equalColumns: true, fullHeightMap: true, pageOverflow: false });
        }
        await registry.hover();
        await page.mouse.wheel(0, 600);
        await page.waitForFunction(() => document.getElementById('UsrCartographyRegistry').scrollTop > 0);
        assert.equal(await map.evaluate(node => node.scrollTop), 0);
        assert.equal(await page.evaluate(() => window.scrollY), 0);

        /**
         * Перетаскивает разделитель мышью к заданной доле полезной ширины.
         * @param {number} share Доля ширины под реестр от 0 до 1.
         * @returns {Promise<void>} Завершение перетаскивания.
         */
        async function usrDragSplitter(share) {
            const area = await root.boundingBox();
            const handle = await splitter.boundingBox();
            const y = handle.y + handle.height / 2;
            await page.mouse.move(handle.x + handle.width / 2, y);
            await page.mouse.down();
            await page.mouse.move(area.x + (area.width - handle.width) * share + handle.width / 2, y, { steps: 4 });
            await page.mouse.up();
        }

        /**
         * Ждёт пересчёта обеих панелей с учётом округления координат указателя.
         * @param {number} share Ожидаемая доля реестра в ширине двух панелей от 0 до 1.
         * @returns {Promise<void>} Достижение ожидаемых размеров.
         */
        async function usrWaitForShare(share) {
            await page.waitForFunction(share => {
                const area = document.getElementById('UsrCartographyWorkspace');
                const [left, handle, right] = area.children;
                const space = area.clientWidth - handle.offsetWidth;
                return Math.abs(left.offsetWidth - space * share) <= 2 &&
                    Math.abs(right.offsetWidth - space * (1 - share)) <= 2 &&
                    area.getBoundingClientRect().bottom === window.innerHeight - 12;
            }, share);
        }
        const space = (await root.boundingBox()).width - (await splitter.boundingBox()).width;
        await usrDragSplitter(0.05);
        await usrWaitForShare(280 / space);
        await usrDragSplitter(0.95);
        await usrWaitForShare(1 - 280 / space);
        await usrDragSplitter(0.6);
        await usrWaitForShare(0.6);
        await page.setViewportSize({ width: 1366, height: 768 });
        await usrWaitForShare(0.6);
        await page.evaluate(() => {
            window.modelValues.IsCardVisible = true;
            window.model.onSectionModeChanged();
        });
        await map.waitFor({ state: 'hidden' });
        await page.locator('#UsrCartographySplitter').waitFor({ state: 'hidden' });
        assert.ok(await registry.isVisible());
        await page.evaluate(() => {
            window.modelValues.IsCardVisible = false;
            window.model.onSectionModeChanged();
        });
        await usrWaitForShare(0.6);
        await splitter.dblclick();
        await usrWaitForShare(0.5);
        await splitter.press('ArrowRight');
        await page.waitForFunction(() => document.getElementById('UsrCartographyRegistry').offsetWidth >
            document.getElementById('UsrCartographyMapHost').offsetWidth);
        await splitter.press('ArrowLeft');
        await usrWaitForShare(0.5);
        const minimum = 280 / ((await root.boundingBox()).width - (await splitter.boundingBox()).width);
        await splitter.press('Home');
        await usrWaitForShare(minimum);
        await page.setViewportSize({ width: 720, height: 520 });
        await usrWaitForShare(0.3);
        await page.setViewportSize({ width: 1366, height: 768 });
        await usrWaitForShare(minimum);
        await page.setViewportSize({ width: 720, height: 520 });
        await usrWaitForShare(0.3);
        await splitter.press('End');
        await usrWaitForShare(0.7);
        await splitter.press('Enter');
        await usrWaitForShare(0.5);
        assert.equal(await splitter.getAttribute('aria-valuetext'), '50%');
        await page.evaluate(() => { window.model.destroy(); });
        assert.equal(await page.locator('.usr-cartography-host').count(), 0);
        assert.equal(await page.evaluate(() => Object.keys(window.modelEvents).length), 0);
        assert.deepEqual(errors, []);
        const report = {
            syntax: 'passed', syntheticLayout: results, independentScroll: 'passed', modeSwitch: 'passed',
            splitter: 'passed', keyboard: 'passed', resize: 'passed', cleanup: 'passed',
            limitations: 'Synthetic DOM with a map test double. Does not cover the BPMSoft runtime, inherited schema, actual filters or data loading.'
        };
        fs.writeFileSync('work/three-pane-check-results.json', JSON.stringify(report, null, 2));
        console.log(JSON.stringify(report, null, 2));
    } finally {
        await browser.close();
    }
}

usrCheckLayout().catch(error => { console.error(error); process.exitCode = 1; });
