define("UsrCartographyMap", ["UsrCartographyMapProvider", "UsrCartographyTrackers"], function(MapProvider, trackers) {
    "use strict";

    const defaultCenter = [55.753, 37.62];
    const errors = {
        provider: "Проверьте настройки картографического сервиса BPMSoft.",
        module: "Не удалось загрузить модуль карты BPMSoft.",
        tiles: "Не удалось загрузить подложку карты. Проверьте доступность картографического сервиса.",
        timeout: "Карта не ответила вовремя."
    };

    /**
     * Создаёт один экземпляр карты в выделенном контейнере раздела.
     * @constructor
     * @param {HTMLElement} host Узел UsrCartographyMapHost в правой панели.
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
        if (!this.host || !this.host.clientWidth || !this.host.clientHeight || this.failed || this.loading) {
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

    /** Готовит экземпляр штатного провайдера и игнорирует ответы от закрытой панели. */
    UsrCartographyMap.prototype.usrLoad = function() {
        const view = this;
        this.notice.textContent = "Загрузка карты…";
        const provider = this.provider = new MapProvider();
        this.loading = true;
        this.timer = window.setTimeout(function() {
            view.usrFail("timeout");
        }, 15000);
        provider.usrLoad().then(function() {
            if (view.provider === provider) {
                view.usrStopLoading();
                view.usrRefresh();
            }
        }, function(code) {
            if (view.provider === provider) {
                view.usrFail(code);
            }
        });
    };

    /** Снимает ограничение времени ожидания и разрешает обновление панели. */
    UsrCartographyMap.prototype.usrStopLoading = function() {
        window.clearTimeout(this.timer);
        this.loading = false;
    };

    /** Встраивает карту BPMSoft и добавляет к ней независимые слои трекеров и трека. */
    UsrCartographyMap.prototype.usrMount = function() {
        const leaflet = this.provider.leaflet;
        const first = this.trackers[0];
        this.canvas = document.createElement("div");
        this.canvas.className = "usr-map-canvas";
        this.canvas.setAttribute("aria-label", "Карта трекеров");
        this.host.appendChild(this.canvas);
        this.map = this.provider.usrRender(this.canvas, first ? [first.lat, first.lng] : defaultCenter);
        this.map.zoomControl.options.zoomInTitle = "Приблизить";
        this.map.zoomControl.options.zoomOutTitle = "Отдалить";
        this.map.zoomControl.setPosition("topright");
        this.receivedTile = false;
        this.provider.tiles.on("loading tileload load", this.usrCheckTiles, this);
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

    /** Добавляет выбор трекера и возврат ко всем точкам поверх карты провайдера. */
    UsrCartographyMap.prototype.usrAddControls = function() {
        const toolbar = this.toolbar = document.createElement("div");
        toolbar.className = "usr-map-toolbar";
        this.select = document.createElement("select");
        this.select.setAttribute("aria-label", "Выбрать трекер");
        this.select.onchange = this.usrSelectTracker.bind(this);
        toolbar.appendChild(this.select);
        const fit = this.fit = document.createElement("button");
        fit.type = "button";
        fit.title = "Показать все трекеры";
        fit.setAttribute("aria-label", fit.title);
        fit.onclick = this.usrShowAll.bind(this);
        toolbar.appendChild(fit);
        this.host.appendChild(toolbar);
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
        const view = this;
        this.markers.clearLayers();
        this.select.options.length = 0;
        const count = this.trackers.length;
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
        const marker = this.markers.getLayers()[this.select.selectedIndex - 1];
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
        const bounds = this.markers.getBounds();
        if (bounds.isValid()) {
            const size = this.map.getSize();
            this.map.fitBounds(bounds, {
                paddingTopLeft: [Math.min(18, size.x * 0.15), Math.min(58, size.y * 0.28)],
                paddingBottomRight: [Math.min(80, size.x * 0.32), Math.min(44, size.y * 0.22)],
                maxZoom: 15, animate: false
            });
        } else {
            this.map.setView(defaultCenter, 11, { animate: false });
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
        const retry = document.createElement("button");
        retry.type = "button";
        retry.textContent = "Повторить";
        retry.onclick = this.usrRetry.bind(this);
        this.notice.appendChild(retry);
    };

    /** Повторно загружает штатную карту, сохраняя переданные трекеры и трек. */
    UsrCartographyMap.prototype.usrRetry = function() {
        this.usrReleaseMap();
        this.failed = false;
        this.usrRefresh();
    };

    /** Снимает обработчики панели, освобождает провайдера и удаляет свои узлы. */
    UsrCartographyMap.prototype.usrReleaseMap = function() {
        if (this.markers) {
            this.markers.off("popupopen", this.usrSyncSelection, this);
        }
        if (this.map) {
            this.provider.tiles.off("loading tileload load", this.usrCheckTiles, this);
            this.map.off("dragstart zoomstart", this.usrLeaveOverview, this);
            this.map.off("popupclose", this.usrResetSelection, this);
            this.map.off("resize", this.usrResize, this);
        }
        if (this.provider) {
            this.provider.usrDestroy();
            this.provider = null;
        }
        if (this.toolbar) {
            this.select.onchange = null;
            this.fit.onclick = null;
            this.toolbar.remove();
        }
        if (this.canvas) {
            this.canvas.remove();
        }
        this.map = this.canvas = this.toolbar = this.select = this.fit = null;
        this.markers = this.route = null;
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
