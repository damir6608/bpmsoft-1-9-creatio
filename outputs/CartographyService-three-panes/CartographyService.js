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
