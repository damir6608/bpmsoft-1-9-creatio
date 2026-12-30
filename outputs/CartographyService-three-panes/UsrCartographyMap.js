define("UsrCartographyMap", ["UsrCartographyMapProvider", "UsrCartographyTrackers", "UsrCartographyMapData",
    "UsrCartographyClusters"], function(MapProvider, trackers, MapData, usrBuildLevels) {
    "use strict";

    const narrowMapWidth = 460;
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
     * @param {Object} [config] Адреса routeUrl и areaUrl, код области areaId и тайм-аут timeoutMs в миллисекундах.
     */
    function UsrCartographyMap(host, config) {
        this.host = host;
        this.config = config || {};
        this.areaId = this.config.areaId || "khimki";
        this.trackers = trackers.usrDemo();
        this.demoTrackers = true;
        this.overview = "district";
        this.points = [];
        this.notice = document.createElement("div");
        this.notice.className = "usr-map-notice";
        this.notice.setAttribute("role", "status");
        this.host.appendChild(this.notice);
    }

    /** Выбирает оформление по ширине видимой панели перед запуском карты или пересчётом её размеров. */
    UsrCartographyMap.prototype.usrRefresh = function() {
        const width = this.host && this.host.clientWidth;
        if (!width || !this.host.clientHeight || this.failed || this.loading) {
            return;
        }
        this.host.classList.toggle("usr-cartography-map--narrow", width <= narrowMapWidth);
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

    /** Запрашивает область и встраивает карту BPMSoft, не задерживая показ трекеров до ответа сервера. */
    UsrCartographyMap.prototype.usrMount = function() {
        const leaflet = this.provider.leaflet;
        this.data = new MapData(this.config);
        this.usrLoadArea(this.areaId);
        this.district = leaflet.polygon(this.area ? this.area.points : [], {
            color: "#cc3942", weight: 2, fillColor: "#ff5a62", fillOpacity: 0.22, interactive: false
        });
        const center = this.area && (this.overview !== "trackers" || !this.trackers.length) ?
            this.district.getBounds().getCenter() : this.trackers[0] || { lat: 0, lng: 0 };
        this.canvas = document.createElement("div");
        this.canvas.className = "usr-map-canvas";
        this.host.appendChild(this.canvas);
        this.map = this.provider.usrRender(this.canvas, [center.lat, center.lng]);
        this.map.zoomControl.options.zoomInTitle = "Приблизить";
        this.map.zoomControl.options.zoomOutTitle = "Отдалить";
        this.map.zoomControl.setPosition("topright");
        this.receivedTile = false;
        this.provider.tiles.on("loading tileload load", this.usrCheckTiles, this);
        this.district.addTo(this.map);
        this.routeBorder = leaflet.polyline([], {
            color: "#ffffff", weight: 9, interactive: false, smoothFactor: 0.25
        }).addTo(this.map);
        this.route = leaflet.polyline([], {
            color: "#005BFF", weight: 5, interactive: false, smoothFactor: 0.25
        }).addTo(this.map);
        this.leaders = leaflet.polyline([], { color: "#435b73", weight: 1.5, interactive: false }).addTo(this.map);
        this.markers = leaflet.featureGroup().addTo(this.map);
        this.markers.on("tooltipopen", this.usrShowTooltip, this);
        this.markers.on("popupopen", this.usrSyncSelection, this);
        this.markers.on("click keydown", this.usrActivateMarker, this);
        this.map.on("dragstart", this.usrLeaveOverview, this);
        this.map.on("zoomstart zoomend", this.usrOnZoom, this);
        this.map.on("popupclose", this.usrResetSelection, this);
        this.map.on("resize", this.usrResize, this);
        this.usrAddControls();
        this.usrAddDistrictLegend();
        this.usrSetRoute(this.points);
        this.usrRenderTrackers();
        this.notice.textContent = "";
    };

    /** Добавляет выбор трекера, быстрый переход к маршруту и возврат ко всем точкам. */
    UsrCartographyMap.prototype.usrAddControls = function() {
        const toolbar = this.toolbar = document.createElement("div");
        toolbar.className = "usr-map-toolbar";
        this.select = document.createElement("select");
        this.select.setAttribute("aria-label", "Выбрать трекер");
        this.select.onchange = this.usrSelectTracker.bind(this);
        toolbar.appendChild(this.select);
        this.routeButton = document.createElement("button");
        this.routeButton.type = "button";
        this.routeButton.className = "usr-map-route-button";
        toolbar.appendChild(this.routeButton);
        const fit = this.fit = document.createElement("button");
        fit.type = "button";
        fit.className = "usr-map-fit-button";
        fit.title = "Показать все трекеры";
        fit.setAttribute("aria-label", fit.title);
        fit.onclick = this.usrShowAll.bind(this);
        toolbar.appendChild(fit);
        this.host.appendChild(toolbar);
    };

    /** Создаёт кнопку обзора области и подпись источника демонстрационных данных. */
    UsrCartographyMap.prototype.usrAddDistrictLegend = function() {
        const legend = this.legend = document.createElement("div");
        legend.className = "usr-map-legend";
        const districtButton = this.districtButton = document.createElement("button");
        districtButton.type = "button";
        districtButton.onclick = this.usrShowDistrict.bind(this);
        legend.appendChild(districtButton);
        const source = this.source = document.createElement("a");
        source.textContent = "© OpenStreetMap";
        source.href = "https://www.openstreetmap.org/copyright";
        source.target = "_blank";
        source.rel = "noopener";
        legend.appendChild(source);
        this.host.appendChild(legend);
        this.usrUpdateDistrictLegend();
    };

    /**
     * Запрашивает новую область независимо от маршрута. До первого показа карты запоминает её код.
     * @param {string} areaId Идентификатор области на сервере.
     */
    UsrCartographyMap.prototype.usrLoadArea = function(areaId) {
        this.areaId = areaId;
        if (this.data) {
            this.usrSetArea(undefined);
            this.data.usrLoad("area", areaId, this.usrSetArea.bind(this));
        }
    };

    /**
     * Обновляет существующий полигон под треком, сохраняя выбор трекера и ручной масштаб.
     * @param {Object|null|undefined} area Название name и контур points с lat и lng в градусах,
     *     null при ошибке, undefined во время загрузки.
     */
    UsrCartographyMap.prototype.usrSetArea = function(area) {
        this.area = area;
        if (!this.district) {
            return;
        }
        this.district.setLatLngs(area ? area.points : []);
        this.usrUpdateDistrictLegend();
        if (area && this.overview === "district") {
            this.usrFitOverview("district");
        }
    };

    /** Обновляет название, доступность повтора и подпись OpenStreetMap для видимых заглушек. */
    UsrCartographyMap.prototype.usrUpdateDistrictLegend = function() {
        const button = this.districtButton;
        button.disabled = this.area === undefined;
        button.textContent = this.area ? this.area.name : button.disabled ? "Загрузка области…" : "Область недоступна";
        button.title = this.area ? "Показать область «" + this.area.name + "» целиком" :
            button.disabled ? "Загрузка области" : "Повторить загрузку области";
        this.canvas.setAttribute("aria-label", this.area ? "Карта трекеров и области «" + this.area.name + "»" :
            "Карта трекеров");
        this.source.hidden = !((this.area && !this.config.areaUrl) || (this.routeNodes && this.routeNodes[1].stub));
    };

    /**
     * Отменяет выбор и загрузку маршрута, сохраняя отдельно переданный трек.
     * @param {UsrTracker[]} items Трекеры с кодом id, названием name, lat и lng в градусах,
     *     телеметрией и необязательным путём route либо признаком hasRoute для запроса по id.
     */
    UsrCartographyMap.prototype.usrSetTrackers = function(items) {
        this.usrLeaveRoute();
        this.demoTrackers = false;
        this.trackers = items.filter(trackers.usrIsPoint);
        this.overview = "trackers";
        if (this.markers) {
            this.usrRenderTrackers();
        }
    };

    /** Строит список, уровни группировки и кнопку первого доступного маршрута, затем подгоняет обзор. */
    UsrCartographyMap.prototype.usrRenderTrackers = function() {
        this.usrBuildTrackerLevels();
        this.select.options.length = 0;
        const count = this.trackers.length;
        this.select.add(new Option(count ? "Все трекеры (" + count + ")" : "Нет трекеров", ""));
        this.select.disabled = !count;
        this.fit.disabled = !count;
        this.trackers.forEach(function(item) {
            this.select.add(new Option(item.id + " · " + item.name, item.id));
        }, this);
        this.usrUpdateRouteButton(this.singles.find(function(node) {
            return node.hasRoute;
        }));
        this.usrFitOverview(this.overview);
    };

    /** Пересчитывает группы и доступность маршрутов после замены набора или уточнения позиции курьера. */
    UsrCartographyMap.prototype.usrBuildTrackerLevels = function() {
        this.usrHideTooltip();
        this.markers.clearLayers();
        this.levels = usrBuildLevels(this.map, this.trackers);
        this.singles = this.levels[this.levels.length - 1];
        this.trackerBounds = this.provider.leaflet.latLngBounds(this.trackers);
        this.trackers.forEach(function(item, index) {
            const node = this.singles[index];
            if (trackers.usrHasRoute(item)) {
                node.route = item.route;
            }
            node.hasRoute = !!node.route || (item.hasRoute === true && !!item.id);
        }, this);
    };

    /**
     * Привязывает кнопку к пути трекера и показывает состояние запроса независимо от загрузки тайлов.
     * @param {Object} [node] Узел трекера с индексом index.
     * @param {Object|null} [route] Путь с подписями start и finish или null при ошибке загрузки.
     */
    UsrCartographyMap.prototype.usrUpdateRouteButton = function(node, route) {
        const button = this.routeButton;
        button.hidden = !node;
        button.onclick = node ? this.usrRequestTracker.bind(this, node) : null;
        button.disabled = !!this.loadingRoute;
        button.classList.toggle("usr-map-route-error", route === null);
        const id = node ? this.trackers[node.index].id : "";
        const path = route || (node && node.route);
        if (route === null) {
            button.textContent = "Повторить";
            button.title = "Повторить загрузку маршрута " + id;
            button.setAttribute("aria-label", button.title);
            return;
        }
        button.textContent = button.disabled ? "Загрузка…" : node ? "Маршрут " + id : "";
        button.title = path ? (path.start || "Старт") + " → " + (path.finish || "Финиш") : button.textContent;
        button.setAttribute("aria-label", button.textContent);
    };

    /**
     * Создаёт значок с числом трекеров и масштабом раскрытия группы.
     * @param {Object} node Группа с числом трекеров count, центром position и масштабом splitZoom.
     * @returns {Object} Маркер Leaflet со счётчиком.
     */
    UsrCartographyMap.prototype.usrClusterMarker = function(node) {
        const leaflet = this.provider.leaflet;
        const count = String(node.count);
        return leaflet.marker(node.position, {
            usrSplitZoom: node.splitZoom,
            title: "Приблизить группу трекеров (" + count + ")",
            icon: leaflet.divIcon({
                className: "usr-map-cluster",
                html: count,
                iconSize: [Math.max(36, 12 + count.length * 9), 36]
            })
        });
    };

    /**
     * Создаёт маркер только при первом показе одиночного трекера или группы.
     * @param {Object} node Узел с числом трекеров count. У одиночной метки есть индекс index
     *     и при перекрытии дополнительное положение значка displayPosition. Узел с путём содержит hasRoute,
     *     а его отдельная метка на финише содержит подпись finish.
     * @returns {Object} Маркер Leaflet с карточкой трекера или счётчиком группы.
     */
    UsrCartographyMap.prototype.usrGetMarker = function(node) {
        if (node.marker) {
            return node.marker;
        }
        if (node.count > 1) {
            node.marker = this.usrClusterMarker(node);
        } else {
            node.marker = trackers.usrMarker(this.provider.leaflet, this.trackers[node.index], node);
            node.marker.options.usrTrackerIndex = node.index;
            if (node.displayPosition) {
                node.marker.setLatLng(node.displayPosition);
            }
        }
        return node.marker;
    };

    /**
     * Переключает слои и применяет выбор или загруженный путь после анимации масштабирования.
     * @param {Object} event Событие карты с типом zoomstart или zoomend в поле type.
     */
    UsrCartographyMap.prototype.usrOnZoom = function(event) {
        this.zooming = event.type === "zoomstart";
        if (this.zooming) {
            this.usrLeaveOverview();
            return;
        }
        this.usrUpdateMarkers();
        if (this.pendingTracker) {
            this.usrOpenTracker(this.pendingTracker.node, this.pendingTracker.route);
        }
    };

    /** Показывает концы маршрута либо группы текущего масштаба и линии к разнесённым значкам. */
    UsrCartographyMap.prototype.usrUpdateMarkers = function() {
        const zoom = Math.min(Math.round(this.map.getZoom()), this.levels.length - 1);
        const nodes = this.routeNodes || this.levels[zoom];
        if (nodes === this.visibleNodes) {
            return;
        }
        this.usrHideTooltip();
        const lines = [];
        if (nodes === this.singles) {
            nodes.forEach(function(node) {
                if (node.displayPosition) {
                    lines.push([node.position, node.displayPosition]);
                }
            });
        }
        this.leaders.setLatLngs(lines);
        const next = new Set(nodes.map(this.usrGetMarker, this));
        this.markers.eachLayer(function(marker) {
            if (!next.has(marker)) {
                this.markers.removeLayer(marker);
            }
        }, this);
        next.forEach(function(marker) {
            this.markers.addLayer(marker);
        }, this);
        this.visibleNodes = nodes;
    };

    /**
     * Раскрывает группу или запрашивает путь трекера, оставляя обычные карточки под управлением Leaflet.
     * @param {Object} event Событие Leaflet с маркером layer и исходным событием originalEvent.
     */
    UsrCartographyMap.prototype.usrActivateMarker = function(event) {
        const options = event.layer.options;
        const node = this.singles[options.usrTrackerIndex];
        const hasRoute = node && node.hasRoute;
        if (this.routeNodes || (!options.usrSplitZoom && !hasRoute)) {
            return;
        }
        if (event.type === "keydown") {
            const key = event.originalEvent.key;
            if (key !== "Enter" && key !== " ") {
                return;
            }
            event.originalEvent.preventDefault();
        }
        if (options.usrSplitZoom) {
            this.usrCancelRouteLoad();
            this.map.setView(event.layer.getLatLng(), options.usrSplitZoom, { animate: false });
        } else {
            this.usrRequestTracker(node);
        }
    };

    /** Передаёт выбор из списка или возвращает обзор всех трекеров. */
    UsrCartographyMap.prototype.usrSelectTracker = function() {
        const node = this.singles[this.select.selectedIndex - 1];
        if (!node) {
            this.usrShowAll();
        } else {
            this.usrRequestTracker(node);
        }
    };

    /**
     * При смене выбора прерывает предыдущий запрос, при повторном нажатии сохраняет текущий.
     * @param {Object} node Узел одиночной метки с индексом index.
     */
    UsrCartographyMap.prototype.usrRequestTracker = function(node) {
        if (this.loadingRoute !== node) {
            this.usrCancelRouteLoad();
            this.usrOpenTracker(node, node.route);
        }
    };

    /**
     * Открывает маршрут либо карточку после завершения анимации Leaflet.
     * @param {Object} node Метка с полями index, minZoom, position в градусах и признаком hasRoute.
     * @param {Object|null} [route] Подготовленный путь с points или null при ошибке запроса.
     */
    UsrCartographyMap.prototype.usrOpenTracker = function(node, route) {
        if (this.zooming) {
            this.pendingTracker = { node: node, route: route };
            return;
        }
        this.pendingTracker = null;
        if (this.routeNodes && this.routeNodes[1].index === node.index) {
            this.map.closePopup();
            this.select.selectedIndex = node.index + 1;
            this.usrFitRoute();
            return;
        }
        this.usrLeaveRoute();
        if (route) {
            this.usrShowRoute(node, route);
            return;
        }
        if (node.hasRoute && route === undefined) {
            this.usrLoadTrackerRoute(node);
            return;
        }
        const zoom = Math.max(15, node.minZoom, this.map.getZoom());
        this.map.setView(node.displayPosition || node.position, zoom, { animate: false });
        this.usrUpdateMarkers();
        if (route === null) {
            // После закрытия карточки нажатие на метку снова запрашивает путь.
            trackers.usrBindPopup(node.marker, this.trackers[node.index]);
            node.marker.once("popupclose", node.marker.unbindPopup);
        }
        node.marker.openPopup();
    };

    /**
     * Запрашивает путь выбранного объекта, оставляя независимую линию раздела на карте до ответа.
     * @param {Object} node Узел с индексом трекера index.
     */
    UsrCartographyMap.prototype.usrLoadTrackerRoute = function(node) {
        this.map.closePopup();
        this.usrLeaveOverview();
        this.usrUpdateMarkers();
        this.loadingRoute = node;
        this.select.selectedIndex = node.index + 1;
        this.usrUpdateRouteButton(node);
        this.data.usrLoad("route", this.trackers[node.index].id, this.usrReceiveRoute.bind(this, node));
    };

    /**
     * Уточняет позицию демонстрационного курьера по финишу. Для внешних трекеров требует совпадения.
     * @param {Object} node Узел с индексом трекера index.
     * @param {Object|null} route Проверенный путь с точками points (lat и lng в градусах) или null при ошибке.
     */
    UsrCartographyMap.prototype.usrReceiveRoute = function(node, route) {
        this.loadingRoute = null;
        const tracker = this.trackers[node.index];
        if (route && !trackers.usrMatchesFinish(tracker, route)) {
            if (this.demoTrackers) {
                const finish = route.points[route.points.length - 1];
                tracker.lat = finish.lat;
                tracker.lng = finish.lng;
                this.usrBuildTrackerLevels();
            } else {
                route = null;
            }
        }
        const current = this.singles[node.index];
        this.usrUpdateRouteButton(current, route);
        this.usrOpenTracker(current, route);
    };

    /** Отменяет ожидание пути и не позволяет запоздалому ответу заменить новый выбор. */
    UsrCartographyMap.prototype.usrCancelRouteLoad = function() {
        if (this.loadingRoute) {
            this.data.usrCancel("route");
            const node = this.loadingRoute;
            this.loadingRoute = null;
            this.select.selectedIndex = 0;
            this.usrUpdateRouteButton(node);
        }
    };

    /**
     * Заменяет группы двумя крайними метками пути, сохраняя исходные уровни для возврата к обзору.
     * @param {Object} node Узел с индексом трекера index и необязательным встроенным путём route.
     * @param {Object} route Путь с полями start, finish и points с lat и lng в градусах.
     */
    UsrCartographyMap.prototype.usrShowRoute = function(node, route) {
        this.map.closePopup();
        this.select.selectedIndex = node.index + 1;
        this.routeNodes = [
            { marker: trackers.usrRouteStart(this.provider.leaflet, route) },
            { index: node.index, count: 1, finish: route.finish || "Финиш", stub: !node.route && !this.config.routeUrl }
        ];
        this.usrUpdateDistrictLegend();
        this.usrUpdateRouteButton(node, route);
        this.usrDrawRoute(route.points);
        this.usrUpdateMarkers();
        this.usrFitRoute();
    };

    /** Вписывает маршрут в панель с учётом переноса адреса финиша и высоты элементов управления. */
    UsrCartographyMap.prototype.usrFitRoute = function() {
        const size = this.map.getSize();
        // На узкой панели адрес занимает две строки, а старт может оказаться над легендой.
        const narrow = size.x <= narrowMapWidth;
        this.map.fitBounds(this.route.getBounds(), {
            paddingTopLeft: [narrow ? 20 : 132, Math.min(narrow ? 70 : 60, size.y * 0.34)],
            paddingBottomRight: [narrow ? Math.min(174, size.x * 0.54) : 214,
                Math.min(narrow ? 72 : 40, size.y * 0.34)],
            maxZoom: 16, animate: false
        });
        this.overview = "route";
    };

    /** Отменяет загрузку, снимает выбор маршрута и восстанавливает независимую линию раздела. */
    UsrCartographyMap.prototype.usrLeaveRoute = function() {
        this.usrCancelRouteLoad();
        if (this.routeNodes) {
            this.map.closePopup();
            this.routeNodes = null;
            this.usrUpdateDistrictLegend();
            this.overview = null;
            this.select.selectedIndex = 0;
            this.usrDrawRoute(this.points);
        }
    };

    /** Возвращает карту к трекерам, а при их отсутствии показывает весь округ. */
    UsrCartographyMap.prototype.usrShowAll = function() {
        this.usrFitOverview("trackers");
    };

    /** Показывает всю область или повторяет только неудачный запрос её границы. */
    UsrCartographyMap.prototype.usrShowDistrict = function() {
        if (this.area) {
            this.usrFitOverview("district");
        } else {
            this.usrLoadArea(this.areaId);
        }
    };

    /**
     * Восстанавливает метки и подгоняет обзор под область или доступные позиции до загрузки границы.
     * @param {string|null} mode Режим trackers для точек или district для округа. После ручного сдвига — null.
     */
    UsrCartographyMap.prototype.usrFitOverview = function(mode) {
        const showArea = mode !== "trackers" || !this.trackers.length;
        const district = showArea && this.area;
        this.pendingTracker = null;
        this.usrLeaveRoute();
        this.map.closePopup();
        const size = this.map.getSize();
        const bounds = district ? this.district.getBounds() : this.trackerBounds;
        if (!bounds.isValid()) {
            this.overview = "district";
            this.usrUpdateMarkers();
            return;
        }
        // На широкой карте северная часть округа помещается справа от панели выбора.
        const districtTop = size.x / 2 >= this.toolbar.offsetWidth + 72 ? 16 : 48;
        // Учитываем высоту легенды, отступ от края и радиус метки.
        const bottom = district ? 48 : this.legend.offsetHeight + 24;
        this.map.fitBounds(bounds, {
            paddingTopLeft: [Math.min(18, size.x * 0.15), Math.min(district ? districtTop : 58, size.y * 0.28)],
            paddingBottomRight: [Math.min(district ? 18 : 80, size.x * 0.32), Math.min(bottom, size.y * 0.22)],
            maxZoom: 15, animate: false
        });
        // При смене масштаба fitBounds синхронно вызывает zoomstart, при прежнем не будет zoomend.
        this.overview = showArea ? "district" : "trackers";
        this.usrUpdateMarkers();
    };

    /** Подгоняет обзор, маршрут, открытую карточку и подсказку под новые размеры карты. */
    UsrCartographyMap.prototype.usrResize = function() {
        if (this.overview === "route") {
            this.usrFitRoute();
        } else if (this.overview) {
            this.usrFitOverview(this.overview);
        } else if (!this.pendingTracker && this.select.selectedIndex > 0) {
            const node = this.routeNodes ? this.routeNodes[1] : this.singles[this.select.selectedIndex - 1];
            if (node.marker && node.marker.isPopupOpen()) {
                node.marker.getPopup().update();
            }
        }
        const marker = this.lastTooltipMarker;
        if (marker && marker.isTooltipOpen()) {
            this.usrPositionTooltip(marker);
        }
    };

    /** Сохраняет выбранную пользователем область при следующем изменении размера. */
    UsrCartographyMap.prototype.usrLeaveOverview = function() {
        this.overview = null;
    };

    /** Закрывает последнюю подсказку, в том числе открытую с клавиатуры. */
    UsrCartographyMap.prototype.usrHideTooltip = function() {
        if (this.lastTooltipMarker) {
            this.lastTooltipMarker.closeTooltip();
            this.lastTooltipMarker = null;
        }
    };

    /**
     * Показывает одну подсказку при смене фокуса и наведении, кроме метки с открытой карточкой.
     * @param {Object} event Событие tooltipopen группы с маркером в поле layer.
     */
    UsrCartographyMap.prototype.usrShowTooltip = function(event) {
        if (this.lastTooltipMarker !== event.layer) {
            this.usrHideTooltip();
            this.lastTooltipMarker = event.layer;
        }
        if (event.layer.isPopupOpen()) {
            this.usrHideTooltip();
            return;
        }
        this.usrPositionTooltip(event.layer);
    };

    /**
     * Ограничивает положение окна по вертикали с учётом панели выбора, масштаба, легенды и логотипа.
     * @param {HTMLElement} node Узел подсказки Leaflet.
     * @param {number} left Отступ от левого края карты в пикселях.
     * @param {number} centerY Координата центра метки от верха карты в пикселях.
     * @returns {number} Отступ подсказки от верхнего края карты в пикселях.
     */
    UsrCartographyMap.prototype.usrTooltipTop = function(node, left, centerY) {
        const panel = this.canvas.getBoundingClientRect();
        const toolbar = this.toolbar.getBoundingClientRect();
        const zoom = this.map.zoomControl.getContainer().getBoundingClientRect();
        const logo = this.map.attributionControl.getContainer().getBoundingClientRect();
        const legend = this.legend.getBoundingClientRect();
        const right = panel.left + left + node.offsetWidth;
        const top = Math.max(panel.left + left < toolbar.right ? toolbar.bottom : panel.top,
            right > zoom.left ? zoom.bottom : panel.top);
        const bottom = Math.min(panel.left + left < legend.right ? legend.top : panel.bottom,
            right > logo.left ? logo.top : panel.bottom);
        const y = centerY - node.offsetHeight / 2;
        const min = top - panel.top + 4;
        const max = bottom - panel.top - node.offsetHeight - 4;
        if (min > max) {
            return Math.max(0, Math.min(y, panel.height - node.offsetHeight));
        }
        return Math.max(min, Math.min(y, max));
    };

    /**
     * Размещает подсказку со свободной стороны метки, учитывая подпись и границы панели.
     * @param {Object} marker Маркер Leaflet с точкой и подписью.
     */
    UsrCartographyMap.prototype.usrPositionTooltip = function(marker) {
        const tooltip = marker.getTooltip();
        const node = tooltip.getElement();
        const icon = marker.getElement();
        const width = this.map.getSize().x;
        const point = this.map.latLngToContainerPoint(marker.getLatLng());
        const start = point.x - icon.offsetWidth / 2;
        const end = start + icon.scrollWidth;
        const gap = 10;
        const padding = 6;
        const available = Math.max(start, width - end) - gap - padding;
        node.style.maxWidth = Math.min(240, width - 2 * padding, Math.max(120, available)) + "px";
        const right = width - end > start;
        const x = right ? end + gap : start - gap - node.offsetWidth;
        const left = Math.max(padding, Math.min(x, width - node.offsetWidth - padding));
        const top = this.usrTooltipTop(node, left, point.y);
        tooltip.options.direction = right ? "right" : "left";
        const offsetX = left - point.x + (right ? 0 : node.offsetWidth);
        tooltip.options.offset = [offsetX, top + node.offsetHeight / 2 - point.y];
        node.style.setProperty("--usr-tip-y", point.y - top + "px");
        tooltip.update();
    };

    /**
     * При открытии карточки отменяет отложенный выбор и загрузку пути другого трекера.
     * @param {Object} event Событие popupopen группы с исходным маркером в поле layer.
     */
    UsrCartographyMap.prototype.usrSyncSelection = function(event) {
        this.usrCancelRouteLoad();
        this.pendingTracker = null;
        this.usrHideTooltip();
        this.select.selectedIndex = event.layer.options.usrTrackerIndex + 1;
        this.usrLeaveOverview();
    };

    /** После закрытия карточки сохраняет выбор только для открытого маршрута. */
    UsrCartographyMap.prototype.usrResetSelection = function() {
        if (!this.routeNodes) {
            this.select.selectedIndex = 0;
        }
    };

    /**
     * Заменяет независимый трек раздела. Во время просмотра пути трекера откладывает показ до выхода.
     * @param {Object[]} points Последовательность точек с полями lat и lng в градусах.
     */
    UsrCartographyMap.prototype.usrSetRoute = function(points) {
        this.points = trackers.usrIsRoute(points) ? points : [];
        if (this.route && !this.routeNodes) {
            this.usrDrawRoute(this.points);
        }
    };

    /**
     * Обновляет синюю линию и её контрастную обводку на одной и той же геометрии.
     * @param {Object[]} points Проверенные точки lat и lng в градусах или пустой массив для очистки.
     */
    UsrCartographyMap.prototype.usrDrawRoute = function(points) {
        this.routeBorder.setLatLngs(points);
        this.route.setLatLngs(points);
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

    /** Прерывает запросы геометрии, снимает обработчики и освобождает слои, провайдера и свои узлы. */
    UsrCartographyMap.prototype.usrReleaseMap = function() {
        this.usrLeaveRoute();
        if (this.data) {
            this.data.usrDestroy();
            this.data = null;
        }
        this.area = this.source = null;
        if (this.markers) {
            this.usrHideTooltip();
            this.markers.off("tooltipopen", this.usrShowTooltip, this);
            this.markers.off("popupopen", this.usrSyncSelection, this);
            this.markers.off("click keydown", this.usrActivateMarker, this);
        }
        if (this.map) {
            this.provider.tiles.off("loading tileload load", this.usrCheckTiles, this);
            this.map.off("dragstart", this.usrLeaveOverview, this);
            this.map.off("zoomstart zoomend", this.usrOnZoom, this);
            this.map.off("popupclose", this.usrResetSelection, this);
            this.map.off("resize", this.usrResize, this);
        }
        if (this.provider) {
            this.provider.usrDestroy();
            this.provider = null;
        }
        if (this.toolbar) {
            this.select.onchange = null;
            this.routeButton.onclick = null;
            this.fit.onclick = null;
            this.toolbar.remove();
        }
        if (this.legend) {
            this.districtButton.onclick = null;
            this.legend.remove();
        }
        if (this.canvas) {
            this.canvas.remove();
        }
        this.map = this.canvas = this.toolbar = this.select = this.fit = null;
        this.zooming = false;
        this.pendingTracker = null;
        this.routeButton = this.routeBorder = null;
        this.levels = this.singles = this.visibleNodes = this.trackerBounds = null;
        this.markers = this.route = this.leaders = this.district = this.legend = this.districtButton = null;
    };

    /** Освобождает карту и снимает класс узкой панели перед повторным рендером или закрытием раздела. */
    UsrCartographyMap.prototype.usrDestroy = function() {
        if (!this.host) {
            return;
        }
        this.usrStopLoading();
        this.usrReleaseMap();
        this.notice.textContent = "";
        this.notice.remove();
        this.host.classList.remove("usr-cartography-map--narrow");
        this.host = null;
    };

    return UsrCartographyMap;
});
