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
     */

    /**
     * Возвращает независимый набор демонстрационных данных по Москве.
     * @returns {UsrTracker[]} Четыре трекера с разными состояниями.
     */
    function usrDemo() {
        return [
            { id: "ТК-01", name: "Фургон", lat: 55.7702, lng: 37.5685, status: "moving", speed: 38, updatedAt: "12:46" },
            { id: "ТК-02", name: "Курьер", lat: 55.7430, lng: 37.6044, status: "stopped", speed: 0, updatedAt: "12:45" },
            { id: "ТК-03", name: "Экипаж", lat: 55.7621, lng: 37.6425, status: "moving", speed: 24, updatedAt: "12:47" },
            { id: "ТК-04", name: "Тягач", lat: 55.7365, lng: 37.6821, status: "offline", updatedAt: "11:32" }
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
     * Создаёт компактную карточку последнего сообщения.
     * @param {UsrTracker} tracker Данные объекта и последней позиции.
     * @param {string} status Проверенное состояние для подписи.
     * @returns {HTMLElement} Содержимое всплывающего окна Leaflet.
     */
    function usrPopup(tracker, status) {
        const captions = { moving: "В пути", stopped: "Стоянка", offline: "Нет связи" };
        const popup = document.createElement("div");
        const speed = status !== "offline" && Number.isFinite(tracker.speed) ? " · " + tracker.speed + " км/ч" : "";
        popup.className = "usr-map-info";
        popup.appendChild(usrLabel("strong", tracker.id + " · " + tracker.name));
        popup.appendChild(usrLabel("div", captions[status] + speed));
        popup.appendChild(usrLabel("small", "Последняя связь · " + (tracker.updatedAt || "—")));
        return popup;
    }

    /**
     * Привязывает центр цветной точки к координатам объекта, текст размещает справа.
     * @param {Object} leaflet Штатная библиотека Leaflet.
     * @param {UsrTracker} tracker Данные объекта с проверенными координатами.
     * @returns {Object} Маркер Leaflet с подписью и карточкой.
     */
    function usrMarker(leaflet, tracker) {
        const status = tracker.status === "moving" || tracker.status === "stopped" ? tracker.status : "offline";
        return leaflet.marker([tracker.lat, tracker.lng], {
            title: tracker.id + " · " + tracker.name,
            riseOnHover: true,
            icon: leaflet.divIcon({
                className: "usr-map-marker usr-map-marker--" + status,
                html: usrLabel("span", tracker.id).outerHTML,
                iconSize: [22, 22],
                popupAnchor: [0, -10]
            })
        }).bindPopup(usrPopup(tracker, status), {
            autoPanPaddingTopLeft: [12, 50],
            autoPanPaddingBottomRight: [46, 18],
            maxWidth: 210
        });
    }

    return { usrDemo: usrDemo, usrIsPoint: usrIsPoint, usrMarker: usrMarker };
});
