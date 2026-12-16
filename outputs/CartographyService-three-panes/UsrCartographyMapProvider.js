/* Адаптер системных настроек и справочника картографических сервисов BPMSoft. */
define("UsrCartographyMapProvider", ["require"], function(require) {
    "use strict";

    // Сверить псевдонимы со штатной картой конкретной сборки, если она загружает Leaflet по требованию.
    var leafletModules = ["leaflet", "css!leaflet"];

    /**
     * Читает настройку с правами текущего пользователя.
     * @param {string} code Код системной настройки BPMSoft.
     * @returns {Promise} Значение настройки или объект справочника с полем value.
     */
    function usrReadSetting(code) {
        return new Promise(function(resolve) {
            window.BPMSoft.SysSettings.querySysSettingsItem(code, resolve);
        });
    }

    /**
     * Запрашивает только выбранную запись «Библиотеки картографических сервисов».
     * @param {Object|string} setting Ссылка с полем value или идентификатор записи.
     * @returns {Promise} Значения полей записи, включая шаблон URL тайлов.
     */
    function usrReadLibrary(setting) {
        return new Promise(function(resolve, reject) {
            var id = setting && (setting.value || setting);
            if (typeof id !== "string" || !id) {
                reject("provider");
                return;
            }
            var query = window.Ext.create("BPMSoft.EntitySchemaQuery", {
                rootSchemaName: "SysCartographicServicesLibrary",
                allColumns: true
            });
            query.getEntity(id, function(result) {
                var row = result && result.success && result.entity;
                if (row && row.values) {
                    resolve(row.values);
                } else {
                    reject("library");
                }
            }, query);
        });
    }

    /**
     * Находит URL тайлов по назначению поля и проверяет адрес до чтения ключа.
     * @param {Object} values Поля выбранного сервиса с URL тайлов и геокодера.
     * @returns {string|null} Шаблон для EPSG:3857 либо null для неподдерживаемого сервиса.
     */
    function usrGetTileTemplate(values) {
        var names = Object.keys(values);
        for (var i = 0; i < names.length; i++) {
            var value = values[names[i]];
            if (!/tile|url/i.test(names[i]) || typeof value !== "string" ||
                    !/^https:\/\/tiles\.api-maps\.yandex\.ru\/v1\/tiles\/?(\?|$)/i.test(value)) {
                continue;
            }
            var url = new URL(value);
            var lang = url.searchParams.get("lang");
            // Не переносим из справочника пример координат, старый ключ или произвольные параметры.
            return url.origin + url.pathname + "?x={x}&y={y}&z={z}&l=map&projection=web_mercator&lang=" +
                (/^[a-z]{2}_[A-Z]{2}$/.test(lang) ? lang : "ru_RU") + "&apikey={tilesKey}";
        }
        return null;
    }

    /**
     * Переиспользует Leaflet платформы либо запрашивает его через загрузчик BPMSoft.
     * @returns {Promise} Пространство имён Leaflet с фабриками карты и слоёв.
     */
    function usrLoadLeaflet() {
        return new Promise(function(resolve, reject) {
            if (window.L && window.L.map) {
                resolve(window.L);
                return;
            }
            require(leafletModules, function(leaflet) {
                var library = leaflet && leaflet.map ? leaflet : window.L;
                if (library && library.map) {
                    resolve(library);
                } else {
                    reject("leaflet");
                }
            }, function() {
                reject("leaflet");
            });
        });
    }

    /**
     * Создаёт подложку выбранного сервиса, не запрашивая геокодер и маршрутизацию.
     * @param {string|null} template Проверенный шаблон адреса тайлов с параметром tilesKey.
     * @returns {Promise} Объект с библиотекой leaflet и отдельным слоем tiles для одной карты.
     */
    function usrCreateLayer(template) {
        if (!template) {
            return Promise.reject("provider");
        }
        return Promise.all([usrLoadLeaflet(), usrReadSetting("YandexMapsTilesApiKey")]).then(function(data) {
            var leaflet = data[0];
            var key = data[1];
            if (typeof key !== "string" || !key.trim() || /^\*+$/.test(key.trim())) {
                return Promise.reject("key");
            }
            return {
                leaflet: leaflet,
                tiles: leaflet.tileLayer(template, {
                    tilesKey: encodeURIComponent(key.trim()),
                    maxZoom: 20,
                    attribution: '<a href="https://yandex.ru/legal/maps_termsofuse/" target="_blank" ' +
                        'rel="noopener noreferrer">© Яндекс</a>'
                })
            };
        });
    }

    /**
     * Загружает параметры карты из текущего сеанса BPMSoft.
     * @param {Function} usrIsCurrent Проверка актуальности загрузки перед следующим обращением к платформе.
     * @returns {Promise} Библиотека leaflet и слой tiles без привязки к DOM либо false после отмены.
     */
    function usrLoad(usrIsCurrent) {
        return usrReadSetting("DefaultCartographicServicesLibrary")
            .then(function(setting) {
                return usrIsCurrent() && usrReadLibrary(setting);
            })
            .then(function(values) {
                return usrIsCurrent() && usrCreateLayer(usrGetTileTemplate(values));
            });
    }

    return { usrLoad: usrLoad };
});
