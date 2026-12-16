const fs = require('node:fs');
const path = require('node:path');
const less = require('less');

/**
 * Считывает экспорт схемы, убирая физический перенос между экранированными CR и LF.
 * @param {string} dir Каталог экспортированных схем.
 * @param {string} name Имя схемы без расширения.
 * @returns {object} Экспорт с исходным кодом Js, стилями Less и ресурсами LocalizableValues.
 */
function usrReadSchema(dir, name) {
    const source = fs.readFileSync(path.join(dir, name + '.md'), 'utf8');
    return JSON.parse(source.replace(/\\r\r?\n\\n/g, '\\r\\n'));
}

/**
 * Дополняет тестовую страницу зависимостями штатных модулей для карты в готовом контейнере.
 * @param {object} resources Русские строки localizableStrings и адрес изображения YandexLogo.
 */
function usrInstallDependencies(resources) {
    if (BPMSoft.SysSettings !== undefined) throw Error('Тест карты не должен предоставлять SysSettings');

    class UsrBaseModule {
        /**
         * Принимает конфигурацию при создании экземпляра в Ext.
         * @param {object} config Параметры модуля, включая mapsProviderConfig и mapContainerId.
         */
        constructor(config) {
            this.Ext = Ext;
            Object.assign(this, config);
        }

        /** Отмечает освобождение экземпляра без вмешательства в жизненный цикл Leaflet. */
        destroy() {
            this.destroyed = true;
        }
    }

    class UsrBaseViewModel extends UsrBaseModule {
        /**
         * Делает значения атрибутов доступными через свойства с префиксом $.
         * @param {object} config Атрибуты values и методы methods из generateViewModel.
         */
        constructor(config) {
            super(config.methods);
            this.values = config.values;
            for (const name of Object.keys(this.values)) {
                Object.defineProperty(this, '$' + name, {
                    get: this.get.bind(this, name),
                    set: this.set.bind(this, name)
                });
            }
        }

        /**
         * Читает атрибут карты.
         * @param {string} name Имя атрибута.
         * @returns {*} Текущее значение.
         */
        get(name) {
            return this.values[name];
        }

        /**
         * Сохраняет атрибут карты.
         * @param {string} name Имя атрибута.
         * @param {*} value Новое значение.
         */
        set(name, value) {
            this.values[name] = value;
        }
    }

    const classes = new Map([
        ['BPMSoft.BaseModule', UsrBaseModule],
        ['BPMSoft.BaseViewModel', UsrBaseViewModel]
    ]);
    Object.assign(Ext, {
        /**
         * Регистрирует класс и псевдоним, проверяя порядок загрузки схем.
         * @param {string} name Полное имя класса.
         * @param {object} definition Методы, имя родителя extend и псевдоним alternateClassName.
         */
        define(name, definition) {
            const Parent = classes.get(definition.extend);
            if (!Parent) throw Error('Не загружен родитель ' + definition.extend);
            // Конструктор BaseMapsModule только вызывает родителя с теми же аргументами.
            class UsrMapModule extends Parent {}
            Object.assign(UsrMapModule.prototype, definition, { constructor: UsrMapModule });
            classes.set(name, UsrMapModule);
            classes.set(definition.alternateClassName, UsrMapModule);
            BPMSoft[definition.alternateClassName.split('.').pop()] = UsrMapModule;
        },

        /**
         * Создаёт модуль или его модель представления.
         * @param {string|Function} name Имя класса или конструктор из AMD.
         * @param {object} config Конфигурация экземпляра.
         * @returns {object} Новый экземпляр запрошенного класса.
         */
        create(name, config) {
            const Type = typeof name === 'function' ? name : classes.get(name);
            if (!Type) throw Error('Неизвестный класс ' + name);
            return new Type(config);
        },

        /**
         * Проверяет отсутствие значения или элементов массива.
         * @param {*} value Проверяемое значение.
         * @returns {boolean} Признак пустого значения.
         */
        isEmpty(value) {
            return value == null || value === '' || (Array.isArray(value) && !value.length);
        },

        /**
         * Оборачивает контейнер для штатного сообщения об ошибке запроса.
         * @param {string} id Идентификатор элемента карты.
         * @returns {object|null} Операции над контейнером или null, если он уже удалён.
         */
        get(id) {
            const node = document.getElementById(id);
            return node && {
                addCls: node.classList.add.bind(node.classList),
                /**
                 * Выводит штатное сообщение.
                 * @param {string} html Разметка сообщения об ошибке.
                 */
                update(html) { node.innerHTML = html; }
            };
        }
    });

    let id = 0;
    /**
     * Генерирует суффикс для имени контейнера при определении класса карты.
     * @returns {string} Уникальный в пределах тестовой страницы идентификатор.
     */
    BPMSoft.generateGUID = () => 'fixture-' + ++id;
    BPMSoft.ImageUrlBuilder = {
        /**
         * Передаёт встроенное изображение без запроса к серверу.
         * @param {string} url Адрес data URI из локальных ресурсов.
         * @returns {string} Адрес изображения.
         */
        getUrl(url) { return url; }
    };
    define('BaseMapsModuleResources', { localizableStrings: resources.localizableStrings });
    define('YandexMapsModuleResources', { localizableImages: { YandexLogo: resources.YandexLogo } });
    define('BaseSchemaModuleV2', {});
    define('ModalBox', {});
    window.maskCalls = 0;
    define('MapsHelper', {
        /** Регистрирует попытку скрыть маску чужой адресной карты. */
        hideMask() { window.maskCalls++; }
    });
    define('Leaflet', window.L);
    define('css', {
        /**
         * Подтверждает готовность предварительно подключённых стилей.
         * @param {string} name Имя ресурса стилей.
         * @param {Function} localRequire Загрузчик текущего модуля.
         * @param {Function} done Уведомление о готовности.
         */
        load(name, localRequire, done) { done(); }
    });
}

/**
 * Подключает LESS и регистрирует исходные AMD-схемы без запуска фабрик, оставляя порядок загрузки провайдеру.
 * @param {object} page Страница Playwright с Leaflet, RequireJS, BPMSoft и Ext.
 * @param {string} dir Каталог с BaseMapsModule.md и YandexMapsModule.md.
 * @returns {Promise<void>} Завершение регистрации обеих схем.
 */
async function installMapFixture(page, dir) {
    const base = usrReadSchema(dir, 'BaseMapsModule');
    const yandex = usrReadSchema(dir, 'YandexMapsModule');
    const styles = await less.render(base.Less + '\n' + yandex.Less);
    await page.addStyleTag({ content: styles.css });
    const localizableStrings = {};
    for (const { Culture, Key, Value } of base.LocalizableValues) {
        const match = /^LocalizableStrings\.(\w+)\.Value$/.exec(Key);
        if (Culture === 'ru-RU' && match) localizableStrings[match[1]] = Value;
    }
    const logo = yandex.LocalizableValues.find(item => item.ResourceType === 'SvgImage');
    await page.evaluate(usrInstallDependencies, {
        localizableStrings,
        YandexLogo: 'data:image/svg+xml;base64,' + logo.ImageData
    });
    await page.addScriptTag({ content: base.Js });
    await page.addScriptTag({ content: yandex.Js });
}

module.exports = { installMapFixture };
