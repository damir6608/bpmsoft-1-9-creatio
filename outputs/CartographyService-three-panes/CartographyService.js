/*
 * Замещающая модель представления СУЩЕСТВУЮЩЕГО раздела CartographyService.
 * Сначала прочитайте README.md, особенно проверку иерархии контейнеров.
 * Это исходный код для IDE конфигурации, не импортируемый пакет BPMSoft.
 */
define("CartographyService", ["UsrCartographyLayout", "css!UsrCartographyThreePaneStyles"], function(UsrCartographyLayout) {
    "use strict";

    var platform = window.BPMSoft || window.Terrasoft;
    var workspaceId = "UsrCartographyWorkspace";
    var leftId = "UsrCartographyRegistry";

    return {
        // entitySchemaName наследуется от существующего раздела.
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
             * Предоставляет карту обработчикам раздела для обновления трекеров и линии.
             * @returns {UsrCartographyMap|null} Текущий экземпляр карты либо null вне рендера раздела.
             */
            usrGetTrackerMap: function() {
                return this._usrLayout && this._usrLayout.map || null;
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
                    "wrapClass": ["usr-cartography-splitter"],
                    "items": []
                }
            },
            {
                "operation": "insert",
                "name": "UsrCartographyMapHost",
                "parentName": "UsrCartographyWorkspace",
                "propertyName": "items",
                "values": {
                    "id": "UsrCartographyMapHost",
                    "itemType": platform.ViewItemType.CONTAINER,
                    "wrapClass": ["usr-cartography-map"],
                    "items": []
                }
            },
            // ПРОВЕРИТЬ обе операции move по наследуемому diff вашей системы.
            // Переносится существующий модуль фильтрации, новый не создаётся.
            {
                "operation": "move",
                "name": "QuickFilterViewContainer",
                "parentName": "UsrCartographyRegistry",
                "propertyName": "items",
                "index": 0
            },
            // Переносим представления целиком, сохраняя их внутреннюю структуру.
            {
                "operation": "move",
                "name": "DataViewsContainer",
                "parentName": "UsrCartographyRegistry",
                "propertyName": "items",
                "index": 1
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
