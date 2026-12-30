define("UsrCartographyMapData", ["UsrCartographyTrackers", "UsrCartographyKhimki", "UsrCartographyLuzhnikiRoute"],
function(trackers, usrCreateKhimki, usrCreateLuzhnikiRoute) {
    "use strict";

    /**
     * Проверяет контур одного полигона. Повтор первой точки в конце допустим.
     * @param {Object[]} points Проверенные точки с широтой lat и долготой lng в градусах.
     * @returns {boolean} У контура есть как минимум три вершины и ненулевая площадь.
     */
    function usrIsPolygon(points) {
        const origin = points[0];
        let area = 0;
        for (let i = 2; i < points.length; i++) {
            const a = points[i - 1];
            const b = points[i];
            area += (a.lng - origin.lng) * (b.lat - origin.lat) - (b.lng - origin.lng) * (a.lat - origin.lat);
        }
        return area !== 0;
    }

    /**
     * Приводит ответ сервера и заглушку к одному формату, отбрасывая посторонние поля.
     * @param {string} kind Вид данных — area или route.
     * @param {Object} data Точки points с lat и lng в градусах и подписи name либо start и finish.
     * @returns {Object|null} Геометрия с текстовыми подписями или null при некорректных координатах.
     */
    function usrReadGeometry(kind, data) {
        if (!data || !trackers.usrIsRoute(data.points)) {
            return null;
        }
        const points = data.points.map(function(point) {
            return { lat: point.lat, lng: point.lng };
        });
        if (kind === "area") {
            const name = typeof data.name === "string" && data.name.trim() || "Область";
            return usrIsPolygon(points) ? { name: name, points: points } : null;
        }
        return {
            start: typeof data.start === "string" ? data.start : "",
            finish: typeof data.finish === "string" ? data.finish : "",
            points: points
        };
    }

    /**
     * Возвращает статические данные только для идентификаторов демонстрационных объектов.
     * @param {string} kind Вид данных — area или route.
     * @param {string} id Идентификатор области или трекера.
     * @returns {Object|null} Демонстрационная геометрия либо null для неизвестного объекта.
     */
    function usrStub(kind, id) {
        if (kind === "area") {
            return id === "khimki" ? usrCreateKhimki() : null;
        }
        return id === "ТК-16" ? usrCreateLuzhnikiRoute() : null;
    }

    /**
     * Запрашивает актуальную геометрию без кэша браузера, сохраняя параметры настроенного адреса.
     * @param {string} endpoint Адрес сервера относительно страницы BPMSoft или полный URL.
     * @param {string} parameter Имя параметра areaId или trackerId.
     * @param {string} id Идентификатор области или трекера.
     * @param {AbortSignal} signal Сигнал отмены чтения ответа.
     * @returns {Promise<Object|null>} Разобранный JSON или null при неуспешном HTTP-статусе.
     */
    async function usrFetchGeometry(endpoint, parameter, id, signal) {
        const url = new URL(endpoint, document.baseURI);
        url.searchParams.set(parameter, id);
        const response = await window.fetch(url.href, {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store",
            headers: { Accept: "application/json" },
            signal: signal
        });
        return response.ok ? response.json() : null;
    }

    /**
     * Управляет двумя независимыми запросами одной карты.
     * @constructor
     * @param {Object} config Адреса areaUrl и routeUrl и тайм-аут timeoutMs в миллисекундах.
     */
    function UsrCartographyMapData(config) {
        this.urls = { area: config.areaUrl, route: config.routeUrl };
        this.timeout = Number.isFinite(config.timeoutMs) && config.timeoutMs > 0 ? config.timeoutMs : 15000;
        this.requests = {};
    }

    /**
     * Прерывает запрос без вызова обработчика, в том числе при замене ещё читаемого ответа.
     * @param {string} kind Вид данных — area или route.
     */
    UsrCartographyMapData.prototype.usrCancel = function(kind) {
        const request = this.requests[kind];
        if (request) {
            delete this.requests[kind];
            window.clearTimeout(request.timer);
            request.controller.abort();
        }
    };

    /**
     * Заменяет только запрос того же вида. Для пустого адреса сразу передаёт проверенную заглушку.
     * @param {string} kind Вид данных — area или route.
     * @param {string} id Идентификатор области или трекера.
     * @param {Function} apply Обработчик геометрии с points либо null при ошибке или тайм-ауте.
     * @returns {Promise<void>} Завершение загрузки, включая отмену без вызова обработчика.
     */
    UsrCartographyMapData.prototype.usrLoad = async function(kind, id, apply) {
        this.usrCancel(kind);
        const endpoint = this.urls[kind];
        if (!endpoint) {
            apply(usrReadGeometry(kind, usrStub(kind, id)));
            return;
        }
        const source = this;
        const request = this.requests[kind] = {};
        let result = null;
        try {
            request.controller = new AbortController();
            request.timer = window.setTimeout(function() {
                source.usrCancel(kind);
                apply(null);
            }, this.timeout);
            const parameter = kind === "area" ? "areaId" : "trackerId";
            const data = await usrFetchGeometry(endpoint, parameter, id, request.controller.signal);
            result = usrReadGeometry(kind, data);
        } catch (error) {
            // Сетевая ошибка, неверный JSON и отмена не раскрывают содержимое ответа в интерфейсе.
        }
        if (this.requests[kind] === request) {
            delete this.requests[kind];
            window.clearTimeout(request.timer);
            apply(result);
        }
    };

    /** Прерывает чтение обоих ответов перед выгрузкой карты. */
    UsrCartographyMapData.prototype.usrDestroy = function() {
        this.usrCancel("area");
        this.usrCancel("route");
    };

    return UsrCartographyMapData;
});
