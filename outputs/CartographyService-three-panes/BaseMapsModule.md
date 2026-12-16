{
  "Version": "1.9.1.2",
  "UId": "8216da03-eae6-4c9c-b39d-96708f861d0c",
  "ManagerName": "ClientUnitSchemaManager",
  "Name": "BaseMapsModule",
  "Caption": "BaseMapsModule",
  "ExtendParent": false,
  "DenyExtending": false,
  "Description": "",
  "Less": ".map-error-text {\r
\n\tcolor: var(--header-main-color);\r
\n\tfont-size: 14px;\r
\n\ttext-align: center;\r
\n}\r
\n\r
\n.maps-header label {\r
\n\tpadding: 0;\r
\n}\r
\n\r
\n.maps-header .close-btn-user-class {\r
\n\ttop: 0;\r
\n\tposition: relative;\r
\n}\r
\n\r
\n.maps-header .close-btn-user-class span {\r
\n\twidth: 24px;\r
\n\theight: 24px;\r
\n}\r
\n\r
\n.maps-wrap-class {\r
\n\tmargin-top: 20px;\r
\n}\r
\n\r
\n.maps-user-class .maps-container-class {\r
\n\theight: 400px;\r
\n\twidth: 100%;\r
\n}\r
\n\r
\n.close-btn-user-class {\r
\n\tposition: absolute;\r
\n\tright: 0px;\r
\n\ttop: 12px;\r
\n}\r
\n\r
\n.head-label-user-class {\r
\n\tdisplay: block;\r
\n\tfont-family: 'Fact VF';\r
\n\tfont-style: normal;\r
\n\tfont-weight: 400;\r
\n\tfont-size: 20px;\r
\n\tline-height: 28px;\r
\n\tletter-spacing: -0.02em;\r
\n\tcolor: var(--header-caption-main-color);\r
\n\tmargin-bottom: 24px;\r
\n}\r
\n\r
\n.maps-user-class .leaflet-popup-content {\r
\n\twidth: 400px !important;\r
\n}\r
\n\r
\n.leaflet-popup-content-body {\r
\n\tposition: relative;\r
\n\twidth: 100%;\r
\n\theight: 100%;\r
\n\tdisplay: inline-block;\r
\n}\r
\n\r
\n.leaflet-popup-content-image-container {\r
\n\twidth: 40%;\r
\n\tposition: relative;\r
\n\tfloat: left;\r
\n\theight: 100%;\r
\n\tmargin-right: 10px;\r
\n}\r
\n\r
\n.leaflet-popup-content-image {\r
\n\tposition: relative;\r
\n\tmax-width: 100%;\r
\n\tmax-height: 100%;\r
\n}\r
\n\r
\n.leaflet-popup-content-text {\r
\n\tposition: relative;\r
\n\theight: 100%;\r
\n\ttop: 0px;\r
\n}\r
\n\r
\n.leaflet-popup-content-price {\r
\n\tposition: relative;\r
\n\tpadding-top: 5px;\r
\n\tpadding-left: 5px;\r
\n\tfont-size: 14pt;\r
\n\tfont-weight: bold;\r
\n}\r
\n\r
\n.leaflet-popup-content-name {\r
\n\tposition: relative;\r
\n\tfont-size: 10pt;\r
\n\tpadding-top: 5px;\r
\n\tpadding-left: 5px;\r
\n}\r
\n\r
\n.leaflet-popup {\r
\n\tborder-top: 3px solid;\r
\n\tborder-top-color: #64B8DF;\r
\n}\r
\n\r
\n.leaflet-popup-content-wrapper {\r
\n\tborder-radius: 0px !important;\r
\n}\r
\n\r
\n.leaflet-bar a:first-child {\r
\n\tborder-top-left-radius: 0px !important;\r
\n\tborder-top-right-radius: 0px !important;\r
\n\tborder-top: none;\r
\n}\r
\n\r
\n.leaflet-bar a:last-child {\r
\n\tborder-bottom-left-radius: 0px !important;\r
\n\tborder-bottom-right-radius: 0px !important;\r
\n\tborder-bottom: none;\r
\n}\r
\n\r
\n.map-modal {\r
\n\tpadding: 24px;\r
\n\t.maps-class {\r
\n\t\twidth: 100%;\r
\n\t\theight: 100%;\r
\n\t}\r
\n\t.maps-container-class {\r
\n\t\twidth: 100%;\r
\n\t\theight: calc(~\"100% - 55px\");\r
\n\t}\r
\n\t.ts-modalbox-innerbox {\r
\n\t\twidth: 100%;\r
\n\t\theight: 100%;\r
\n\t}\r
\n\t.close-btn-user-class {\r
\n\t\tposition: absolute;\r
\n\t\tright: 24px;\r
\n\t\ttop: 24px;\r
\n\t}\r
\n}\r
\n",
  "Js": "define(\"BaseMapsModule\", [\"BaseMapsModuleResources\", \"ModalBox\", \"MapsHelper\",\r
\n\"BaseSchemaModuleV2\", \"Leaflet\", \"css!Leaflet\", \"css!BaseMapsModule\"],\r
\nfunction(resources, ModalBox, MapsHelper) {\r
\n/**\r
\n * @class BPMSoft.configuration.BaseMapsModule.\r
\n * ##### MapsModule ############ ### ######## ###### #### OpenStreetMap.\r
\n */\r
\nExt.define(\"BPMSoft.configuration.BaseMapsModule\", {\r
\n    alternateClassName: \"BPMSoft.BaseMapsModule\",\r
\n    extend: \"BPMSoft.BaseModule\",\r
\n\r
\n    /**\r
\n     * Flag responsible that has already error message set into map. \r
\n     * it is needed in order not to perform DOM operations such as get element and update element.\r
\n     */\r
\n    errorMessageHasAlreadySetIntoMap: false,\r
\n\r
\n    /**\r
\n     * Map container unique identifier.\r
\n     * @type {String}.\r
\n     */\r
\n    mapContainerId: \"maps-container-\" + BPMSoft.generateGUID(),\r
\n\r
\n    /**\r
\n     * ###### ### ###### # Leaflet. ## ######### window.L.\r
\n     * @type {Object}\r
\n     */\r
\n    L: window.L,\r
\n\r
\n    /**\r
\n     * Maps provider config.\r
\n     * @type {Object}\r
\n     */\r
\n    mapsProviderConfig: {},\r
\n\r
\n    /**\r
\n     * @return {String} Map attribution string.\r
\n     */\r
\n    getMapAttribution: BPMSoft.abstractFn,\r
\n\r
\n    /**\r
\n     * @param {Array|String} address Address.\r
\n     * @returns {URLSearchParams} Nominatim reauest params.\r
\n     */\r
\n    getNominatimRequestParams: BPMSoft.abstractFn,\r
\n\r
\n    /**\r
\n     * @param {Object} mapsProviderConfig Map provider config. \r
\n     */\r
\n    constructor: function(config) {\r
\n        this.callParent(arguments);\r
\n    },\r
\n\r
\n    /**\r
\n     * Initialize module.\r
\n     */\r
\n    init: async function() {\r
\n        var mapData = this.sandbox.publish(\"GetMapsConfig\", null, [this.sandbox.id]);\r
\n        var viewModel = this.Ext.create(\"BPMSoft.BaseViewModel\", this.generateViewModel());\r
\n        viewModel.setLocationDebounce = BPMSoft.debounce(viewModel.setLocation, 200);\r
\n\r
\n        if (mapData) {\r
\n            viewModel.set(\"IsModalBox\", mapData.isModalBox);\r
\n            viewModel.set(\"RenderTo\", mapData.renderTo);\r
\n\r
\n            this.validateMapsProviderConfig(this.mapsProviderConfig, viewModel);\r
\n            await this.validateTileUrlAsync(viewModel);\r
\n\r
\n            viewModel.setLocationDebounce(mapData);\r
\n        }\r
\n\r
\n        this.subscribeSandboxEvents.call(viewModel);\r
\n    },\r
\n\r
\n    /**\r
\n     * Subscribes on sandbox events.\r
\n     */\r
\n    subscribeSandboxEvents: function() {\r
\n        this.sandbox.subscribe(\"SetMapsConfig\", function(mapData) {\r
\n            this.set(\"Markers\", []);\r
\n            if (mapData.normalizeSizeMap) {\r
\n                this.normalizeSizeMap();\r
\n            } else {\r
\n                this.setLocationDebounce(mapData);\r
\n            }\r
\n        }, this, [this.sandbox.id]);\r
\n\r
\n        this.sandbox.subscribe(\"ReRenderMap\", function() {\r
\n            var mapData = this.sandbox.publish(\"GetMapsConfig\", null, [this.sandbox.id]);\r
\n            this.setLocation(mapData);\r
\n        }, this, [this.sandbox.id]);\r
\n    },\r
\n\r
\n    validateMapsProviderConfig: function(mapsProviderConfig, viewModel) {\r
\n        if (!mapsProviderConfig || mapsProviderConfig.isValid === false) {\r
\n            let errorMessage;\r
\n\r
\n            if (!mapsProviderConfig?.mapsProviderId) {\r
\n                errorMessage = resources.localizableStrings.MapServiceIsNotSetup;\r
\n            } else if (mapsProviderConfig.useApiKey \r
\n                && (mapsProviderConfig.mapsModuleName == 'RuMapsModule' && !mapsProviderConfig.ruMapCartographicServiceKey\r
\n                    || mapsProviderConfig.mapsModuleName == 'YandexMapsModule' && (!mapsProviderConfig.yandexMapsTilesApiKey || !mapsProviderConfig.yandexMapsJavaScriptApiGeocoderKey)\r
\n                )) {\r
\n                errorMessage = resources.localizableStrings.ApiKeyIsEmpty;\r
\n            } else {\r
\n                errorMessage = resources.localizableStrings.WrongMapsProviderConfiguration;\r
\n            }\r
\n\r
\n            this.renderErrorMessageIntoMap(viewModel, errorMessage, viewModel.$MapContainerId);\r
\n            throw new Error(errorMessage);\r
\n        } else if (!mapsProviderConfig.isValid) {\r
\n            mapsProviderConfig.isValid = \r
\n                BPMSoft.MapsUtilities.validateMapsProviderConfig(mapsProviderConfig);\r
\n\r
\n            this.validateMapsProviderConfig(mapsProviderConfig);\r
\n        }\r
\n    },\r
\n\r
\n    /**\r
\n     * Checks tile url availability and render error into map container.\r
\n     * @param {Object} viewModel View model.\r
\n     */\r
\n    validateTileUrlAsync: async function(viewModel) {\r
\n        let mapsProviderConfig = this.mapsProviderConfig;\r
\n        \r
\n        let moscowCoordinates = {\r
\n            z: 18,\r
\n            x: 158464,\r
\n            y: 81953\r
\n        };\r
\n        \r
\n        let tileUrl = \r
\n            mapsProviderConfig.urlForGettingTiles\r
\n                .replace(\"//{s}\", \"https://a\")\r
\n                .replace(\"{z}\", moscowCoordinates.z)\r
\n                .replace(\"{x}\", moscowCoordinates.x)\r
\n                .replace(\"{y}\", moscowCoordinates.y);\r
\n\r
\n        if (mapsProviderConfig.useApiKey && mapsProviderConfig.mapsModuleName == 'YandexMapsModule') {\r
\n            tileUrl = tileUrl.replace(\"{0}\", mapsProviderConfig.yandexMapsTilesApiKey);\r
\n        }\r
\n        else if (mapsProviderConfig.useApiKey && mapsProviderConfig.mapsModuleName == 'RuMapsModule') {\r
\n            tileUrl = tileUrl.replace(\"{0}\", mapsProviderConfig.ruMapCartographicServiceKey);\r
\n        }\r
\n\r
\n        await fetch(tileUrl, {\r
\n            method: 'GET'\r
\n        })\r
\n        .catch((error) => {\r
\n            if (!error?.status && error.status !== 200) {\r
\n                let errorMessage = this.getMapsRequestErrorMessage(error);\r
\n                this.renderErrorMessageIntoMap(viewModel, errorMessage, viewModel.$MapContainerId);\r
\n    \r
\n                throw new Error(errorMessage);\r
\n            }\r
\n        });\r
\n    },\r
\n\r
\n    /**\r
\n     * Validates search url params.\r
\n     * @param {Object} params.\r
\n     * @returns {Boolean} Valid or invalid.\r
\n     */\r
\n    isSearchParamsValid: function(params) {\r
\n        let paramsKeys = BPMSoft.keys(params);\r
\n        return !BPMSoft.isEmpty(paramsKeys);\r
\n    },\r
\n\r
\n    /**\r
\n     * Render error message into view model of map.\r
\n     * @param {Object} viewModel View model.\r
\n     * @param {String} errorMessage Error message.\r
\n     * @param {String} mapsContainerId Maps container Id.\r
\n     */\r
\n    renderErrorMessageIntoMap: function(viewModel, errorMessage, mapsContainerId) {\r
\n        if (viewModel) {\r
\n            this.finallyRender(viewModel);\r
\n        }\r
\n\r
\n        this.setErrorMessageIntoMap(errorMessage, mapsContainerId);\r
\n        MapsHelper.hideMask();\r
\n    },\r
\n\r
\n    /**\r
\n     * @param {String} errorMessage Error message.\r
\n     * @returns {Object} Error text component.\r
\n     */\r
\n    getErrorTextComponent: function(errorMessage) {\r
\n        return `<p class=\"map-error-text\">${errorMessage}</p>`;\r
\n    },\r
\n\r
\n    /**\r
\n     * Sets error message into map container.\r
\n     * @param {String} errorMessage Error message.\r
\n     * @param {String} mapContainerId Id of map container, which will be used for\r
\n     * setting error message to itself.\r
\n     */\r
\n    setErrorMessageIntoMap: function(errorMessage, mapContainerId) {\r
\n        if (this.errorMessageHasAlreadySetIntoMap) {\r
\n            return;\r
\n        }\r
\n\r
\n        let mapContainer = Ext.get(mapContainerId);\r
\n\r
\n        if (mapContainer) {\r
\n            mapContainer.addCls('maps-container-class_has-error');\r
\n\r
\n            let errorTextComponent = this.getErrorTextComponent(errorMessage);\r
\n    \r
\n            mapContainer.update(errorTextComponent);\r
\n\r
\n            this.errorMessageHasAlreadySetIntoMap = true;\r
\n        }\r
\n    },\r
\n\r
\n    /**\r
\n     * @param {Object} error Error.\r
\n     * @returns {String} Maps request error message.\r
\n     */\r
\n    getMapsRequestErrorMessage: function(error) {\r
\n        let errorMessage = \r
\n                    resources.localizableStrings.ErrorWhileRequestingMapService;\r
\n\r
\n        let code = error?.status;\r
\n\r
\n        if (code) {\r
\n            let codeCaption = \r
\n                resources.localizableStrings.CodeCaption;\r
\n\r
\n                errorMessage += ` - ${codeCaption} ${code}`;\r
\n        }\r
\n\r
\n        return errorMessage;\r
\n    },\r
\n\r
\n    /**\r
\n     * Handle success response of nominatim request handler.\r
\n     * @param {Object} options Nominatim request options.\r
\n     * @param {Object} jsonData Response.\r
\n     */\r
\n    successNominatimRequestHandler: function(options, jsonData) {\r
\n        options.success(jsonData);\r
\n    },\r
\n\r
\n    /**\r
\n     * Обработка успешного ответа обработчика запроса обратного геокодирования.\r
\n     * @param {Object} options Параметры запроса.\r
\n     * @param {Object} jsonData Ответ.\r
\n     */\r
\n    successReverseGeocodingRequestHandler: function(options, jsonData) {\r
\n        options.success(jsonData);\r
\n    },\r
\n\r
\n    /**\r
\n     * Generates view for maps module.\r
\n     * @param {Object} renderTo Render container.\r
\n     * @return {Object} View.\r
\n     */\r
\n    generateView: function(renderTo) {\r
\n        var view = {\r
\n            renderTo: renderTo,\r
\n            id: \"maps\",\r
\n            selectors: {\r
\n                wrapEl: \"#maps\"\r
\n            },\r
\n            classes: {\r
\n                wrapClassName: [\"maps-class\"]\r
\n            },\r
\n            items: [\r
\n                this.generateHeaderContainer(),\r
\n                {\r
\n                    className: \"BPMSoft.Container\",\r
\n                    id: this.mapContainerId,\r
\n                    selectors: {wrapEl: \"#\" + this.mapContainerId},\r
\n                    classes: {wrapClassName: [\"maps-container-class\"]},\r
\n                    items: []\r
\n                }\r
\n            ]\r
\n        };\r
\n        return view;\r
\n    },\r
\n\r
\n    generateHeaderContainer: function() {\r
\n        var container={\r
\n            id: \"maps-header\",\r
\n            className: \"BPMSoft.Container\",\r
\n            selectors: {\r
\n                wrapEl: \"#maps-header\"\r
\n            },\r
\n            classes: {\r
\n                wrapClassName: [\"maps-header\"]\r
\n            },\r
\n            items: [\r
\n                {\r
\n                    className: \"BPMSoft.Label\",\r
\n                    caption: {bindTo: \"HeadMessage\"},\r
\n                    labelClass: \"head-label-user-class\",\r
\n                    visible: {bindTo: \"IsModalBox\"}\r
\n                },\r
\n                {\r
\n                    className: \"BPMSoft.Button\",\r
\n                    imageConfig: resources.localizableImages.CloseIcon,\r
\n                    style: BPMSoft.controls.ButtonEnums.style.TRANSPARENT,\r
\n                    classes: {wrapperClass: \"close-btn-user-class\"},\r
\n                    click: {bindTo: \"onClickCloseMap\"},\r
\n                    visible: {bindTo: \"IsModalBox\"}\r
\n                }\r
\n            ]\r
\n        };\r
\n        return container;\r
\n    },\r
\n\r
\n    /**\r
\n     * Generates map view model.\r
\n     * @return {Object} Map view model.\r
\n     */\r
\n    generateViewModel: function() {\r
\n        var finallyRender = this.finallyRender;\r
\n        var viewModel = {\r
\n            values: {\r
\n                /**\r
\n                 * ######## #####, ### ########### # ###### ###### #### #####.\r
\n                 * @type {String}.\r
\n                 */\r
\n                MapAttribution: this.getMapAttribution(),\r
\n                /**\r
\n                 * Maps provider config.\r
\n                 * @type {String}.\r
\n                 */\r
\n                MapsProviderConfig: this.mapsProviderConfig,\r
\n                /**\r
\n                 * #######, ########## ######### ######.\r
\n                 * @type {Boolean}.\r
\n                 */\r
\n                IsRendered: false,\r
\n                /**\r
\n                 * #######, ############# ########## ####.\r
\n                 * @type {Boolean}.\r
\n                 */\r
\n                IsModalBox: false,\r
\n                /**\r
\n                 * ###### ######## # ############ ### ########## # ####.\r
\n                 */\r
\n                SaveMapsData: null,\r
\n                /**\r
\n                 * ###### ######## ### ########### ## #####.\r
\n                 * @type {Array}.\r
\n                 */\r
\n                MapsData: [],\r
\n                /**\r
\n                 * ###### ######## ### ########### ## #####.\r
\n                 * @type {Array}.\r
\n                 */\r
\n                Markers: [],\r
\n                /**\r
\n                 * ###### ### ######### ######.\r
\n                 * @type {Object}.\r
\n                 */\r
\n                RenderTo: null,\r
\n                /**\r
\n                 * ###### ## ###### Leaflet #####.\r
\n                 * @type {Object}.\r
\n                 */\r
\n                LeafletMap: null,\r
\n                /**\r
\n                 * ###### ## ###### Leaflet ###### ########.\r
\n                 * @type {Object}.\r
\n                 */\r
\n                LeafletGroup: null,\r
\n                /**\r
\n                 * ######## #### ##### ## #########.\r
\n                 * @type {Number}.\r
\n                 */\r
\n                ScaleSize: 13,\r
\n                /**\r
\n                 * ######## ###### ####### ### ########## ###########.\r
\n                 * @type {Number}.\r
\n                 */\r
\n                ShiftLength: 0.00003,\r
\n                /**\r
\n                 * Map container unique identifier.\r
\n                 * @type {String}.\r
\n                 */\r
\n                MapContainerId: this.mapContainerId\r
\n            },\r
\n            methods: {\r
\n                Ext: Ext,\r
\n                BPMSoft: BPMSoft,\r
\n                sandbox: this.sandbox,\r
\n                setLocationDebounce: null,\r
\n                /**\r
\n                 * Module parent scope.\r
\n                 */\r
\n                parentScope: this,\r
\n\r
\n                /**\r
\n                 * ############ ############# ###### ####.\r
\n                 * @param viewModel ######## ###### ############# ####.\r
\n                 */\r
\n                finallyRender: finallyRender,\r
\n\r
\n                /**\r
\n                 * @param {Array|String} address Address.\r
\n                 * @returns {URLSearchParams} Nominatim request params.\r
\n                 */\r
\n                getNominatimRequestParams: this.getNominatimRequestParams,\r
\n\r
\n                /**\r
\n\t\t\t\t * @param {Array|String} coordinates Координаты.\r
\n     \t\t\t * @returns {Object} Параметры запроса к геосервису.\r
\n     \t\t\t */\r
\n                getReverseGeocodingRequestParams: this.getReverseGeocodingRequestParams,\r
\n\r
\n                /**\r
\n                 * Handle success response of nominatim request handler.\r
\n                 * @param {Object} options Nominatim request options.\r
\n                 * @param {Object} jsonData Response.\r
\n                 */\r
\n                successNominatimRequestHandler: this.successNominatimRequestHandler,\r
\n\r
\n                /**\r
\n                 * Обработка успешного ответа обработчика запроса обратного геокодирования.\r
\n                 * @param {Object} options Параметры запроса.\r
\n                 * @param {Object} jsonData Ответ.\r
\n                 */\r
\n                successReverseGeocodingRequestHandler: this.successReverseGeocodingRequestHandler,\r
\n\r
\n                /**\r
\n                 * Sets error message into map container.\r
\n                 * @param {String} errorMessage Error message.\r
\n                 */\r
\n                setErrorMessageIntoMap: this.setErrorMessageIntoMap,\r
\n\r
\n                /**\r
\n                 * Validates search url params.\r
\n                 * @param {Object} params.\r
\n                 * @returns {Boolean} Valid or invalid.\r
\n                 */\r
\n                isSearchParamsValid: this.isSearchParamsValid,\r
\n\r
\n                /**\r
\n                 * @param {String} errorMessage Error message.\r
\n                 * @returns {Object} Error text component.\r
\n                 */\r
\n                getErrorTextComponent: this.getErrorTextComponent,\r
\n\r
\n                /**\r
\n                 * @param {Object} error Error.\r
\n                 * @returns {String} Maps request error message.\r
\n                 */\r
\n                getMapsRequestErrorMessage: this.getMapsRequestErrorMessage,\r
\n\r
\n                /**\r
\n                 * ########## ####### ###### #######.\r
\n                 */\r
\n                onClickCloseMap: function() {\r
\n                    ModalBox.close();\r
\n                },\r
\n\r
\n                /**\r
\n                 * ############# ########### ##### ## ###########.\r
\n                 * @param {Array} mapData ####### ###### ### ########### ## #####.\r
\n                 */\r
\n                setLocation: function(mapData) {\r
\n                    var mapsItems = [];\r
\n                    if (this.Ext.isEmpty(mapData)) {\r
\n                        MapsHelper.hideMask();\r
\n                        this.showInformationDialog(resources.localizableStrings.DataWithoutAddresses);\r
\n                        return;\r
\n                    }\r
\n                    BPMSoft.chain(\r
\n                            function(next) {\r
\n                                this.set(\"MapsData\", mapData.mapsData);\r
\n                                if (this.checkMapsData(mapsItems, mapData)) {\r
\n                                    next();\r
\n                                }\r
\n                            },\r
\n                            function(next) {\r
\n                                if (!this.Ext.isEmpty(mapsItems)) {\r
\n                                    if (this.get(\"IsRendered\")) {\r
\n                                        MapsHelper.showMask(true);\r
\n                                    }\r
\n                                    this.getCoordinates(mapsItems, function() {\r
\n                                        var marker = this.get(\"Markers\")[0];\r
\n                                        var gpsData = marker[0];\r
\n                                        var geoObject = {\r
\n                                            lat: gpsData.lat,\r
\n                                            lng: gpsData.lon\r
\n                                        };\r
\n                                        this.sendCoordinates(geoObject);\r
\n                                        next();\r
\n                                    });\r
\n                                } else {\r
\n                                    next();\r
\n                                }\r
\n                            },\r
\n                            function(next) {\r
\n                                this.finallyRender.call(this.parentScope, this);\r
\n                                next();\r
\n                            },\r
\n                            function(next) {\r
\n                                if (mapData.useCurrentUserLocation) {\r
\n                                    var locationView = this.getLocationFromMarkers();\r
\n                                    this.renderMap(next, locationView);\r
\n                                } else {\r
\n                                    this.renderMap(next);\r
\n                                }\r
\n                                MapsHelper.hideMask();\r
\n                                next();\r
\n                            },\r
\n                            function() {\r
\n                                this.saveLocationCoordinates();\r
\n                            },\r
\n                            this);\r
\n                },\r
\n\r
\n                /**\r
\n                 * ######### ###### ### ########### ## ##### ## ############# ######.\r
\n                 * ######### ###### ###### # ############# ########.\r
\n                 * @param {Array} mapsItems ######, ####### ##### ########## ## #####.\r
\n                 * @param {Array} mapData ####### ###### ### ########### ## #####.\r
\n                 * @return {Boolean} ######### ######## ############# ######.\r
\n                 */\r
\n                checkMapsData: function(mapsItems, mapData) {\r
\n                    if (mapData.useDefaultLocation) {\r
\n                        this.finallyRender.call(this.parentScope, this);\r
\n                        this.renderMap(null, [0, 0]);\r
\n                        MapsHelper.hideMask();\r
\n                        return false;\r
\n                    }\r
\n                    BPMSoft.each(mapData.mapsData, function(item) {\r
\n                        if (!this.Ext.isEmpty(item.address) || item.isCoordsItem) {\r
\n                            if (item.gpsN && item.gpsE) {\r
\n                                var geoObject = [\r
\n                                    {\r
\n                                        lat: item.gpsN,\r
\n                                        lon: item.gpsE\r
\n                                    }\r
\n                                ];\r
\n                                geoObject.content = item.content;\r
\n                                geoObject.useDragMarker = item.useDragMarker;\r
\n                                geoObject.markerIcon = item.markerIcon;\r
\n                                this.addMarker(geoObject);\r
\n                            } else {\r
\n                                mapsItems.push(item);\r
\n                            }\r
\n                        }\r
\n                    }, this);\r
\n                    var markers = this.get(\"Markers\") || [];\r
\n                    if (mapsItems.length === 0 && markers.length === 0) {\r
\n                        this.showInformationDialog(resources.localizableStrings.DataWithoutAddresses);\r
\n                        MapsHelper.hideMask();\r
\n                        return false;\r
\n                    }\r
\n                    return true;\r
\n                },\r
\n\r
\n                /**\r
\n                 * ########## ########## ####### #######.\r
\n                 * @return {Array} ########## ####### #######.\r
\n                 */\r
\n                getLocationFromMarkers: function() {\r
\n                    var markers = this.get(\"Markers\");\r
\n                    if (Ext.isEmpty(markers)) {\r
\n                        return [0, 0];\r
\n                    }\r
\n                    var marker = markers[0];\r
\n                    return [marker[0].lat, marker[0].lon];\r
\n                },\r
\n\r
\n                /**\r
\n                 * ######## ########## ## #### #######.\r
\n                 * @param {Array} items ###### ### ########### ## #####.\r
\n                 * @param {Function} callback ####### #### #########.\r
\n                 */\r
\n                getCoordinates: function(items, callback) {\r
\n                    var item = items[0];\r
\n                    this.getGeoObject(item, item.address, function(geoObjects) {\r
\n                        geoObjects.content = item.content;\r
\n                        geoObjects.useDragMarker = item.useDragMarker;\r
\n                        geoObjects.markerIcon = item.markerIcon;\r
\n                        this.addMarker(geoObjects);\r
\n                        items.splice(0, 1);\r
\n                        if (items.length) {\r
\n                            this.getCoordinates(items, callback);\r
\n                        } else {\r
\n                            callback.call(this);\r
\n                        }\r
\n                    });\r
\n                },\r
\n\r
\n                /**\r
\n                 * ######### ###### ### ########### ## #####.\r
\n                 * @param {Array} geoObjects ###### ## ####### # geo #######.\r
\n                 */\r
\n                addMarker: function(geoObjects) {\r
\n                    var markers = this.get(\"Markers\");\r
\n                    if (!this.Ext.isArray(markers)) {\r
\n                        markers = [];\r
\n                    }\r
\n                    if (geoObjects) {\r
\n                        markers.push(geoObjects);\r
\n                    }\r
\n                    this.set(\"Markers\", markers);\r
\n                },\r
\n\r
\n                /**\r
\n                 * ######## ###### ######## #### Leaflet.marker.\r
\n                 * @return {Array} ###### ########.\r
\n                 */\r
\n                getLeafletMarkersArray: function() {\r
\n                    var markerArray = [];\r
\n                    this.get(\"Markers\").forEach(function(item) {\r
\n                        var icon = this.getMarkerIcon(item);\r
\n                        var geoObject = item[0];\r
\n                        var marker = L.marker([geoObject.lat, geoObject.lon], {\r
\n                            icon: icon,\r
\n                            draggable: item.useDragMarker\r
\n                        });\r
\n                        if (item.content) {\r
\n                            marker.bindPopup(item.content);\r
\n                        }\r
\n                        marker.on(\"dragend\", this.processDragEndMarker, this);\r
\n                        markerArray.push(marker);\r
\n                    }, this);\r
\n                    return markerArray;\r
\n                },\r
\n\r
\n                /**\r
\n                 * ############# ####### ####### ##### ############ ###### ########.\r
\n                 * @param {Object} map ###### #####.\r
\n                 * @param {Object} group ###### ###### ########.\r
\n                 */\r
\n                fitBoundsMap: function(map, group) {\r
\n                    map.fitBounds(group.getBounds(), {\r
\n                        paddingTopLeft: [50, 50],\r
\n                        paddingBottomRight: [20, 0]\r
\n                    });\r
\n                },\r
\n\r
\n                /**\r
\n                 * ############## ##### ############ ##### ######## ##########.\r
\n                 */\r
\n                normalizeSizeMap: function() {\r
\n                    var map = this.get(\"LeafletMap\");\r
\n                    var group = this.get(\"LeafletGroup\");\r
\n                    map.invalidateSize({reset: true});\r
\n                    if (!this.Ext.isEmpty(group) && !this.Ext.isEmpty(group.getLayers())) {\r
\n                        this.fitBoundsMap(map, group);\r
\n                    }\r
\n                },\r
\n\r
\n                getTileUrl: function() {\r
\n                    let mapsProviderConfig = this.$MapsProviderConfig;\r
\n                    let mapTileUrl = mapsProviderConfig.urlForGettingTiles;\r
\n\r
\n                    if (mapsProviderConfig.useApiKey && mapsProviderConfig.mapsModuleName == 'YandexMapsModule') {\r
\n                        mapTileUrl = mapTileUrl.replace(\"{0}\", mapsProviderConfig.yandexMapsTilesApiKey);\r
\n                    }\r
\n                    else if (mapsProviderConfig.useApiKey && mapsProviderConfig.mapsModuleName == 'RuMapsModule') {\r
\n                        mapTileUrl = mapTileUrl.replace(\"{0}\", mapsProviderConfig.ruMapCartographicServiceKey);\r
\n                    }\r
\n\r
\n                    return mapTileUrl;\r
\n                },\r
\n\r
\n                /**\r
\n                 * ######### #####.\r
\n                 * @param {Function} callback ####### #### #########.\r
\n                 * @param {Array} locationView ##########.\r
\n                 */\r
\n                renderMap: function(callback, locationView) {\r
\n                    var map = this.get(\"LeafletMap\");\r
\n                    var group = this.get(\"LeafletGroup\");\r
\n                    if (this.Ext.isEmpty(map)) {\r
\n                        map = L.map(this.get(\"MapContainerId\"));\r
\n                        let mapTileUrl = this.getTileUrl();\r
\n                        L.tileLayer(mapTileUrl, {attribution: this.get(\"MapAttribution\")\r
\n                        }).addTo(map);\r
\n                        map.on(\"resize\", this.normalizeSizeMap, this);\r
\n                        map.on('dblclick', function(e) {\r
\n                            this.reverseGeocoding(e.latlng);\r
\n                        }, this);\r
\n                        map.on('mouseover', function(e) {\r
\n                            map.invalidateSize();\r
\n                        }, this);\r
\n                    }\r
\n                    if (!this.Ext.isEmpty(locationView)) {\r
\n                        map.setView(locationView, this.get(\"ScaleSize\"));\r
\n                        this.set(\"LeafletMap\", map);\r
\n                        this.set(\"Markers\", []);\r
\n                        if (!this.Ext.isEmpty(group)) {\r
\n                            group.clearLayers();\r
\n                        }\r
\n                        return;\r
\n                    }\r
\n                    var markerArray = this.getLeafletMarkersArray();\r
\n                    markerArray = this.reorderSimilarMarker(markerArray, this.get(\"ShiftLength\"));\r
\n                    if (!this.Ext.isEmpty(group)) {\r
\n                        group.clearLayers();\r
\n                        group.addLayer(L.featureGroup(markerArray));\r
\n                    } else {\r
\n                        var featureGroup = new L.featureGroup(markerArray);\r
\n                        group = featureGroup.addTo(map);\r
\n                    }\r
\n                    this.fitBoundsMap(map, group);\r
\n                    this.setHeaderCaption();\r
\n                    map.attributionControl.setPrefix('');\r
\n                    this.set(\"LeafletGroup\", group);\r
\n                    this.set(\"LeafletMap\", map);\r
\n                    this.set(\"Markers\", []);\r
\n                    if (this.get(\"IsModalBox\")) {\r
\n                        ModalBox.updateSizeByContent();\r
\n                    }\r
\n                    if (this.Ext.isFunction(callback)) {\r
\n                        callback.call(this);\r
\n                    }\r
\n                },\r
\n\r
\n                /**\r
\n                 * Обратное геокодирование.\r
\n                 * @param {Array|String} coordinates Координаты.\r
\n                 */\r
\n                reverseGeocoding: function(coordinates) {\r
\n                    var options =  this.getReverseGeocodingRequestOptions(coordinates);\r
\n                    this.executeAddressesRequest(options);\r
\n                },\r
\n\r
\n                /**\r
\n                 * ######### ####### # ########### ############ # ##### ## #########.\r
\n                 * @param {Array} inputMarkers ####### ###### ########.\r
\n                 * @param {number} step ######## ####### ########.\r
\n                 * @return {Array} ################## ###### ########.\r
\n                 */\r
\n                reorderSimilarMarker: function(inputMarkers, step) {\r
\n                    var outputMarkers = [];\r
\n                    inputMarkers.forEach(function(item) {\r
\n                        var geoObject = item._latlng;\r
\n                        var lat = geoObject.lat;\r
\n                        var lng = geoObject.lng;\r
\n                        item.delta = 0;\r
\n                        outputMarkers.forEach(function(outItem) {\r
\n                            if ((outItem._latlng.lat === lat) && (outItem._latlng.lng === lng)) {\r
\n                                item.delta = outItem.delta + step;\r
\n                            }\r
\n                        });\r
\n                        outputMarkers.push(item);\r
\n                    });\r
\n                    outputMarkers.forEach(function(item) {\r
\n                        var delta = item.delta;\r
\n                        var latLng = item._latlng;\r
\n                        latLng.lat += delta;\r
\n                        latLng.lng += delta;\r
\n                    });\r
\n                    return outputMarkers;\r
\n                },\r
\n\r
\n                /**\r
\n                 * Returns marker icon params.\r
\n                 * @param {Object} config Map item config.\r
\n                 * @param {Object} config.markerIcon Map item marker icon.\r
\n                 * @return {Object} Marker icon params.\r
\n                 */\r
\n                getMarkerIcon: function(config) {\r
\n                    config = config || {};\r
\n                    var iconUrl = BPMSoft.ImageUrlBuilder.getUrl(config.markerIcon ||\r
\n                            resources.localizableImages.MarkerIcon);\r
\n                    var shadowUrl = BPMSoft.ImageUrlBuilder.getUrl(\r
\n                            resources.localizableImages.MarkerShadow);\r
\n                    return L.icon({\r
\n                        iconUrl: iconUrl,\r
\n                        shadowUrl: shadowUrl,\r
\n                        iconSize: [25, 41],\r
\n                        shadowSize: [41, 41],\r
\n                        iconAnchor: [11, 41],\r
\n                        shadowAnchor: [12, 41],\r
\n                        popupAnchor: [1, -32]\r
\n                    });\r
\n                },\r
\n\r
\n                /**\r
\n                 * ############# ######### ########## ####.\r
\n                 */\r
\n                setHeaderCaption: function() {\r
\n                    var mapsData = this.get(\"MapsData\");\r
\n                    var markers = this.get(\"Markers\");\r
\n                    var addressCount = mapsData.length;\r
\n                    var foundedAddressCount = markers.length;\r
\n                    if (addressCount === foundedAddressCount) {\r
\n                        this.set(\"HeadMessage\", resources.localizableStrings.AddressesFoundFull);\r
\n                    } else {\r
\n                        var message = this.Ext.String.format(resources.localizableStrings.AddressesFoundPartially,\r
\n                                foundedAddressCount, addressCount);\r
\n                        this.set(\"HeadMessage\", message);\r
\n                    }\r
\n                },\r
\n\r
\n                /**\r
\n                 * ########## ########## ############## #######.\r
\n                 * @param {Object} marker ########## # #######.\r
\n                 */\r
\n                processDragEndMarker: function(marker) {\r
\n                    var latLng = marker.target.getLatLng();\r
\n                    this.reverseGeocoding(latLng);\r
\n                },\r
\n\r
\n                /**\r
\n                 * ######## ######### # ########.\r
\n                 * @param {Array} latLng ##########.\r
\n                 */\r
\n                sendCoordinates: function(latLng) {\r
\n                    if (this.Ext.isEmpty(latLng)) {\r
\n                        return;\r
\n                    }\r
\n                    this.sandbox.publish(\"GetCoordinates\", latLng, [this.sandbox.id]);\r
\n                },\r
\n\r
\n                /**\r
\n                 * ######## ########## ## ######### ###### ######### ###### Nominatim.\r
\n                 * @param {Object} mapDataItem ####### ####### ### #####.\r
\n                 * @param {Array|String} address #####.\r
\n                 * @param {Function} callback ####### #### #########.\r
\n                 */\r
\n                getGeoObject: function(mapDataItem, address, callback) {\r
\n                    if (MapsHelper.getIsEmptyAddress(address)) {\r
\n                        MapsHelper.hideMask();\r
\n                        this.showInformationDialog(resources.localizableStrings.AddressesNotFound);\r
\n                    } else {\r
\n                        var options = this.getNominatimRequestOptions(mapDataItem, address, callback);\r
\n                        this.executeCoordinatesRequest(options);\r
\n                    }\r
\n                },\r
\n\r
\n                /**\r
\n                 * Get coordinates from maps provider.\r
\n                 * @param {Object} options Request options.\r
\n                 */\r
\n                executeCoordinatesRequest: function(options) {\r
\n                    if (!this.isSearchParamsValid(options.params)) {\r
\n                        MapsHelper.hideMask();\r
\n                        this.showInformationDialog(resources.localizableStrings.AddressesNotFound);\r
\n\r
\n                        return;\r
\n                    }\r
\n\r
\n                    let params = new URLSearchParams(options.params);\r
\n                    let me = this;\r
\n\r
\n                    fetch(options.url + '?' + params, {\r
\n                        method: 'GET'\r
\n                    })\r
\n                    .then((response) => {\r
\n                        if (!response.ok) {\r
\n                            return Promise.reject(response);\r
\n                        }\r
\n\r
\n                        return response.json();\r
\n                    })\r
\n                    .then((jsonData) => me.successNominatimRequestHandler(options, jsonData))\r
\n                    .catch((error) => options.failure(error));\r
\n                },\r
\n\r
\n                /**\r
\n                 * Получение адресов по координатам от геосервиса.\r
\n                 * @param {Object} options Request options.\r
\n                 */\r
\n                executeAddressesRequest: function(options) {\r
\n                    if (!this.isSearchParamsValid(options.params)) {\r
\n                        MapsHelper.hideMask();\r
\n                        this.showInformationDialog(resources.localizableStrings.AddressesNotFound);\r
\n\r
\n                        return;\r
\n                    }\r
\n\r
\n                    let params = new URLSearchParams(options.params);\r
\n                    let me = this;\r
\n\r
\n                    fetch(options.url + '?' + params, {\r
\n                        method: 'GET'\r
\n                    })\r
\n                    .then((response) => {\r
\n                        if (!response.ok) {\r
\n                            return Promise.reject(response);\r
\n                        }\r
\n\r
\n                        return response.json();\r
\n                    })\r
\n                    .then((jsonData) => me.successReverseGeocodingRequestHandler(options, jsonData))\r
\n                    .catch((error) => options.failure(error));\r
\n                },\r
\n\r
\n                /**\r
\n                 * Processes response from Nominatime geo service.\r
\n                 * @param {Object} response Service response.\r
\n                 * @param {Object} mapDataItem Current map element.\r
\n                 * @param {Function} callback Callback function.\r
\n                 */\r
\n                processNominatimResponse: function(response, mapDataItem, callback) {\r
\n                    if (!this.Ext.isEmpty(response)) {\r
\n                        if (mapDataItem.updateCoordinatesConfig) {\r
\n                            this.addSaveMapsData(mapDataItem, response[0]);\r
\n                        }\r
\n                        callback.call(this, response);\r
\n                    } else {\r
\n                        MapsHelper.hideMask();\r
\n                        this.showInformationDialog(resources.localizableStrings.AddressesNotFound);\r
\n                    }\r
\n                },\r
\n\r
\n                /**\r
\n                 * Обработка ответа обратного геокодирования от геосервиса.\r
\n                 * @param {Object} response Ответ сервиса.\r
\n                 */\r
\n                processReverseGeocodingResponse: function(response) {\r
\n                    if (!this.Ext.isEmpty(response) && !this.Ext.isEmpty(response.City)) {\r
\n                        this.sandbox.publish(\"GetAddressComponents\", response, [this.sandbox.id]);\r
\n                    }\r
\n                },\r
\n\r
\n                /**\r
\n                 * ####### ######### ####### ## ######.\r
\n                 * @param {Array|String} address #####.\r
\n                 * @return {Array} #####.\r
\n                 */\r
\n                addressPop: function(address) {\r
\n                    if (!this.Ext.isArray(address)) {\r
\n                        address = address.split(\", \");\r
\n                    }\r
\n                    address.pop();\r
\n                    return address.join(\", \");\r
\n                },\r
\n\r
\n                /**\r
\n                 * Returns options for building Nominatim service query.\r
\n                 * @param {Object} mapDataItem Curent element for map.\r
\n                 * @param {Array|String} address Address.\r
\n                 * @return {Object} Service request options Nominatim.\r
\n                 */\r
\n                getNominatimRequestOptions: function(mapDataItem, address, callback) {\r
\n                    var me = this;\r
\n                    var url = this.$MapsProviderConfig.urlForGettingAddresses;\r
\n                    var params = this.getNominatimRequestParams(address);\r
\n                    \r
\n                    return {\r
\n                        url: url,\r
\n                        params: params,\r
\n                        failure: function(error) {\r
\n                            let errorMessage = me.getMapsRequestErrorMessage(error);\r
\n                            me.setErrorMessageIntoMap(errorMessage, me.$MapContainerId);\r
\n                        },\r
\n                        success: function(response) {\r
\n                            me.processNominatimResponse(response, mapDataItem, callback);\r
\n                        }\r
\n                    };\r
\n                },\r
\n\r
\n                /**\r
\n                 * Возвращает параметры для построения запроса обратного геокодирования к геосервису.\r
\n                 * @param {Array|String} coordinates Координаты.\r
\n                 */\r
\n                getReverseGeocodingRequestOptions: function(coordinates) {\r
\n                    var me = this;\r
\n                    var url = this.$MapsProviderConfig.urlForGettingReverseGeocoding;\r
\n                    var params = this.getReverseGeocodingRequestParams(coordinates);\r
\n                    \r
\n                    return {\r
\n                        url: url,\r
\n                        params: params,\r
\n                        failure: function(error) {\r
\n                            let errorMessage = me.getMapsRequestErrorMessage(error);\r
\n                            me.setErrorMessageIntoMap(errorMessage, me.$MapContainerId);\r
\n                        },\r
\n                        success: function(response) {\r
\n                            me.processReverseGeocodingResponse(response);\r
\n                        }\r
\n                    };\r
\n                },\r
\n\r
\n                /**\r
\n                 * ######### # ###### ######## # ############ ### ########## # ####.\r
\n                 * @param {Object} mapDataItem ###### ### ###########.\r
\n                 * @param {Object} geoObject ###### # ############\r
\n                 */\r
\n                addSaveMapsData: function(mapDataItem, geoObject) {\r
\n                    if (mapDataItem.gpsN === geoObject.lat && mapDataItem.gpsE === geoObject.lon) {\r
\n                        return;\r
\n                    }\r
\n                    var saveMapsData = this.get(\"SaveMapsData\");\r
\n                    var saveMapItem = {\r
\n                        id: mapDataItem.updateCoordinatesConfig.id,\r
\n                        schemaName: mapDataItem.updateCoordinatesConfig.schemaName,\r
\n                        gpsN: geoObject.lat,\r
\n                        gpsE: geoObject.lon\r
\n                    };\r
\n                    if (!Ext.isArray(saveMapsData)) {\r
\n                        saveMapsData = [];\r
\n                    }\r
\n                    saveMapsData.push(saveMapItem);\r
\n                    this.set(\"SaveMapsData\", saveMapsData);\r
\n                },\r
\n\r
\n                /**\r
\n                 * ######### ########## # ####.\r
\n                 */\r
\n                saveLocationCoordinates: function() {\r
\n                    var items = this.get(\"SaveMapsData\");\r
\n                    if (Ext.isEmpty(items)) {\r
\n                        return;\r
\n                    }\r
\n                    var workspaceBaseUrl = BPMSoft.utils.uri.getConfigurationWebServiceBaseUrl();\r
\n                    var requestUrl = workspaceBaseUrl + \"/rest/MapsService/CacheCoordinates\";\r
\n                    BPMSoft.AjaxProvider.request({\r
\n                        url: requestUrl,\r
\n                        headers: {\r
\n                            \"Accept\": \"application/json\",\r
\n                            \"Content-Type\": \"application/json\"\r
\n                        },\r
\n                        method: \"POST\",\r
\n                        jsonData: {\r
\n                            itemsJSON: Ext.JSON.encode(items)\r
\n                        },\r
\n                        callback: function(request, success) {\r
\n                            if (success) {\r
\n                                this.set(\"SaveMapsData\", []);\r
\n                            }\r
\n                        },\r
\n                        scope: this\r
\n                    });\r
\n                }\r
\n            }\r
\n        };\r
\n        return viewModel;\r
\n    },\r
\n\r
\n    /**\r
\n     * ############ ############# ###### ####.\r
\n     * @param {Object} viewModel ######## ###### ############# ####.\r
\n     */\r
\n    finallyRender: function(viewModel) {\r
\n        if (viewModel.get(\"IsRendered\")) {\r
\n            return;\r
\n        }\r
\n        var renderTo = viewModel.get(\"RenderTo\");\r
\n        if (viewModel.get(\"IsModalBox\")) {\r
\n            var boxSize = {\r
\n                minWidth: 43,\r
\n                maxWidth: 43,\r
\n                minHeight: 58,\r
\n                maxHeight: 58,\r
\n                boxClasses: 'map-modal'\r
\n            };\r
\n            renderTo = ModalBox.show(boxSize);\r
\n        }\r
\n        var view = this.Ext.create(\"BPMSoft.Container\", this.generateView(renderTo));\r
\n        view.bind(viewModel);\r
\n        this.sandbox.publish(\"AfterRenderMap\", null, [this.sandbox.id]);\r
\n        viewModel.set(\"IsRendered\", true);\r
\n    }\r
\n});\r
\nreturn BPMSoft.BaseMapsModule;\r
\n});\r
\n",
  "Ts": "",
  "Scss": "",
  "Html": "",
  "PackageJson": "",
  "AppModule": "",
  "MetaData": "{\r
\n  \"MetaData\": {\r
\n    \"Schema\": {\r
\n      \"ManagerName\": \"ClientUnitSchemaManager\",\r
\n      \"UId\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n      \"A2\": \"BaseMapsModule\",\r
\n      \"A5\": \"5faea1d8-f502-4db2-9809-ba3c1115396f\",\r
\n      \"B1\": [],\r
\n      \"B2\": [\r
\n        {\r
\n          \"UId\": \"ceda2078-8245-4865-90d1-0fa0228627e9\",\r
\n          \"A2\": \"DataWithoutAddresses\",\r
\n          \"A3\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A4\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A5\": \"c5238fb4-9ecd-4523-98af-3a11a0863e8f\"\r
\n        },\r
\n        {\r
\n          \"UId\": \"33d17b48-4a51-45b3-9fed-14f0883c66a3\",\r
\n          \"A2\": \"AddressesFoundPartially\",\r
\n          \"A3\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A4\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A5\": \"c5238fb4-9ecd-4523-98af-3a11a0863e8f\"\r
\n        },\r
\n        {\r
\n          \"UId\": \"c08f690e-2e6a-4aea-b442-2e7c85cc0ae9\",\r
\n          \"A2\": \"AddressesFoundFull\",\r
\n          \"A3\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A4\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A5\": \"c5238fb4-9ecd-4523-98af-3a11a0863e8f\"\r
\n        },\r
\n        {\r
\n          \"UId\": \"439c4f08-bbba-32be-bcf0-ae48c15480bf\",\r
\n          \"A2\": \"ApiKeyIsEmpty\",\r
\n          \"A3\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A4\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A5\": \"5faea1d8-f502-4db2-9809-ba3c1115396f\"\r
\n        },\r
\n        {\r
\n          \"UId\": \"0aeeca9b-721e-da7b-178a-73161b25b394\",\r
\n          \"A2\": \"MapServiceIsNotSetup\",\r
\n          \"A3\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A4\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A5\": \"5faea1d8-f502-4db2-9809-ba3c1115396f\"\r
\n        },\r
\n        {\r
\n          \"UId\": \"bc4c254d-c7c9-1378-55d5-5781235366f3\",\r
\n          \"A2\": \"WrongMapsProviderConfiguration\",\r
\n          \"A3\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A4\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A5\": \"5faea1d8-f502-4db2-9809-ba3c1115396f\"\r
\n        },\r
\n        {\r
\n          \"UId\": \"10470643-235f-24d2-0bdb-163043aaf0d1\",\r
\n          \"A2\": \"CodeCaption\",\r
\n          \"A3\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A4\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A5\": \"5faea1d8-f502-4db2-9809-ba3c1115396f\"\r
\n        },\r
\n        {\r
\n          \"UId\": \"a12d883c-4790-b6f7-3967-c062a156158b\",\r
\n          \"A2\": \"ErrorWhileRequestingMapService\",\r
\n          \"A3\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A4\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A5\": \"5faea1d8-f502-4db2-9809-ba3c1115396f\"\r
\n        },\r
\n        {\r
\n          \"UId\": \"62a7ddf5-c52f-5a98-64b2-5b8062a1bd8d\",\r
\n          \"A2\": \"AddressesNotFound\",\r
\n          \"A3\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A4\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A5\": \"5faea1d8-f502-4db2-9809-ba3c1115396f\"\r
\n        }\r
\n      ],\r
\n      \"B3\": [],\r
\n      \"B6\": \"a17aca5a-e9c2-4c5b-a385-df9a3c0837e6\",\r
\n      \"B8\": \"1.4.0.3063\",\r
\n      \"HD1\": \"50e3acc0-26fc-4237-a095-849a1d534bd3\",\r
\n      \"HD4\": 1,\r
\n      \"HD6\": \"null\",\r
\n      \"HD5\": [],\r
\n      \"HD7\": [],\r
\n      \"HD8\": [\r
\n        {\r
\n          \"UId\": \"d006d75f-fbed-492e-a893-6697dcf696a9\",\r
\n          \"A2\": \"CloseIcon\",\r
\n          \"A3\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A4\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\"\r
\n        },\r
\n        {\r
\n          \"UId\": \"580af627-71bf-422c-a198-a8339eba34ff\",\r
\n          \"A2\": \"MarkerIcon\",\r
\n          \"A3\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A4\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\"\r
\n        },\r
\n        {\r
\n          \"UId\": \"67cd32c4-57f0-46f3-9542-3bc37b956f64\",\r
\n          \"A2\": \"MarkerShadow\",\r
\n          \"A3\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A4\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\"\r
\n        },\r
\n        {\r
\n          \"UId\": \"9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7\",\r
\n          \"A2\": \"MarkerIcon2x\",\r
\n          \"A3\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\",\r
\n          \"A4\": \"8216da03-eae6-4c9c-b39d-96708f861d0c\"\r
\n        }\r
\n      ],\r
\n      \"HD11\": []\r
\n    }\r
\n  }\r
\n}",
  "LocalizableValues": [
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Модуль с базовой функциональностью для реализации карт в BPMSoft",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "Image",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Image",
      "Value": "",
      "ImageData": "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"
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "Image",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Image",
      "Value": "",
      "ImageData": "iVBORw0KGgoAAAANSUhEUgAAACkAAAApCAYAAACoYAD2AAAABGdBTUEAALGPC/xhBQAAACBjSFJNAAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAEX0lEQVRYR83X5XYcRxRFYYU5DjM4zMzoMDMzw/s/gXK+qG90XaqRZ+T8mFprr7Z71FW7z71VI+3s7u5uPdOb28b05rYxvbltTG9uG9Ob28b05rYxvbltTG8ehYwzTpfZvJje3IRxof+DA2uMNzZhnDycuSbjc1P+W6cvugnDhLX4WeHsFfgMXRZ9ngP8u9a4+Dq0SWqhkjtn4dxG3cMovZ7sTOIw2sOj3Hnh/IULGnXP5+jiM+GTBTETOYzlwRIsOTIXhYvDJQPu+ezCMEqXcMnORWcinWHUgyYyqYUsTuaycEW4snF5cP9YuDT4uVF4lK1UjyQ5E7QgAULXhuvDDcsV7l0TrgpduCfcZUfRPdmZWKeNLunNpWFBEsRuCccbt4abw42BcMl6oS5byY6i2BOdiXXa6CmaUPksTOT2cHe4J9y7XO8KdwTCXmCU1RpkzdNTPZjoTKyzjJ6iSUxqIYJkHggPh0cWHlzuEe6yfr7agWz1bU91FN1IslI0iYlvCtIj92R4Ojy18Hgg+1C4P5SsxKsNyOrZ6tcSrdJvJDmmqDySsOij4dnwQnhxuT4XngldVrL3BS81ptpFzS1Nkvp+r+QzsU5GSXrAW14dLPRYIPVKeC28uvz75UCYrHSfCF5GqlpAv94ZbgtEe+mlqZV6ydeWrBQ1unJJh8gb4e3wznL1/9cD2ZfC80Gq2sFLaY3qVaIS1TbSrF1/ZEkpKoO3VjqCb4UPwofL9f3wbnCfqGSlKm0tUeUvUaXXo5Wmkp+WpAe8qYktSubj8En4dLl+FMj6rFLVBidClZ+oRJVemtrG8bRKcu2eVGopKrPSkfgsfNn4PJAlTvS9QPTN0EUlqvTaxUZS8pKsnhw3zlq7m6Q3VCYLE/qm8XUYRbUAUb1a5SeqCtK0kUhKUrn1pMPd7j7SEUTSjrbAF+H78MNy/S58G8h+FXwuZeUnWn0qUT0qTdWoJPWkjWN3O4Kck73U1l7ru1tPkrRjSf208GPosiVaqVafVumVnaQkVcVRZHfPSr2f4jqSyPCWkiTza/gl/BzIjqK9/ET1KEkvafPY4Xa3Up8qxY0k7Ti7UlK/hcNElZ+o0pNUcjvduSlFO9u3lY14XZBifdPUsbOf4gaSHnb8WJRkiaJEq/xESUpSuaVo0+hFZTYPwVOXeY/1/hDL8JBftfQXwT+Wa8n2RElK3C4n6EDvCTpyxgRXCxozqZEMD5hUImRI4vfQRUnqS4kTVGI9uGonHzxuRkFjJjUjw6QOYj3350IXJVmCetDBrbwO7DoLx/TmPTiOmdCMDBP6KtNrBP9ariRtIoLORuW1yZSWXE9uJjf+4XVwzIRmZJhIuRwp5P4OklR+4tLTezaGn/NdPKa2/zvi3nxdbi5ozIRWkVF9qbRKrPS+UfzeKDk7VmqHJTaTWy1ozGRWkWFxfSZNpXU46znfSM7SscdKZiaF9cZMZhUZBGyA+g1GSX1LuF9SJWQcTeqksbPzD+ibQRJIl26bAAAAAElFTkSuQmCC"
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "Image",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Image",
      "Value": "",
      "ImageData": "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"
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "Закрыть",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "Image",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Image",
      "Value": "",
      "ImageData": "iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAAABGdBTUEAALGPC/xhBQAAACBjSFJNAAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAAmElEQVRIS+2RwQ2AIAxFGYXt4EiizuANR3QUpaYl0CA1wg1ewqXQ/0KrJoNiNn/CsW7XWHoF3tB7LMmYJTSs/pIkMRzehh4sy1h3aEnCw6EHr75RkzSHEyVJt3CCS7qGE5mkdziQjQV/ku6kCT7zdFzNktJC+U5+S0rheJXv5I+kFk40SaRwgkuwLPM0CeFElISDpclYKHUD1Y7s2V1oGW8AAAAASUVORK5CYII="
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "Показаны все адреса",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "Показаны не все адреса. Найдено {0} из {1}. Возможно часть адресов не заполнена.",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesNotFound.Value",
      "Value": "Выбранные записи не удалось отобразить из-за ошибки сервиса карт",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "LocalizableStrings.ApiKeyIsEmpty.Value",
      "Value": "Не заполнен ключ доступа к картографическому сервису",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "LocalizableStrings.CodeCaption.Value",
      "Value": "код",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "Для выбранных записей не указаны адреса",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "LocalizableStrings.ErrorWhileRequestingMapService.Value",
      "Value": "При обращении к сервису произошла ошибка",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "LocalizableStrings.MapServiceIsNotSetup.Value",
      "Value": "Картографический сервис не настроен",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "LocalizableStrings.WrongMapsProviderConfiguration.Value",
      "Value": "Неверная конфигурация поставщика карт",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "Image",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Image",
      "Value": "",
      "ImageData": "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"
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "Image",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Image",
      "Value": "",
      "ImageData": "iVBORw0KGgoAAAANSUhEUgAAACkAAAApCAYAAACoYAD2AAAABGdBTUEAALGPC/xhBQAAACBjSFJNAAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAEX0lEQVRYR83X5XYcRxRFYYU5DjM4zMzoMDMzw/s/gXK+qG90XaqRZ+T8mFprr7Z71FW7z71VI+3s7u5uPdOb28b05rYxvbltTG9uG9Ob28b05rYxvbltTG8ehYwzTpfZvJje3IRxof+DA2uMNzZhnDycuSbjc1P+W6cvugnDhLX4WeHsFfgMXRZ9ngP8u9a4+Dq0SWqhkjtn4dxG3cMovZ7sTOIw2sOj3Hnh/IULGnXP5+jiM+GTBTETOYzlwRIsOTIXhYvDJQPu+ezCMEqXcMnORWcinWHUgyYyqYUsTuaycEW4snF5cP9YuDT4uVF4lK1UjyQ5E7QgAULXhuvDDcsV7l0TrgpduCfcZUfRPdmZWKeNLunNpWFBEsRuCccbt4abw42BcMl6oS5byY6i2BOdiXXa6CmaUPksTOT2cHe4J9y7XO8KdwTCXmCU1RpkzdNTPZjoTKyzjJ6iSUxqIYJkHggPh0cWHlzuEe6yfr7agWz1bU91FN1IslI0iYlvCtIj92R4Ojy18Hgg+1C4P5SsxKsNyOrZ6tcSrdJvJDmmqDySsOij4dnwQnhxuT4XngldVrL3BS81ptpFzS1Nkvp+r+QzsU5GSXrAW14dLPRYIPVKeC28uvz75UCYrHSfCF5GqlpAv94ZbgtEe+mlqZV6ydeWrBQ1unJJh8gb4e3wznL1/9cD2ZfC80Gq2sFLaY3qVaIS1TbSrF1/ZEkpKoO3VjqCb4UPwofL9f3wbnCfqGSlKm0tUeUvUaXXo5Wmkp+WpAe8qYktSubj8En4dLl+FMj6rFLVBidClZ+oRJVemtrG8bRKcu2eVGopKrPSkfgsfNn4PJAlTvS9QPTN0EUlqvTaxUZS8pKsnhw3zlq7m6Q3VCYLE/qm8XUYRbUAUb1a5SeqCtK0kUhKUrn1pMPd7j7SEUTSjrbAF+H78MNy/S58G8h+FXwuZeUnWn0qUT0qTdWoJPWkjWN3O4Kck73U1l7ru1tPkrRjSf208GPosiVaqVafVumVnaQkVcVRZHfPSr2f4jqSyPCWkiTza/gl/BzIjqK9/ET1KEkvafPY4Xa3Up8qxY0k7Ti7UlK/hcNElZ+o0pNUcjvduSlFO9u3lY14XZBifdPUsbOf4gaSHnb8WJRkiaJEq/xESUpSuaVo0+hFZTYPwVOXeY/1/hDL8JBftfQXwT+Wa8n2RElK3C4n6EDvCTpyxgRXCxozqZEMD5hUImRI4vfQRUnqS4kTVGI9uGonHzxuRkFjJjUjw6QOYj3350IXJVmCetDBrbwO7DoLx/TmPTiOmdCMDBP6KtNrBP9ariRtIoLORuW1yZSWXE9uJjf+4XVwzIRmZJhIuRwp5P4OklR+4tLTezaGn/NdPKa2/zvi3nxdbi5ozIRWkVF9qbRKrPS+UfzeKDk7VmqHJTaTWy1ozGRWkWFxfSZNpXU46znfSM7SscdKZiaF9cZMZhUZBGyA+g1GSX1LuF9SJWQcTeqksbPzD+ibQRJIl26bAAAAAElFTkSuQmCC"
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "Image",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Image",
      "Value": "",
      "ImageData": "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"
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "Close",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "Image",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Image",
      "Value": "",
      "ImageData": "iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAAABGdBTUEAALGPC/xhBQAAACBjSFJNAAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAAmElEQVRIS+2RwQ2AIAxFGYXt4EiizuANR3QUpaYl0CA1wg1ewqXQ/0KrJoNiNn/CsW7XWHoF3tB7LMmYJTSs/pIkMRzehh4sy1h3aEnCw6EHr75RkzSHEyVJt3CCS7qGE5mkdziQjQV/ku6kCT7zdFzNktJC+U5+S0rheJXv5I+kFk40SaRwgkuwLPM0CeFElISDpclYKHUD1Y7s2V1oGW8AAAAASUVORK5CYII="
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "All addresses found",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "{0} out of {1} addresses found. Some addresses could be missing.",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesNotFound.Value",
      "Value": "Selected addresses cannot be found due to the web mapping service error",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "LocalizableStrings.ApiKeyIsEmpty.Value",
      "Value": "The access key to the mapping service is not filled in",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "LocalizableStrings.CodeCaption.Value",
      "Value": "code",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "Addresses are not specified for the selected records",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "LocalizableStrings.ErrorWhileRequestingMapService.Value",
      "Value": "Error occurred while sending request to maps service",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "LocalizableStrings.MapServiceIsNotSetup.Value",
      "Value": "The mapping service is not configured",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "LocalizableStrings.WrongMapsProviderConfiguration.Value",
      "Value": "Wrong maps provider configuration",
      "ImageData": ""
    },
    {
      "Culture": "he-IL",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "he-IL",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "he-IL",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "he-IL",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "he-IL",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "he-IL",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "סגור",
      "ImageData": ""
    },
    {
      "Culture": "he-IL",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "כל הכתובות נמאו",
      "ImageData": ""
    },
    {
      "Culture": "he-IL",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "{0} מתוך {1} כתובות נמצאו. כתובות מסוימות עלולות להיות חסרות.",
      "ImageData": ""
    },
    {
      "Culture": "he-IL",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "כתובות לא צוינו עבור הרשומות שנבחרו",
      "ImageData": ""
    },
    {
      "Culture": "vi-VN",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "vi-VN",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "vi-VN",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "vi-VN",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "vi-VN",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "vi-VN",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "Đóng",
      "ImageData": ""
    },
    {
      "Culture": "vi-VN",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "Đã tìm thấy tất cả địa chỉ",
      "ImageData": ""
    },
    {
      "Culture": "vi-VN",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "{0} trong số {1} địa chỉ được tìm thấy. Một vài địa chỉ có thể bị mất.",
      "ImageData": ""
    },
    {
      "Culture": "vi-VN",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "Địa chỉ không được xác định cho các bản ghi đã chọn",
      "ImageData": ""
    },
    {
      "Culture": "ar-SA",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "ar-SA",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "ar-SA",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "ar-SA",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "ar-SA",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "ar-SA",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "أغلق",
      "ImageData": ""
    },
    {
      "Culture": "ar-SA",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "تم العثور على جميع العناوين",
      "ImageData": ""
    },
    {
      "Culture": "ar-SA",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "تم العثور على {0} من اصل {1} عناوين. يمكن أن تكون بعض العناوين مفقودة.",
      "ImageData": ""
    },
    {
      "Culture": "ar-SA",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "لم يتم تحديد عناوين للسجلات المحددة",
      "ImageData": ""
    },
    {
      "Culture": "cs-CZ",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "cs-CZ",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "cs-CZ",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "cs-CZ",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "cs-CZ",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "cs-CZ",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "Zavřít",
      "ImageData": ""
    },
    {
      "Culture": "cs-CZ",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "Všechny nalezené adresy",
      "ImageData": ""
    },
    {
      "Culture": "cs-CZ",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "Nalezeno {0} z {1} adres. Některé adresy mohou chybět.",
      "ImageData": ""
    },
    {
      "Culture": "cs-CZ",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "U těchto vybraných položek není uvedena žádná adresa",
      "ImageData": ""
    },
    {
      "Culture": "de-DE",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "de-DE",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "de-DE",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "de-DE",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "de-DE",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "de-DE",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "Schließen",
      "ImageData": ""
    },
    {
      "Culture": "de-DE",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "Alle gefundenen Adressen",
      "ImageData": ""
    },
    {
      "Culture": "de-DE",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "{0} von {1} Adressen gefunden. Einige Adressen können fehlen.",
      "ImageData": ""
    },
    {
      "Culture": "de-DE",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "Adresse für ausgewählten Satz nicht spezifiziert",
      "ImageData": ""
    },
    {
      "Culture": "pl-PL",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "pl-PL",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "pl-PL",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "pl-PL",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "pl-PL",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "pl-PL",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "Zamknij",
      "ImageData": ""
    },
    {
      "Culture": "pl-PL",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "Znaleziono wszystkie adresy",
      "ImageData": ""
    },
    {
      "Culture": "pl-PL",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "{0} z {1} adresów zostało znalezionych. Niektórych adresów może brakować.",
      "ImageData": ""
    },
    {
      "Culture": "pl-PL",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "Adresy nie są określone dla wybranych rekordów",
      "ImageData": ""
    },
    {
      "Culture": "uk-UA",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "uk-UA",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "uk-UA",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "uk-UA",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "uk-UA",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "uk-UA",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "Закрити",
      "ImageData": ""
    },
    {
      "Culture": "uk-UA",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "Показано всі адреси",
      "ImageData": ""
    },
    {
      "Culture": "uk-UA",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "Показано не всі адреси. Знайдено {0} з {1}. Можливо частина адрес не заповнена.",
      "ImageData": ""
    },
    {
      "Culture": "uk-UA",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "Для обраних записів не вказані адреси",
      "ImageData": ""
    },
    {
      "Culture": "th-TH",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "th-TH",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "th-TH",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "th-TH",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "th-TH",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "th-TH",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "ปิด",
      "ImageData": ""
    },
    {
      "Culture": "th-TH",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "พบที่อยู่ทั้งหมด",
      "ImageData": ""
    },
    {
      "Culture": "th-TH",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "พบ {0} ของที่อยู่ {1} ที่อยู่บางรายการอาจหายไป.",
      "ImageData": ""
    },
    {
      "Culture": "th-TH",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "ไม่มีการระบุที่อยู่สำหรับบันทึกที่เลือก",
      "ImageData": ""
    },
    {
      "Culture": "it-IT",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "it-IT",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "it-IT",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "it-IT",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "it-IT",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "it-IT",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "Chiudi",
      "ImageData": ""
    },
    {
      "Culture": "it-IT",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "Tutti gli indirizzi trovati",
      "ImageData": ""
    },
    {
      "Culture": "it-IT",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "{0} di {1} indirizzi trovati. Alcuni indizzi potrebbero essere mancanti.",
      "ImageData": ""
    },
    {
      "Culture": "it-IT",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "Gli indirizzi per i record selezionati non sono specificati",
      "ImageData": ""
    },
    {
      "Culture": "fr-FR",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "fr-FR",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "fr-FR",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "fr-FR",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "fr-FR",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "fr-FR",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "Fermer",
      "ImageData": ""
    },
    {
      "Culture": "fr-FR",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "Toutes les adresses ont été trouvées",
      "ImageData": ""
    },
    {
      "Culture": "fr-FR",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "{0} sur {1} adresses trouvées. Certaines adresses pourraient manquer.",
      "ImageData": ""
    },
    {
      "Culture": "fr-FR",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "Les adresses ne sont pas spécifiées pour les enregistrements sélectionnés",
      "ImageData": ""
    },
    {
      "Culture": "es-ES",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "es-ES",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "es-ES",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "es-ES",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "es-ES",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "es-ES",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "Cerrar",
      "ImageData": ""
    },
    {
      "Culture": "es-ES",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "Todas las direcciones encontradas",
      "ImageData": ""
    },
    {
      "Culture": "es-ES",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "{0} de {1} direcciones encontradas. Pueden faltar algunas direcciones.",
      "ImageData": ""
    },
    {
      "Culture": "es-ES",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "Direcciones no especificadas para los registros seleccionados",
      "ImageData": ""
    },
    {
      "Culture": "ro-RO",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "ro-RO",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "ro-RO",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "ro-RO",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "ro-RO",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "ro-RO",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "Inchideti",
      "ImageData": ""
    },
    {
      "Culture": "ro-RO",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "Toate adresele gasite",
      "ImageData": ""
    },
    {
      "Culture": "ro-RO",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "{0} din {1} adresa gasita. Unele adrese s-ar putea sa lipseasca.",
      "ImageData": ""
    },
    {
      "Culture": "ro-RO",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "Adresele nu sunt specificate pentru inregistrarile selectate",
      "ImageData": ""
    },
    {
      "Culture": "sv-SE",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "sv-SE",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "sv-SE",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "sv-SE",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "sv-SE",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "sv-SE",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "Stäng",
      "ImageData": ""
    },
    {
      "Culture": "sv-SE",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "Hittade alla adresser",
      "ImageData": ""
    },
    {
      "Culture": "sv-SE",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "{0} av {1} adresser hittade. Vissa adresser kan saknas.",
      "ImageData": ""
    },
    {
      "Culture": "sv-SE",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "Adresser är inte angivna för valda poster",
      "ImageData": ""
    },
    {
      "Culture": "pt-PT",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "pt-PT",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "pt-PT",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "pt-PT",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "pt-PT",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "pt-PT",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "Fechar",
      "ImageData": ""
    },
    {
      "Culture": "pt-PT",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "Todos os endereços encontrados",
      "ImageData": ""
    },
    {
      "Culture": "pt-PT",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "{0} de {1} endereços foram encontrados. Alguns endereços podem estar em falta.",
      "ImageData": ""
    },
    {
      "Culture": "pt-PT",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "Endereços não são especificados para os registos selecionados",
      "ImageData": ""
    },
    {
      "Culture": "pt-BR",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "pt-BR",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "pt-BR",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "pt-BR",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "pt-BR",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "pt-BR",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "Fechar",
      "ImageData": ""
    },
    {
      "Culture": "pt-BR",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "Todos os endereços encontrados",
      "ImageData": ""
    },
    {
      "Culture": "pt-BR",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "{0} de {1} endereços foram encontrados. Alguns endereços podem estar em falta.",
      "ImageData": ""
    },
    {
      "Culture": "pt-BR",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "Endereços não são especificados para os registros selecionados",
      "ImageData": ""
    },
    {
      "Culture": "nl-NL",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "nl-NL",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "nl-NL",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "nl-NL",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "nl-NL",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "nl-NL",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "Sluiten",
      "ImageData": ""
    },
    {
      "Culture": "nl-NL",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "Alle adressen gevonden",
      "ImageData": ""
    },
    {
      "Culture": "nl-NL",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "{0} van {1} adressen gevonden. Sommige adressen zouden kunnen missen.",
      "ImageData": ""
    },
    {
      "Culture": "nl-NL",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "Adressen zijn niet opgegeven voor de geselecteerde records",
      "ImageData": ""
    },
    {
      "Culture": "fa-IR",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "BaseMapsModule",
      "ImageData": ""
    },
    {
      "Culture": "fa-IR",
      "ResourceType": "String",
      "Key": "Description",
      "Value": "Module with basic functionality for implementation maps integration in BPMSoft.",
      "ImageData": ""
    },
    {
      "Culture": "fa-IR",
      "ResourceType": "String",
      "Key": "Images.580af627-71bf-422c-a198-a8339eba34ff.Caption",
      "Value": "MarkerIcon",
      "ImageData": ""
    },
    {
      "Culture": "fa-IR",
      "ResourceType": "String",
      "Key": "Images.67cd32c4-57f0-46f3-9542-3bc37b956f64.Caption",
      "Value": "MarkerShadow",
      "ImageData": ""
    },
    {
      "Culture": "fa-IR",
      "ResourceType": "String",
      "Key": "Images.9b47cbe7-ff14-4ca9-be3c-be6be4dbdda7.Caption",
      "Value": "MarkerIcon2x",
      "ImageData": ""
    },
    {
      "Culture": "fa-IR",
      "ResourceType": "String",
      "Key": "Images.d006d75f-fbed-492e-a893-6697dcf696a9.Caption",
      "Value": "بستن",
      "ImageData": ""
    },
    {
      "Culture": "fa-IR",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundFull.Value",
      "Value": "تمام آدرسها یافت شدند",
      "ImageData": ""
    },
    {
      "Culture": "fa-IR",
      "ResourceType": "String",
      "Key": "LocalizableStrings.AddressesFoundPartially.Value",
      "Value": "{0} خارج از {1} آدرس ها یافت نشدند برخی از آدرس ها ممکن است گم شوند.",
      "ImageData": ""
    },
    {
      "Culture": "fa-IR",
      "ResourceType": "String",
      "Key": "LocalizableStrings.DataWithoutAddresses.Value",
      "Value": "آدرس ها برای رکورد های انتخاب شده مشخص نشده اند",
      "ImageData": ""
    }
  ],
  "Properties": [
    {
      "Name": "CreatedInVersion",
      "Value": "1.4.0.3063"
    },
    {
      "Name": "SchemaType",
      "Value": "Module"
    }
  ]
}