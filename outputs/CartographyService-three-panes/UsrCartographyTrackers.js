define("UsrCartographyTrackers", [], function() {
    "use strict";

    /**
     * @typedef {Object} UsrTracker
     * @property {string} id Короткий код на карте.
     * @property {string} name Название объекта.
     * @property {number} lat Широта в градусах.
     * @property {number} lng Долгота в градусах.
     * @property {string} status Состояние moving, stopped или offline.
     * @property {number} [speed] Скорость в км/ч.
     * @property {string} updatedAt Время последнего сообщения для показа в карточке.
     * @property {Object} [route] Пройденный путь с подписями start, finish и точками points (lat, lng в градусах).
     * @property {boolean} [hasRoute] Запрашивать маршрут по id при выборе трекера без готового пути.
     */

    /**
     * Возвращает демонстрационные позиции по Москве. Путь курьера загружается при выборе.
     * @returns {UsrTracker[]} Трекеры в пути, на стоянке и без связи.
     */
    function usrDemo() {
        return [
            { id: "ТК-01", name: "Фургон", lat: 55.7702, lng: 37.5685, status: "moving", speed: 38, updatedAt: "12:46" },
            { id: "ТК-02", name: "Курьер", lat: 55.7430, lng: 37.6044, status: "stopped", speed: 0, updatedAt: "12:45" },
            { id: "ТК-03", name: "Экипаж", lat: 55.7621, lng: 37.6425, status: "moving", speed: 24, updatedAt: "12:47" },
            { id: "ТК-04", name: "Тягач", lat: 55.7365, lng: 37.6821, status: "offline", updatedAt: "11:32" },
            { id: "ТК-05", name: "Фургон", lat: 55.7843, lng: 37.5848, status: "moving", speed: 32, updatedAt: "12:47" },
            { id: "ТК-06", name: "Курьер", lat: 55.7788, lng: 37.5912, status: "stopped", speed: 0, updatedAt: "12:44" },
            { id: "ТК-07", name: "Экипаж", lat: 55.7986, lng: 37.5364, status: "moving", speed: 45, updatedAt: "12:46" },
            { id: "ТК-08", name: "Грузовик", lat: 55.8061, lng: 37.5153, status: "offline", updatedAt: "10:58" },
            { id: "ТК-09", name: "Микроавтобус", lat: 55.8347, lng: 37.4871, status: "moving", speed: 51, updatedAt: "12:47" },
            { id: "ТК-10", name: "Тягач", lat: 55.8462, lng: 37.5026, status: "stopped", speed: 0, updatedAt: "12:43" },
            { id: "ТК-11", name: "Фургон", lat: 55.8179, lng: 37.5741, status: "moving", speed: 27, updatedAt: "12:45" },
            { id: "ТК-12", name: "Курьер", lat: 55.8245, lng: 37.6382, status: "moving", speed: 16, updatedAt: "12:46" },
            { id: "ТК-13", name: "Экипаж", lat: 55.8193, lng: 37.6427, status: "stopped", speed: 0, updatedAt: "12:47" },
            { id: "ТК-14", name: "Грузовик", lat: 55.8508, lng: 37.6754, status: "offline", updatedAt: "11:17" },
            { id: "ТК-15", name: "Микроавтобус", lat: 55.7902, lng: 37.6793, status: "moving", speed: 36, updatedAt: "12:46" },
            { id: "ТК-16", name: "Курьер", lat: 55.794423, lng: 37.712537, status: "stopped",
                speed: 0, updatedAt: "12:42", hasRoute: true },
            { id: "ТК-17", name: "Фургон", lat: 55.7881, lng: 37.7509, status: "moving", speed: 42, updatedAt: "12:47" },
            { id: "ТК-18", name: "Тягач", lat: 55.8024, lng: 37.7976, status: "moving", speed: 54, updatedAt: "12:45" },
            { id: "ТК-19", name: "Экипаж", lat: 55.7519, lng: 37.8163, status: "offline", updatedAt: "11:51" },
            { id: "ТК-20", name: "Курьер", lat: 55.7476, lng: 37.7861, status: "moving", speed: 19, updatedAt: "12:46" },
            { id: "ТК-21", name: "Грузовик", lat: 55.7184, lng: 37.7327, status: "stopped", speed: 0, updatedAt: "12:44" },
            { id: "ТК-22", name: "Фургон", lat: 55.7081, lng: 37.7659, status: "moving", speed: 39, updatedAt: "12:47" },
            { id: "ТК-23", name: "Микроавтобус", lat: 55.6927, lng: 37.7272, status: "stopped", speed: 0, updatedAt: "12:46" },
            { id: "ТК-24", name: "Тягач", lat: 55.6592, lng: 37.7504, status: "offline", updatedAt: "10:24" },
            { id: "ТК-25", name: "Экипаж", lat: 55.6776, lng: 37.6635, status: "moving", speed: 48, updatedAt: "12:47" },
            { id: "ТК-26", name: "Грузовик", lat: 55.6508, lng: 37.6197, status: "stopped", speed: 0, updatedAt: "12:41" },
            { id: "ТК-27", name: "Курьер", lat: 55.7087, lng: 37.6224, status: "moving", speed: 12, updatedAt: "12:46" },
            { id: "ТК-28", name: "Фургон", lat: 55.6703, lng: 37.5548, status: "moving", speed: 34, updatedAt: "12:45" },
            { id: "ТК-29", name: "Микроавтобус", lat: 55.6918, lng: 37.5341, status: "offline", updatedAt: "11:09" },
            { id: "ТК-30", name: "Экипаж", lat: 55.6771, lng: 37.5059, status: "stopped", speed: 0, updatedAt: "12:43" },
            { id: "ТК-31", name: "Грузовик", lat: 55.7153, lng: 37.4462, status: "moving", speed: 56, updatedAt: "12:47" },
            { id: "ТК-32", name: "Курьер", lat: 55.7394, lng: 37.4928, status: "stopped", speed: 0, updatedAt: "12:46" },
            { id: "ТК-33", name: "Тягач", lat: 55.7561, lng: 37.5356, status: "moving", speed: 23, updatedAt: "12:45" },
            { id: "ТК-34", name: "Фургон", lat: 55.7768, lng: 37.4653, status: "moving", speed: 41, updatedAt: "12:47" }
        ];
    }

    /**
     * Проверяет точку в пределах проекции Web Mercator.
     * @param {Object} point Точка с широтой lat и долготой lng в градусах.
     * @returns {boolean} Можно ли передать точку в Leaflet без сдвига к краю проекции.
     */
    function usrIsPoint(point) {
        return !!point && typeof point.lat === "number" && Math.abs(point.lat) <= 85.05112878 &&
            typeof point.lng === "number" && Math.abs(point.lng) <= 180;
    }

    /**
     * Проверяет все точки трека перед передачей в Leaflet, включая пропуски в массиве.
     * @param {Object[]} points Последовательность точек с широтой lat и долготой lng в градусах.
     * @returns {boolean} Переданы хотя бы две точки и все координаты допустимы.
     */
    function usrIsRoute(points) {
        if (!Array.isArray(points) || points.length < 2) {
            return false;
        }
        for (let i = 0; i < points.length; i++) {
            if (!usrIsPoint(points[i])) {
                return false;
            }
        }
        return true;
    }

    /**
     * Проверяет координаты встроенного трека и совпадение его финиша с текущей позицией.
     * @param {UsrTracker} tracker Объект с необязательным полем route.
     * @returns {boolean} Можно ли показать объект как финиш маршрута.
     */
    function usrHasRoute(tracker) {
        return usrIsRoute(tracker.route && tracker.route.points) && usrMatchesFinish(tracker, tracker.route);
    }

    /**
     * Сравнивает последнюю точку проверенного пути с позицией трекера.
     * @param {UsrTracker} tracker Объект с координатами lat и lng в градусах.
     * @param {Object} route Путь с проверенным массивом points с lat и lng в градусах.
     * @returns {boolean} Обе координаты финиша совпадают с позицией трекера.
     */
    function usrMatchesFinish(tracker, route) {
        const finish = route.points[route.points.length - 1];
        return finish.lat === tracker.lat && finish.lng === tracker.lng;
    }

    /**
     * Создаёт подпись из текста, включая данные из внешних источников.
     * @param {string} tag Имя HTML-элемента.
     * @param {string} text Отображаемый текст.
     * @returns {HTMLElement} Элемент без интерпретации разметки из данных.
     */
    function usrLabel(tag, text) {
        const label = document.createElement(tag);
        label.textContent = text;
        return label;
    }

    /**
     * Выбирает состояние для стилей метки и текста карточки.
     * @param {UsrTracker} tracker Трекер с полем status.
     * @returns {string} Одно из состояний moving, stopped или offline.
     */
    function usrStatus(tracker) {
        return tracker.status === "moving" || tracker.status === "stopped" ? tracker.status : "offline";
    }

    /**
     * Создаёт отдельный узел с последним сообщением для подсказки или закреплённой карточки.
     * @param {UsrTracker} tracker Данные объекта и последней позиции.
     * @param {string} status Проверенное состояние для подписи.
     * @returns {HTMLElement} Сведения о трекере без интерпретации разметки из данных.
     */
    function usrTrackerInfo(tracker, status) {
        const captions = { moving: "В пути", stopped: "Стоянка", offline: "Нет связи" };
        const info = document.createElement("div");
        const speed = status !== "offline" && Number.isFinite(tracker.speed) ? " · " + tracker.speed + " км/ч" : "";
        info.appendChild(usrLabel("strong", tracker.id + " · " + tracker.name));
        info.appendChild(usrLabel("div", captions[status] + speed));
        info.appendChild(usrLabel("small", "Последняя связь · " + (tracker.updatedAt || "—")));
        return info;
    }

    /**
     * Отмечает начало пути без добавления фиктивного трекера в список.
     * @param {Object} leaflet Штатная библиотека Leaflet.
     * @param {Object} route Путь с подписью start и точками points (lat и lng в градусах).
     * @returns {Object} Неинтерактивная метка первой точки.
     */
    function usrRouteStart(leaflet, route) {
        return leaflet.marker(route.points[0], {
            keyboard: false,
            interactive: false,
            icon: leaflet.divIcon({
                className: "usr-map-route-start",
                html: usrLabel("span", route.start || "Старт").outerHTML,
                iconSize: [18, 18]
            })
        });
    }

    /**
     * Создаёт метку трекера с подсказкой. Для трекера с маршрутом карточка доступна на финише.
     * @param {Object} leaflet Штатная библиотека Leaflet.
     * @param {UsrTracker} tracker Данные объекта с проверенными координатами.
     * @param {Object} [node] Узел с признаком доступного пути hasRoute в обзоре или подписью finish на финише.
     * @returns {Object} Маркер Leaflet для обзора или финиша маршрута.
     */
    function usrMarker(leaflet, tracker, node) {
        const finish = node && node.finish;
        const status = usrStatus(tracker);
        const marker = leaflet.marker([tracker.lat, tracker.lng], {
            riseOnHover: true,
            icon: leaflet.divIcon({
                className: "usr-map-marker usr-map-marker--" + status + (finish ? " usr-map-route-finish" : ""),
                html: usrLabel("span", finish || tracker.id).outerHTML,
                iconSize: [22, 22],
                popupAnchor: [0, -10]
            })
        }).bindTooltip(usrTrackerInfo(tracker, status), {
            className: "usr-map-tooltip usr-map-tooltip--" + status,
            pane: "popupPane",
            opacity: 1
        });
        return node && node.hasRoute ? marker : usrBindPopup(marker, tracker);
    }

    /**
     * Привязывает карточку к обычной метке, финишу или трекеру с недоступным маршрутом.
     * @param {Object} marker Маркер Leaflet с позицией трекера.
     * @param {UsrTracker} tracker Данные объекта и последнего сообщения.
     * @returns {Object} Тот же маркер с карточкой.
     */
    function usrBindPopup(marker, tracker) {
        const popup = usrTrackerInfo(tracker, usrStatus(tracker));
        popup.className = "usr-map-info";
        return marker.bindPopup(popup, {
            autoPanPaddingTopLeft: [12, 50],
            autoPanPaddingBottomRight: [46, 18],
            maxWidth: 210
        });
    }

    return {
        usrDemo: usrDemo,
        usrIsPoint: usrIsPoint,
        usrIsRoute: usrIsRoute,
        usrHasRoute: usrHasRoute,
        usrMatchesFinish: usrMatchesFinish,
        usrRouteStart: usrRouteStart,
        usrBindPopup: usrBindPopup,
        usrMarker: usrMarker
    };
});
