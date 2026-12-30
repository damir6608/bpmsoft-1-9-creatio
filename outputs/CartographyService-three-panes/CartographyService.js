/*
 * Замещающая модель представления СУЩЕСТВУЮЩЕГО раздела CartographyService.
 * Сначала прочитайте README.md, особенно проверку иерархии контейнеров.
 * Это исходный код для IDE конфигурации, не импортируемый пакет BPMSoft.
 */
define("CartographyService", ["UsrCartographyLayout", "ConfigurationEnums", "css!UsrCartographyThreePaneStyles"],
function(UsrCartographyLayout, ConfigurationEnums) {
    "use strict";

    const platform = window.BPMSoft || window.Terrasoft;
    const workspaceId = "UsrCartographyWorkspace";
    const leftId = "UsrCartographyRegistry";
    const expandMapCaption = "Расширить карту";
    const displayModeCaption = "Режим отображения";
    const firstModeCaption = "Вариант 1";
    const secondModeCaption = "Вариант 2";

    return {
        // entitySchemaName наследуется от существующего раздела.
        attributes: {
            "UsrDisplayModeCaption": {
                "dataValueType": window.BPMSoft.DataValueType.TEXT,
                "type": window.BPMSoft.ViewModelColumnType.VIRTUAL_COLUMN,
                "value": displayModeCaption
            },
            "UsrMapToggleCaption": {
                "dataValueType": window.BPMSoft.DataValueType.TEXT,
                "type": window.BPMSoft.ViewModelColumnType.VIRTUAL_COLUMN,
                "value": expandMapCaption
            }
        },
        methods: {
            /** @inheritdoc */
            onRender: function() {
                this.callParent(arguments);
                if (!this._usrLayout) {
                    this._usrLayout = new UsrCartographyLayout(this);
                }
                this._usrLayout.usrRender(document.getElementById(workspaceId));
            },

            /** @inheritdoc */
            onSectionModeChanged: function() {
                this.callParent(arguments);
                if (this._usrLayout) {
                    this._usrLayout.usrSchedule();
                }
            },

            /**
             * Показывает выбранный режим на кнопке без фильтрации записей и маркеров.
             * @param {string} caption Подпись режима из свойства tag выбранного пункта меню.
             */
            usrSelectDisplayMode: function(caption) {
                this.set("UsrDisplayModeCaption", caption);
            },

            /** Расширяет карту на всю рабочую область или возвращает прежнюю раскладку панелей. */
            usrToggleMap: function() {
                if (this._usrLayout) {
                    this._usrLayout.usrToggleMap();
                }
            },

            /**
             * Согласует подпись кнопки с положением обоих разделителей.
             * @param {boolean} expanded Признак того, что в рабочей области видна только карта.
             */
            usrUpdateMapButton: function(expanded) {
                const caption = expanded ? "Вернуть панели" : expandMapCaption;
                if (this.get("UsrMapToggleCaption") !== caption) {
                    this.set("UsrMapToggleCaption", caption);
                }
            },

            /**
             * Задаёт источники геометрии для экземпляра карты. Пустой URL включает соответствующую заглушку.
             * @returns {Object} Адреса GET-запросов routeUrl и areaUrl, идентификатор области areaId
             * и время ожидания каждого ответа timeoutMs в миллисекундах.
             */
            usrGetMapDataConfig: function() {
                return {
                    routeUrl: "",
                    areaUrl: "",
                    areaId: "khimki",
                    timeoutMs: 15000
                };
            },

            /**
             * Предоставляет карту обработчикам раздела для обновления трекеров и линии.
             * @returns {UsrCartographyMap|null} Текущий экземпляр карты либо null вне рендера раздела.
             */
            usrGetTrackerMap: function() {
                return this._usrLayout && this._usrLayout.map || null;
            },

            /**
             * Задаёт страницу и запись для панели под картой.
             * @returns {Object} Параметры CardModuleV2 со схемой страницы schemaName, объектом
             * entitySchemaName и GUID записи primaryColumnValue. Пустая строка отключает загрузку.
             */
            usrGetTabsPageConfig: function() {
                return {
                    schemaName: "UsrCartographyAccountTabsPage",
                    entitySchemaName: "Account",
                    primaryColumnValue: "", // Вставьте сюда Id существующего контрагента.
                    operation: ConfigurationEnums.CardStateV2.EDIT,
                    isSchemaConfigInitialized: true,
                    useHistoryState: false,
                    isSeparateMode: true
                };
            },

            /**
             * Загружает карточку в нижнюю панель без перехода по адресу раздела.
             * @param {string} renderTo DOM-идентификатор отрисованной нижней панели.
             */
            usrLoadPageTabs: function(renderTo) {
                if (!renderTo || this._usrTabsModule) {
                    return;
                }
                const page = this.usrGetTabsPageConfig();
                if (!page.primaryColumnValue || page.primaryColumnValue === window.BPMSoft.GUID_EMPTY) {
                    return;
                }
                const config = {
                    id: this.sandbox.id + "_UsrCartographyPageTabs",
                    renderTo: renderTo,
                    keepAlive: false,
                    instanceConfig: page
                };
                // В готовом разделе передайте эти два аргумента через свою обёртку loadModule.
                this.sandbox.loadModule("CardModuleV2", config);
                this._usrTabsModule = config;
            },

            /** Выгружает вложенную карточку вместе с её моделью и деталями. */
            usrUnloadPageTabs: function() {
                const config = this._usrTabsModule;
                if (config) {
                    this._usrTabsModule = null;
                    this.sandbox.unloadModule(config.id, config.renderTo, false);
                }
            },

            /** @inheritdoc */
            destroy: function() {
                if (this._usrLayout) {
                    this._usrLayout.usrDetach();
                    this._usrLayout = null;
                }
                this.callParent(arguments);
            }
        },

        diff: /**SCHEMA_DIFF*/[
            {
                "operation": "insert",
                "name": "UsrCartographyDisplayModeButton",
                "parentName": "LeftGridUtilsContainer",
                "propertyName": "items",
                "values": {
                    "itemType": window.BPMSoft.ViewItemType.BUTTON,
                    "style": window.BPMSoft.controls.ButtonEnums.style.TRANSPARENT,
                    "caption": { "bindTo": "UsrDisplayModeCaption" },
                    "hint": displayModeCaption,
                    "menu": {
                        "items": [
                            {
                                "className": "BPMSoft.MenuItem",
                                "caption": firstModeCaption,
                                "tag": firstModeCaption,
                                "click": { "bindTo": "usrSelectDisplayMode" }
                            },
                            {
                                "className": "BPMSoft.MenuItem",
                                "caption": secondModeCaption,
                                "tag": secondModeCaption,
                                "click": { "bindTo": "usrSelectDisplayMode" }
                            }
                        ]
                    }
                }
            },
            {
                "operation": "insert",
                "name": "UsrCartographyToggleMapButton",
                "parentName": "SeparateModeActionButtonsRightContainer",
                "propertyName": "items",
                "index": 0,
                "values": {
                    "itemType": window.BPMSoft.ViewItemType.BUTTON,
                    "caption": { "bindTo": "UsrMapToggleCaption" },
                    "click": { "bindTo": "usrToggleMap" },
                    "classes": { "wrapperClass": ["usr-cartography-map-toggle"] }
                }
            },
            {
                "operation": "insert",
                "name": "UsrCartographyWorkspace",
                // ПРОВЕРИТЬ: общий предок реестра и фильтров вашей базовой схемы.
                "parentName": "SectionContainer",
                "propertyName": "items",
                "index": 0,
                "values": {
                    "id": workspaceId,
                    "itemType": platform.ViewItemType.CONTAINER,
                    "wrapClass": ["usr-cartography-workspace"],
                    "items": []
                }
            },
            {
                "operation": "insert",
                "name": "UsrCartographyRegistry",
                "parentName": "UsrCartographyWorkspace",
                "propertyName": "items",
                "values": {
                    "id": leftId,
                    "itemType": platform.ViewItemType.CONTAINER,
                    "wrapClass": ["usr-cartography-registry"],
                    "items": []
                }
            },
            {
                "operation": "insert",
                "name": "UsrCartographySplitter",
                "parentName": "UsrCartographyWorkspace",
                "propertyName": "items",
                "values": {
                    "id": "UsrCartographySplitter",
                    "itemType": platform.ViewItemType.CONTAINER,
                    "wrapClass": ["usr-cartography-splitter", "usr-cartography-splitter--vertical"],
                    "items": []
                }
            },
            {
                "operation": "insert",
                "name": "UsrCartographyRight",
                "parentName": "UsrCartographyWorkspace",
                "propertyName": "items",
                "values": {
                    "id": "UsrCartographyRight",
                    "itemType": platform.ViewItemType.CONTAINER,
                    "wrapClass": ["usr-cartography-right"],
                    "items": []
                }
            },
            {
                "operation": "insert",
                "name": "UsrCartographyTopContent",
                "parentName": "UsrCartographyRight",
                "propertyName": "items",
                "values": {
                    "id": "UsrCartographyTopContent",
                    "itemType": platform.ViewItemType.CONTAINER,
                    "wrapClass": ["usr-cartography-top"],
                    "items": []
                }
            },
            {
                "operation": "insert",
                "name": "UsrCartographyMapHost",
                "parentName": "UsrCartographyTopContent",
                "propertyName": "items",
                "values": {
                    "id": "UsrCartographyMapHost",
                    "itemType": platform.ViewItemType.CONTAINER,
                    "wrapClass": ["usr-cartography-map"],
                    "items": []
                }
            },
            {
                "operation": "insert",
                "name": "UsrCartographyHorizontalSplitter",
                "parentName": "UsrCartographyRight",
                "propertyName": "items",
                "values": {
                    "id": "UsrCartographyHorizontalSplitter",
                    "itemType": platform.ViewItemType.CONTAINER,
                    "wrapClass": ["usr-cartography-splitter", "usr-cartography-splitter--horizontal"],
                    "items": []
                }
            },
            {
                "operation": "insert",
                "name": "UsrCartographyBottomContent",
                "parentName": "UsrCartographyRight",
                "propertyName": "items",
                "values": {
                    "id": "UsrCartographyBottomContent",
                    "itemType": platform.ViewItemType.CONTAINER,
                    "wrapClass": ["usr-cartography-bottom"],
                    "items": []
                }
            },
            // Сохраняем штатные модули и их привязки видимости.
            {
                "operation": "move",
                "name": "QuickFilterViewContainer",
                "parentName": "UsrCartographyRegistry",
                "propertyName": "items",
                "index": 0
            },
            // Переносим всю панель с ExtendedFiltersContainer и группами,
            // чтобы при открытии она не занимала место рядом с рабочей областью.
            {
                "operation": "move",
                "name": "LeftSectionContainer",
                "parentName": "UsrCartographyRegistry",
                "propertyName": "items",
                "index": 1
            },
            {
                "operation": "move",
                "name": "DataViewsContainer",
                "parentName": "UsrCartographyRegistry",
                "propertyName": "items",
                "index": 2
            },
            {
                "operation": "merge",
                "name": "DataGrid",
                "values": {
                    // Ключевой параметр: события scroll слушает внутренний блок.
                    "controlConfig": {
                        "scrollElId": leftId
                    }
                }
            }
        ]/**SCHEMA_DIFF*/
    };
});
