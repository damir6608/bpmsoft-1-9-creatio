/* Панель использует модель и картографический сервис установленной версии BPMSoft. */
define("UsrCartographyMapProvider", ["require"], function(require) {
    "use strict";

    /**
     * Загружает зависимость карты отдельно от реестра.
     * @param {string} name Имя модуля конфигурации BPMSoft.
     * @returns {Promise} Экспорт AMD-модуля либо ошибка загрузки.
     */
    function usrRequire(name) {
        return new Promise(function(resolve, reject) {
            require([name], resolve, function() {
                reject("module");
            });
        });
    }

    /**
     * Получает конфигурацию выбранного сервиса тем же способом, что и AccountSectionV2.
     * @param {Object} MapsUtilities Штатный AMD-модуль работы с картами.
     * @returns {Promise} Проверенная конфигурация провайдера с необязательным полем mapsModuleName.
     */
    function usrGetMapsProviderConfig(MapsUtilities) {
        return MapsUtilities.getMapsProviderAsync().then(function(config) {
            var valid = config && (config.isValid == null ?
                BPMSoft.MapsUtilities.validateMapsProviderConfig(config) : config.isValid);
            return valid ? config : Promise.reject("provider");
        }, function() {
            return Promise.reject("provider");
        });
    }

    /**
     * Управляет штатным модулем и моделью одной встроенной карты.
     * @constructor
     */
    function UsrCartographyMapProvider() {
        this.destroyed = false;
    }

    /**
     * Получает конфигурацию при открытии видимой панели или явном повторе загрузки.
     * @returns {Promise} Готовность штатной модели к показу карты.
     */
    UsrCartographyMapProvider.prototype.usrLoad = function() {
        var provider = this;
        return usrRequire("MapsUtilities").then(function(utilities) {
            if (!provider.destroyed) {
                return usrGetMapsProviderConfig(utilities);
            }
        }).then(function(config) {
            if (!provider.destroyed) {
                return provider.usrLoadModule(config);
            }
        });
    };

    /**
     * Загружает базовый класс до его наследника, выбирая имя модуля как в MapsUtilities.open.
     * @param {Object} config Конфигурация сервиса с необязательным именем модуля mapsModuleName.
     * @returns {Promise} Завершение подготовки карты или отмены при закрытии панели.
     */
    UsrCartographyMapProvider.prototype.usrLoadModule = function(config) {
        var provider = this;
        var name = config.mapsModuleName == null ? "OsmMapsModule" : config.mapsModuleName;
        return usrRequire("BaseMapsModule").then(function() {
            if (!provider.destroyed) {
                return usrRequire(name);
            }
        }).then(function(MapModule) {
            if (!provider.destroyed) {
                return provider.usrPrepare(MapModule, config);
            }
        });
    };

    /**
     * Создаёт модель штатной карты для отдельного контейнера без диалога и поиска адресов.
     * @param {Function} MapModule Класс выбранного картографического модуля BPMSoft.
     * @param {Object} config Проверенная конфигурация провайдера из MapsUtilities.
     * @returns {Promise} Результат штатной проверки доступности подложки.
     */
    UsrCartographyMapProvider.prototype.usrPrepare = function(MapModule, config) {
        var module = this.module = Ext.create(MapModule, { mapsProviderConfig: config });
        module.mapContainerId = "UsrCartographyCanvas-" + BPMSoft.generateGUID();
        // Ошибку покажет панель. После ухода из раздела не трогаем общую маску и закрытую модель.
        module.renderErrorMessageIntoMap = BPMSoft.emptyFn;
        this.leaflet = module.L;
        var modelConfig = module.generateViewModel();
        modelConfig.methods.reverseGeocoding = BPMSoft.emptyFn;
        this.model = Ext.create("BPMSoft.BaseViewModel", modelConfig);
        return module.validateTileUrlAsync(this.model).catch(function() {
            return Promise.reject("tiles");
        });
    };

    /**
     * Создаёт подложку штатным методом без адресных маркеров и запоминает слой для событий загрузки.
     * @param {HTMLElement} canvas Видимый пустой узел для карты в правой верхней панели.
     * @param {number[]} center Начальные широта и долгота в градусах.
     * @returns {Object} Экземпляр LeafletMap, созданный моделью BPMSoft.
     */
    UsrCartographyMapProvider.prototype.usrRender = function(canvas, center) {
        var model = this.model;
        canvas.id = model.get("MapContainerId");
        model.set("IsRendered", true);
        model.renderMap(null, center);
        var map = model.get("LeafletMap");
        // Ветка со стартовым центром завершается до настройки подписи в BaseMapsModule.
        map.attributionControl.setPrefix("");
        map.eachLayer(this.usrFindTiles, this);
        if (!this.tiles) {
            throw new Error("Карта BPMSoft не содержит слоя тайлов.");
        }
        return map;
    };

    /**
     * Находит подложку среди слоёв, созданных штатным провайдером.
     * @param {Object} layer Слой карты Leaflet.
     */
    UsrCartographyMapProvider.prototype.usrFindTiles = function(layer) {
        if (layer instanceof this.leaflet.TileLayer) {
            this.tiles = layer;
        }
    };

    /** Прекращает подготовку, освобождает карту, модель и модуль текущей панели. */
    UsrCartographyMapProvider.prototype.usrDestroy = function() {
        this.destroyed = true;
        if (this.model) {
            var map = this.model.get("LeafletMap");
            if (map) {
                map.remove();
            }
            this.model.destroy();
            this.model = null;
        }
        if (this.module) {
            this.module.destroy();
            this.module = null;
        }
        this.tiles = this.leaflet = null;
    };

    return UsrCartographyMapProvider;
});
