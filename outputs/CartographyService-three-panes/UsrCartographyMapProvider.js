/* Панель использует модель и картографический сервис установленной версии BPMSoft. */
define("UsrCartographyMapProvider", ["MapsUtilities"], function(MapsUtilities) {
    "use strict";

    /**
     * Загружает класс карты через глобальный загрузчик AMD при показе панели.
     * @param {string} name Имя базового модуля или модуля выбранного провайдера BPMSoft.
     * @returns {Promise<Function>} Класс карты из загруженного модуля.
     */
    function usrLoadMapClass(name) {
        return new Promise(function(resolve, reject) {
            const loadModule = window.requirejs || window.require;
            loadModule([name], resolve, function() {
                reject("module");
            });
        });
    }

    /**
     * Получает конфигурацию выбранного сервиса тем же способом, что и AccountSectionV2.
     * @returns {Promise<Object>} Проверенная конфигурация провайдера с необязательным полем mapsModuleName.
     */
    function usrGetMapsProviderConfig() {
        return MapsUtilities.getMapsProviderConfigAsync().then(function(config) {
            const valid = config && (config.isValid == null ?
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
        const provider = this;
        return usrGetMapsProviderConfig().then(function(config) {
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
        const provider = this;
        const name = config.mapsModuleName == null ? "OsmMapsModule" : config.mapsModuleName;
        return usrLoadMapClass("BaseMapsModule").then(function() {
            if (!provider.destroyed) {
                return usrLoadMapClass(name);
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
        const module = this.module = Ext.create(MapModule, { mapsProviderConfig: config });
        module.mapContainerId = "UsrCartographyCanvas-" + BPMSoft.generateGUID();
        // Ошибку покажет панель. После ухода из раздела не трогаем общую маску и закрытую модель.
        module.renderErrorMessageIntoMap = BPMSoft.emptyFn;
        this.leaflet = module.L;
        const modelConfig = module.generateViewModel();
        modelConfig.methods.reverseGeocoding = BPMSoft.emptyFn;
        this.model = Ext.create("BPMSoft.BaseViewModel", modelConfig);
        return module.validateTileUrlAsync(this.model).catch(function() {
            return Promise.reject("tiles");
        });
    };

    /**
     * Создаёт подложку штатным методом без адресных маркеров и запоминает слой для событий загрузки.
     * @param {HTMLElement} canvas Видимый пустой узел для карты в правой панели.
     * @param {number[]} center Начальные широта и долгота в градусах.
     * @returns {Object} Экземпляр LeafletMap, созданный моделью BPMSoft.
     */
    UsrCartographyMapProvider.prototype.usrRender = function(canvas, center) {
        const model = this.model;
        canvas.id = model.get("MapContainerId");
        model.set("IsRendered", true);
        model.renderMap(null, center);
        const map = model.get("LeafletMap");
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
            const map = this.model.get("LeafletMap");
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
