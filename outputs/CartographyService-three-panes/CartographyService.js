/*
 * Замещающая модель представления СУЩЕСТВУЮЩЕГО раздела CartographyService.
 * Сначала прочитайте README.md, особенно проверку иерархии контейнеров.
 * Это исходный код для IDE конфигурации, не импортируемый пакет BPMSoft.
 */
define("CartographyService", ["UsrCartographyMap", "css!UsrCartographyThreePaneStyles"], function(UsrCartographyMap) {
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
                this.usrStartThreePaneLayout();
            },

            /** @inheritdoc */
            onSectionModeChanged: function() {
                this.callParent(arguments);
                if (this._usrThreePaneState) {
                    this._usrThreePaneState.schedule();
                }
            },

            /** Подключает раскладку и карту к текущему дереву элементов раздела. */
            usrStartThreePaneLayout: function() {
                this.usrStopThreePaneLayout();
                var root = document.getElementById(workspaceId);
                if (!root) {
                    return;
                }
                var model = this;
                var host = root.parentElement;
                var state = { root: root, host: host, frame: null };

                /** Подключает карту и наблюдение за её размером, когда контейнер появляется в разделе. */
                function usrAttachMap() {
                    var mapHost = root.querySelector(".usr-cartography-map");
                    if (!mapHost) {
                        return;
                    }
                    state.map = new UsrCartographyMap(mapHost);
                    if (state.observer) {
                        state.observer.observe(mapHost);
                    }
                }

                /** Применяет режим карточки либо пересчитывает размеры панелей и видимой карты. */
                state.refresh = function usrRefreshLayout() {
                    state.frame = null;
                    if (!document.documentElement.contains(root)) {
                        return;
                    }
                    if (!state.map) {
                        usrAttachMap();
                    }
                    // При открытии карточки возвращаем обычное расположение.
                    var suspended = model.get("IsCardVisible") === true;
                    root.classList.toggle("usr-cartography-three-pane--suspended", suspended);
                    host.classList.toggle("usr-cartography-three-pane-host", !suspended);
                    if (suspended) {
                        root.style.removeProperty("height");
                        return;
                    }
                    // Высота доступной рабочей области, за вычетом шапки и отступа.
                    // Не задаём min-height в пикселях: на низком экране он дал бы
                    // прокрутку всей страницы вместо внутренней прокрутки.
                    var top = Math.max(0, root.getBoundingClientRect().top);
                    var height = Math.max(0, Math.floor(window.innerHeight - top - 12));
                    if (root.style.height !== height + "px") {
                        root.style.height = height + "px";
                    }
                    if (state.map) {
                        state.map.usrRefresh();
                    }
                };
                /** Объединяет события изменения размеров в один пересчёт на кадр. */
                state.schedule = function usrScheduleLayout() {
                    if (state.frame === null) {
                        state.frame = window.requestAnimationFrame(state.refresh);
                    }
                };
                this._usrThreePaneState = state;
                window.addEventListener("resize", state.schedule);
                this.on("change:IsCardVisible", state.schedule, this);
                // Учитываем изменение размеров контейнеров оболочки приложения.
                if (window.ResizeObserver) {
                    state.observer = new window.ResizeObserver(state.schedule);
                    var ancestor = host;
                    while (ancestor && ancestor !== document.body) {
                        state.observer.observe(ancestor);
                        ancestor = ancestor.parentElement;
                    }
                }
                state.refresh();
            },

            /**
             * Предоставляет карту обработчикам раздела для обновления трекеров и линии.
             * @returns {UsrCartographyMap|null} Текущий экземпляр карты либо null вне рендера раздела.
             */
            usrGetTrackerMap: function() {
                var state = this._usrThreePaneState;
                return state && state.map || null;
            },

            /** Отменяет пересчёт и освобождает подписки, карту и стили текущего экземпляра. */
            usrStopThreePaneLayout: function() {
                var state = this._usrThreePaneState;
                if (!state) {
                    return;
                }
                window.removeEventListener("resize", state.schedule);
                this.un("change:IsCardVisible", state.schedule, this);
                if (state.observer) {
                    state.observer.disconnect();
                }
                if (state.frame !== null) {
                    window.cancelAnimationFrame(state.frame);
                }
                if (state.map) {
                    state.map.usrDestroy();
                }
                state.host.classList.remove("usr-cartography-three-pane-host");
                state.root.classList.remove("usr-cartography-three-pane--suspended");
                state.root.style.removeProperty("height");
                this._usrThreePaneState = null;
            },

            /** @inheritdoc */
            destroy: function() {
                this.usrStopThreePaneLayout();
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
                    "wrapClass": ["usr-cartography-three-pane"],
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
                    "wrapClass": ["usr-cartography-three-pane__registry"],
                    "items": []
                }
            },
            {
                "operation": "insert",
                "name": "UsrCartographyRight",
                "parentName": "UsrCartographyWorkspace",
                "propertyName": "items",
                "values": {
                    "itemType": platform.ViewItemType.CONTAINER,
                    "wrapClass": ["usr-cartography-three-pane__right"],
                    "items": []
                }
            },
            {
                "operation": "insert",
                "name": "UsrCartographyTopContent",
                "parentName": "UsrCartographyRight",
                "propertyName": "items",
                "values": {
                    "itemType": platform.ViewItemType.CONTAINER,
                    "wrapClass": ["usr-cartography-three-pane__content", "usr-cartography-three-pane__map-panel"],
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
                "name": "UsrCartographyBottomContent",
                "parentName": "UsrCartographyRight",
                "propertyName": "items",
                "values": {
                    "itemType": platform.ViewItemType.CONTAINER,
                    "wrapClass": ["usr-cartography-three-pane__content"],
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
