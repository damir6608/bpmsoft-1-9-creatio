define("UsrCartographyMap", ["UsrCartographyMapProvider", "UsrCartographyTrackers"], function(provider, trackers) {
    "use strict";

    var errors = {
        provider: "Выберите Яндекс Карты в настройках карт BPMSoft.",
        library: "Не удалось прочитать справочник картографических сервисов.",
        key: "Проверьте доступ к ключу Яндекс Карт Tiles API в BPMSoft.",
        leaflet: "Не удалось загрузить Leaflet из конфигурации BPMSoft.",
        tiles: "Не удалось получить тайлы Яндекса. Проверьте подключение и ключ Tiles API.",
        timeout: "Карта не ответила вовремя."
    };

    /**
     * Создаёт один экземпляр карты в выделенном контейнере раздела.
     * @constructor
     * @param {HTMLElement} host Узел UsrCartographyMapHost в верхней правой панели.
     */
    function UsrCartographyMap(host) {
        this.host = host;
        this.trackers = trackers.usrDemo();
        this.points = [];
        this.notice = document.createElement("div");
        this.notice.className = "usr-map-notice";
        this.notice.setAttribute("role", "status");
        this.host.appendChild(this.notice);
    }

    /** Запускает карту только при ненулевом размере и обновляет её после изменения раскладки. */
    UsrCartographyMap.prototype.usrRefresh = function() {
        if (!this.host || !this.host.clientWidth || !this.host.clientHeight || this.failed || this.request) {
            return;
        }
        try {
            if (this.map) {
                this.map.invalidateSize({ animate: false });
            } else if (this.provider) {
                this.usrMount();
            } else {
                this.usrLoad();
            }
        } catch (error) {
            this.usrFail("map");
        }
    };

    /** Загружает подложку и игнорирует запоздалые ответы после остановки или повторного запуска. */
    UsrCartographyMap.prototype.usrLoad = function() {
        var view = this;
        this.notice.textContent = "Загрузка карты…";
        var request = this.request = {};
        /**
         * Проверяет принадлежность ответа текущему запуску карты.
         * @returns {boolean} Можно ли продолжать загрузку для этого экземпляра.
         */
        function usrIsCurrent() {
            return view.request === request;
        }
        this.timer = window.setTimeout(function() {
            view.usrFail("timeout");
        }, 15000);
        provider.usrLoad(usrIsCurrent).then(function(result) {
            if (usrIsCurrent()) {
                view.usrStopLoading();
                view.provider = result;
                view.usrRefresh();
            }
        }, function(code) {
            if (usrIsCurrent()) {
                view.usrFail(code);
            }
        });
    };

    /** Снимает ограничение времени ожидания и отвязывает текущий запрос от панели. */
    UsrCartographyMap.prototype.usrStopLoading = function() {
        window.clearTimeout(this.timer);
        this.request = null;
    };

    /** Создаёт карту, отдельные слои трекеров и линии, затем показывает данные. */
    UsrCartographyMap.prototype.usrMount = function() {
        var leaflet = this.provider.leaflet;
        this.canvas = document.createElement("div");
        this.canvas.className = "usr-map-canvas";
        this.canvas.setAttribute("aria-label", "Карта трекеров");
        this.host.appendChild(this.canvas);
        this.map = leaflet.map(this.canvas, { zoomControl: false, trackResize: false, minZoom: 1 });
        leaflet.control.zoom({ position: "topright", zoomInTitle: "Приблизить", zoomOutTitle: "Отдалить" })
            .addTo(this.map);
        this.provider.tiles.on("loading tileload load", this.usrCheckTiles, this).addTo(this.map);
        this.route = leaflet.polyline([], { color: "#2563c9", weight: 4, interactive: false }).addTo(this.map);
        this.markers = leaflet.featureGroup().addTo(this.map);
        this.markers.on("popupopen", this.usrSyncSelection, this);
        this.map.on("dragstart zoomstart", this.usrLeaveOverview, this);
        this.map.on("popupclose", this.usrResetSelection, this);
        this.map.on("resize", this.usrResize, this);
        this.usrAddControls();
        this.usrSetRoute(this.points);
        this.usrRenderTrackers();
        this.notice.textContent = "";
    };

    /** Добавляет выбор трекера, возврат ко всем точкам и обязательную ссылку на Яндекс Карты. */
    UsrCartographyMap.prototype.usrAddControls = function() {
        var toolbar = this.toolbar = document.createElement("div");
        toolbar.className = "usr-map-toolbar";
        this.select = document.createElement("select");
        this.select.setAttribute("aria-label", "Выбрать трекер");
        this.select.onchange = this.usrSelectTracker.bind(this);
        toolbar.appendChild(this.select);
        var fit = this.fit = document.createElement("button");
        fit.type = "button";
        fit.title = "Показать все трекеры";
        fit.setAttribute("aria-label", fit.title);
        fit.onclick = this.usrShowAll.bind(this);
        toolbar.appendChild(fit);
        this.host.appendChild(toolbar);
        this.logo = document.createElement("a");
        this.logo.className = "usr-map-logo";
        this.logo.href = "https://yandex.ru/maps/";
        this.logo.target = "_blank";
        this.logo.rel = "noopener noreferrer";
        this.logo.setAttribute("aria-label", "Яндекс Карты");
        this.host.appendChild(this.logo);
    };

    /**
     * Заменяет набор точек, не пересоздавая подложку и маршрут.
     * @param {UsrTracker[]} items Трекеры с кодом id, названием name, lat и lng в градусах и телеметрией.
     */
    UsrCartographyMap.prototype.usrSetTrackers = function(items) {
        this.trackers = items.filter(trackers.usrIsPoint);
        if (this.markers) {
            this.usrRenderTrackers();
        }
    };

    /** Синхронизирует выпадающий список, подписи на карте и границы обзора. */
    UsrCartographyMap.prototype.usrRenderTrackers = function() {
        var view = this;
        this.markers.clearLayers();
        this.select.options.length = 0;
        var count = this.trackers.length;
        this.select.add(new Option(count ? "Все трекеры (" + count + ")" : "Нет трекеров", ""));
        this.select.disabled = !count;
        this.fit.disabled = !count;
        this.trackers.forEach(function(item) {
            view.select.add(new Option(item.id + " · " + item.name, item.id));
            view.markers.addLayer(trackers.usrMarker(view.provider.leaflet, item));
        });
        this.usrShowAll();
    };

    /** Приближает выбранный объект и раскрывает его карточку. */
    UsrCartographyMap.prototype.usrSelectTracker = function() {
        var marker = this.markers.getLayers()[this.select.selectedIndex - 1];
        if (!marker) {
            this.usrShowAll();
            return;
        }
        this.map.setView(marker.getLatLng(), 15, { animate: false });
        marker.openPopup();
    };

    /** Показывает все объекты с отступами под метки, инструменты и логотип. */
    UsrCartographyMap.prototype.usrShowAll = function() {
        this.map.closePopup();
        var bounds = this.markers.getBounds();
        if (bounds.isValid()) {
            var size = this.map.getSize();
            this.map.fitBounds(bounds, {
                paddingTopLeft: [Math.min(18, size.x * 0.15), Math.min(58, size.y * 0.28)],
                paddingBottomRight: [Math.min(80, size.x * 0.32), Math.min(44, size.y * 0.22)],
                maxZoom: 15, animate: false
            });
        } else {
            this.map.setView([55.753, 37.62], 11, { animate: false });
        }
        this.overview = true;
    };

    /** Вписывает обзор в новые размеры или удерживает открытую карточку в видимой области. */
    UsrCartographyMap.prototype.usrResize = function() {
        if (this.overview) {
            this.usrShowAll();
        } else if (this.select.selectedIndex > 0) {
            this.markers.getLayers()[this.select.selectedIndex - 1].getPopup().update();
        }
    };

    /** Сохраняет выбранную пользователем область при следующем изменении размера. */
    UsrCartographyMap.prototype.usrLeaveOverview = function() {
        this.overview = false;
    };

    /**
     * Синхронизирует список с открытой на карте карточкой.
     * @param {Object} event Событие popupopen группы с исходным маркером в поле layer.
     */
    UsrCartographyMap.prototype.usrSyncSelection = function(event) {
        this.select.selectedIndex = this.markers.getLayers().indexOf(event.layer) + 1;
        this.usrLeaveOverview();
    };

    /** Сбрасывает выбор в списке после закрытия карточки. */
    UsrCartographyMap.prototype.usrResetSelection = function() {
        this.select.selectedIndex = 0;
    };

    /**
     * Заменяет линию готового трека. Пустой или повреждённый трек очищает слой.
     * @param {Object[]} points Последовательность точек с полями lat и lng в градусах.
     */
    UsrCartographyMap.prototype.usrSetRoute = function(points) {
        this.points = points.length > 1 && points.every(trackers.usrIsPoint) ? points : [];
        if (this.route) {
            this.route.setLatLngs(this.points);
        }
    };

    /**
     * Сообщает о недоступности подложки, только если не загрузился ни один тайл текущей порции.
     * @param {Object} event Событие Leaflet с типом loading, tileload или load в поле type.
     */
    UsrCartographyMap.prototype.usrCheckTiles = function(event) {
        if (event.type === "loading") {
            this.receivedTile = false;
        } else if (event.type === "tileload") {
            this.receivedTile = true;
            this.notice.textContent = "";
        } else if (!this.receivedTile) {
            this.usrShowError("tiles");
        }
    };

    /**
     * Прерывает инициализацию до явного повтора пользователем.
     * @param {string} code Код ошибки загрузки карты.
     */
    UsrCartographyMap.prototype.usrFail = function(code) {
        this.usrStopLoading();
        this.failed = true;
        this.usrReleaseMap();
        this.usrShowError(code);
    };

    /**
     * Выводит локальное сообщение и кнопку повторной загрузки.
     * @param {string} code Код причины без текста ответа и реквизитов доступа.
     */
    UsrCartographyMap.prototype.usrShowError = function(code) {
        if (this.notice.querySelector("button")) {
            return;
        }
        this.notice.textContent = Object.prototype.hasOwnProperty.call(errors, code) ?
            errors[code] : "Не удалось открыть карту. Проверьте настройки BPMSoft.";
        var retry = document.createElement("button");
        retry.type = "button";
        retry.textContent = "Повторить";
        retry.onclick = this.usrRetry.bind(this);
        this.notice.appendChild(retry);
    };

    /** Повторно читает настройки, сохраняя переданные трекеры и трек. */
    UsrCartographyMap.prototype.usrRetry = function() {
        this.usrReleaseMap();
        this.failed = false;
        this.usrRefresh();
    };

    /** Освобождает слои Leaflet и удаляет только собственные элементы управления. */
    UsrCartographyMap.prototype.usrReleaseMap = function() {
        if (this.markers) {
            this.markers.off("popupopen", this.usrSyncSelection, this);
        }
        if (this.map) {
            this.provider.tiles.off("loading tileload load", this.usrCheckTiles, this);
            this.map.off("dragstart zoomstart", this.usrLeaveOverview, this);
            this.map.off("popupclose", this.usrResetSelection, this);
            this.map.off("resize", this.usrResize, this);
            this.map.remove();
        }
        if (this.toolbar) {
            this.select.onchange = null;
            this.fit.onclick = null;
            this.toolbar.remove();
            this.logo.remove();
        }
        if (this.canvas) {
            this.canvas.remove();
        }
        this.map = this.canvas = this.toolbar = this.logo = this.select = this.fit = null;
        this.markers = this.route = this.provider = null;
    };

    /** Завершает работу экземпляра перед повторным рендером или закрытием раздела. */
    UsrCartographyMap.prototype.usrDestroy = function() {
        this.usrStopLoading();
        this.usrReleaseMap();
        this.notice.textContent = "";
        this.notice.remove();
        this.host = null;
    };

    return UsrCartographyMap;
});
