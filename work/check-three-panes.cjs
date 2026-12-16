const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/latyp/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const directory = path.resolve('outputs/CartographyService-three-panes');
for (const file of fs.readdirSync(directory).filter(file => file.endsWith('.js'))) {
    new vm.Script(fs.readFileSync(path.join(directory, file), 'utf8'), { filename: file });
}
const source = fs.readFileSync(path.join(directory, 'CartographyService.js'), 'utf8');
const styles = fs.readFileSync(path.join(directory, 'UsrCartographyThreePaneStyles.less'), 'utf8');

(async () => {
    const browser = await chromium.launch({ headless: true, channel: 'msedge' });
    try {
        const page = await browser.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.setContent('<!doctype html><html><head><style>body{margin:0;font:14px Arial}header{height:80px}main{margin:0 16px}#DataGrid .row{height:30px;border-bottom:1px solid #ddd}</style></head><body><header>Оболочка приложения</header><main><div id="SectionContainer"></div></main></body></html>');
        await page.addStyleTag({ content: styles });
        await page.evaluate(source => {
            window.BPMSoft = { ViewItemType: { CONTAINER: 7 } };
            class UsrCartographyMap {
                /** Имитирует обновление карты при проверке размеров её контейнера. */
                usrRefresh() {}
                /** Имитирует освобождение карты при закрытии раздела. */
                usrDestroy() {}
            }
            /**
             * Передаёт фабрике модели раздела имитацию карты.
             * @param {string} name Имя схемы.
             * @param {string[]} dependencies Список AMD-зависимостей.
             * @param {Function} factory Фабрика модели раздела.
             */
            window.define = (name, dependencies, factory) => {
                const modules = { UsrCartographyMap };
                window.sectionDefinition = factory(...dependencies.map(id => modules[id]));
            };
            (0, eval)(source);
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
            ['UsrCartographyTopContent', 'UsrCartographyBottomContent'].forEach(id => {
                document.getElementById(id).insertAdjacentHTML('beforeend', '<div style="height:1800px">Тестовое содержимое</div>');
            });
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
        }, source);
        const results = [];
        for (const [width, height] of [[1366, 768], [1920, 1080], [1000, 520]]) {
            await page.setViewportSize({ width, height });
            await page.waitForFunction(expectedHeight => {
                const bounds = document.getElementById('UsrCartographyWorkspace').getBoundingClientRect();
                return window.innerHeight === expectedHeight && bounds.bottom === expectedHeight - 12;
            }, height, { timeout: 3000 });
            const dimensions = await page.evaluate(() => {
                /**
                 * Считывает геометрию области и её прокручиваемого содержимого.
                 * @param {string} id Идентификатор DOM-узла.
                 * @returns {object} Границы, клиентские размеры и высота содержимого в пикселях.
                 */
                const rect = id => {
                    const element = document.getElementById(id);
                    const r = element.getBoundingClientRect();
                    return { x: r.x, y: r.y, width: r.width, height: r.height, bottom: r.bottom, client: element.clientHeight, clientWidth: element.clientWidth, scroll: element.scrollHeight };
                };
                return {
                    root: rect('UsrCartographyWorkspace'),
                    left: rect('UsrCartographyRegistry'),
                    top: rect('UsrCartographyTopContent'),
                    map: rect('UsrCartographyMapHost'),
                    bottom: rect('UsrCartographyBottomContent'),
                    pageHeight: document.documentElement.scrollHeight,
                    target: window.gridScrollTarget,
                    targetExists: !!document.getElementById(window.gridScrollTarget)
                };
            });
            assert.ok(Math.abs(dimensions.left.width - dimensions.top.width) <= 1);
            assert.ok(Math.abs(dimensions.top.height - dimensions.bottom.height) <= 1);
            assert.ok(Math.abs(dimensions.left.height - dimensions.root.height) <= 1);
            assert.ok(Math.abs(dimensions.map.width - dimensions.top.clientWidth) <= 1);
            assert.ok(Math.abs(dimensions.map.height - dimensions.top.client) <= 1);
            assert.ok(dimensions.root.bottom <= height);
            assert.ok(dimensions.pageHeight <= height);
            assert.ok(dimensions.left.scroll > dimensions.left.client);
            assert.ok(dimensions.top.scroll > dimensions.top.client);
            assert.ok(dimensions.bottom.scroll > dimensions.bottom.client);
            assert.equal(dimensions.target, 'UsrCartographyRegistry');
            assert.ok(dimensions.targetExists);
            results.push({ width, height, workspaceHeight: dimensions.root.height, equalColumns: true, equalRightRows: true, pageOverflow: false });
        }
        /**
         * Прокручивает выбранную панель и считывает позиции всех областей.
         * @param {string} id Идентификатор прокручиваемого DOM-узла.
         * @returns {Promise<object>} Смещения левой, верхней, нижней областей и окна в пикселях.
         */
        async function usrScrollPane(id) {
            await page.locator('#' + id).hover();
            await page.mouse.wheel(0, 600);
            await page.waitForFunction(id => document.getElementById(id).scrollTop >= 600, id, { timeout: 3000 });
            return page.evaluate(() => ({
                left: document.getElementById('UsrCartographyRegistry').scrollTop,
                top: document.getElementById('UsrCartographyTopContent').scrollTop,
                bottom: document.getElementById('UsrCartographyBottomContent').scrollTop,
                page: window.scrollY
            }));
        }
        const left = await usrScrollPane('UsrCartographyRegistry');
        assert.deepEqual(left, { left: 600, top: 0, bottom: 0, page: 0 });
        const top = await usrScrollPane('UsrCartographyTopContent');
        assert.deepEqual(top, { ...left, top: 600 });
        const bottom = await usrScrollPane('UsrCartographyBottomContent');
        assert.deepEqual(bottom, { ...top, bottom: 600 });
        await page.evaluate(() => {
            window.modelValues.IsCardVisible = true;
            window.model.onSectionModeChanged();
        });
        const right = page.locator('.usr-cartography-three-pane__right');
        await right.waitFor({ state: 'hidden', timeout: 3000 });
        await page.evaluate(() => {
            window.modelValues.IsCardVisible = false;
            window.model.onSectionModeChanged();
        });
        await right.waitFor({ state: 'visible', timeout: 3000 });
        await page.locator('#UsrCartographyMapHost').waitFor({ state: 'visible', timeout: 3000 });
        await page.evaluate(() => { window.model.destroy(); });
        assert.equal(await page.evaluate(() => document.querySelectorAll('.usr-cartography-three-pane-host').length), 0);
        assert.equal(await page.evaluate(() => Object.keys(window.modelEvents).length), 0);
        assert.deepEqual(errors, []);
        const report = { syntax: 'passed', syntheticLayout: results, mapHostSize: 'passed', independentScroll: 'passed', modeSwitch: 'passed', cleanup: 'passed', limitations: 'Synthetic DOM with a map test double. Does not cover the BPMSoft runtime, inherited schema, actual filters or data loading.' };
        fs.writeFileSync('work/three-pane-check-results.json', JSON.stringify(report, null, 2));
        console.log(JSON.stringify(report, null, 2));
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
