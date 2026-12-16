{
  "Version": "1.9.1.2",
  "UId": "1e6e08cd-9ba8-4bdf-a7e2-31b4a57989e5",
  "ManagerName": "ClientUnitSchemaManager",
  "Name": "AddressHelper",
  "Caption": "AddressHelper",
  "ExtendParent": false,
  "DenyExtending": false,
  "Description": "",
  "Less": "",
  "Js": "define(\"AddressHelper\", [\"AddressHelperResources\"], function(resources) {\r
\n\t/**\r
\n\t * ########## ############### #####.\r
\n\t * @param {Object|String} address #####.\r
\n\t * @return {String} ############### #####.\r
\n\t */\r
\n\tvar getAddress = function(address) {\r
\n\t\tif (this.Ext.isObject(address)) {\r
\n\t\t\treturn address.displayValue;\r
\n\t\t} else if (!this.Ext.isEmpty(address)) {\r
\n\t\t\treturn address;\r
\n\t\t}\r
\n\t\treturn null;\r
\n\t};\r
\n\r
\n\t/**\r
\n\t * ########## ######### ######## ## ########## ######.\r
\n\t * @param {Array|String} address #####.\r
\n\t * @return {boolean} ######### ######## ## ########## ######.\r
\n\t */\r
\n\tvar getIsEmptyAddress = function(address) {\r
\n\t\tvar result = true;\r
\n\t\tif (!Ext.isEmpty(address)) {\r
\n\t\t\tif (Ext.isArray(address)) {\r
\n\t\t\t\taddress.forEach(function(item) {\r
\n\t\t\t\t\tif (!Ext.isEmpty(item)) {\r
\n\t\t\t\t\t\tresult = false;\r
\n\t\t\t\t\t}\r
\n\t\t\t\t}, this);\r
\n\t\t\t} else {\r
\n\t\t\t\tresult = false;\r
\n\t\t\t}\r
\n\t\t}\r
\n\t\treturn result;\r
\n\t};\r
\n\r
\n\t/**\r
\n\t * ########## ###### #####.\r
\n\t * @return {Array} ###### #####.\r
\n\t */\r
\n\tvar getFullAddress = function() {\r
\n\t\tvar fullAddress = [];\r
\n\t\tfullAddress.push(getAddress(this.get(\"Country\")));\r
\n\t\tfullAddress.push(getAddress(this.get(\"Region\")));\r
\n\t\tfullAddress.push(getAddress(this.get(\"City\")));\r
\n\t\tfullAddress.push(getAddress(this.get(\"Address\")));\r
\n\t\treturn fullAddress;\r
\n\t};\r
\n\r
\n\t/**\r
\n\t * ############## #####.\r
\n\t * @param {Boolean} ignoreCoordinates ############ ##########.\r
\n\t * @return {Object} ###### ######.\r
\n\t */\r
\n\tvar getMapsConfig = function(ignoreCoordinates) {\r
\n\t\tvar fullAddress = this.getFullAddress();\r
\n\t\tvar latitude = this.get(\"Latitude\");\r
\n\t\tvar longitude = this.get(\"Longitude\");\r
\n\t\tvar mapsData = [];\r
\n\t\tvar mapsConfig = {\r
\n\t\t\tmapsData: mapsData\r
\n\t\t};\r
\n\t\tif (!Ext.isEmpty(latitude) && !Ext.isEmpty(longitude) && !ignoreCoordinates) {\r
\n\t\t\tmapsData.push({\r
\n\t\t\t\tcontent: this.getPopUpConfig(),\r
\n\t\t\t\taddress: latitude + \", \" + longitude,\r
\n\t\t\t\tgpsN: latitude,\r
\n\t\t\t\tgpsE: longitude,\r
\n\t\t\t\tuseDragMarker: true\r
\n\t\t\t});\r
\n\t\t} else if (!getIsEmptyAddress(fullAddress)) {\r
\n\t\t\tmapsData.push({\r
\n\t\t\t\tcontent: this.getPopUpConfig(),\r
\n\t\t\t\taddress: fullAddress,\r
\n\t\t\t\tuseDragMarker: true\r
\n\t\t\t});\r
\n\t\t} else {\r
\n\t\t\tmapsConfig.useCurrentUserLocation = true;\r
\n\t\t}\r
\n\t\treturn mapsConfig;\r
\n\t};\r
\n\r
\n\t/**\r
\n\t * ######## ##### ###### ####.\r
\n\t * @param {Object} mapsConfig ###### ######.\r
\n\t */\r
\n\tvar sendMapsConfig = function(mapsConfig) {\r
\n\t\tvar moduleId = this.sandbox.id + \"_MapsModule\";\r
\n\t\tif (!this.Ext.isEmpty(mapsConfig)) {\r
\n\t\t\tthis.sandbox.publish(\"SetMapsConfig\", mapsConfig, [moduleId]);\r
\n\t\t}\r
\n\t};\r
\n\r
\n\t/**\r
\n\t * ########## ######### ######.\r
\n\t */\r
\n\tvar onAddressChanged = function() {\r
\n\t\tif (!this.get(\"IsEntityInitialized\")) {\r
\n\t\t\treturn;\r
\n\t\t}\r
\n\t\tvar mapsConfig = this.getMapsConfig(true);\r
\n\t\tsendMapsConfig.call(this, mapsConfig);\r
\n\t};\r
\n\r
\n\t/**\r
\n\t * ########## ######### #########.\r
\n\t */\r
\n\tvar onCoordinatesChanged = function() {\r
\n\t\tif (!this.get(\"IsEntityInitialized\") || this.get(\"IsCoordinatesChanged\")) {\r
\n\t\t\treturn;\r
\n\t\t}\r
\n\t\tvar mapsConfig = this.getMapsConfig();\r
\n\t\tsendMapsConfig.call(this, mapsConfig);\r
\n\t};\r
\n\r
\n\t/**\r
\n\t * ######### ######## ######### ## decimalPrecision ###### ##### #######.\r
\n\t * @param {String|Number} coordinate ######## ##########.\r
\n\t * @param {Number} decimalPrecision ########## ###### ##### #######.\r
\n\t * @return {String} ##########.\r
\n\t */\r
\n\tvar roundCoordinates = function(coordinate, decimalPrecision) {\r
\n\t\tcoordinate = parseFloat(coordinate);\r
\n\t\treturn coordinate.toFixed(decimalPrecision);\r
\n\t};\r
\n\r
\n\t/**\r
\n\t * ############ ########## ## ###### #### # ########.\r
\n\t * @param {Object} coordinates ########## #######.\r
\n\t */\r
\n\tvar processCoordinatesChange = function(coordinates) {\r
\n\t\tthis.set(\"IsCoordinatesChanged\", true);\r
\n\t\tvar latitude = roundCoordinates(coordinates.lat, 7);\r
\n\t\tvar longitude = roundCoordinates(coordinates.lng, 7);\r
\n\t\tif (latitude !== this.get(\"Latitude\")) {\r
\n\t\t\tthis.set(\"Latitude\", latitude);\r
\n\t\t}\r
\n\t\tif (latitude !== this.get(\"Longitude\")) {\r
\n\t\t\tthis.set(\"Longitude\", longitude);\r
\n\t\t}\r
\n\t\tthis.set(\"IsCoordinatesChanged\", false);\r
\n\t};\r
\n\r
\n\t/**\r
\n\t * ######### ###### ####### ## ############### #########|############.\r
\n\t * @param {String} schemaName ### ########.\r
\n\t * @param {Function} callback ####### #### #########.\r
\n\t * @param {Array} items ###### ###############.\r
\n\t * @param {Object} config Configuration object.\r
\n\t * @param {String} config.columnNameLongitude Column name with longitude.\r
\n\t * @param {String} config.columnNameLatitude Column name with latitude.\r
\n\t */\r
\n\tvar openShowOnMap = function(schemaName, callback, items, config) {\r
\n\t\tconfig = config || {};\r
\n\t\titems = items || this.getSelectedItems();\r
\n\t\tvar select = this.Ext.create(\"BPMSoft.EntitySchemaQuery\", {\r
\n\t\t\trootSchemaName: schemaName + \"Address\"\r
\n\t\t});\r
\n\t\tselect.addColumn(schemaName + \".Name\");\r
\n\t\tselect.addColumn(\"AddressType\");\r
\n\t\tselect.addColumn(\"Address\");\r
\n\t\tselect.addColumn(\"City\");\r
\n\t\tselect.addColumn(\"Region\");\r
\n\t\tselect.addColumn(\"Country\");\r
\n\t\tif(config.columnNameLongitude){\r
\n\t\t\tselect.addColumn(config.columnNameLongitude);\r
\n\t\t}\r
\n\t\tif(config.columnNameLatitude){\r
\n\t\t\tselect.addColumn(config.columnNameLatitude);\r
\n\t\t}\r
\n\t\tselect.filters.addItem(this.BPMSoft.createColumnInFilterWithParameters(schemaName, items));\r
\n\t\tselect.getEntityCollection(function(result) {\r
\n\t\t\tvar addresses = result.collection;\r
\n\t\t\tif (result.success && !addresses.isEmpty()) {\r
\n\t\t\t\tvar mapsData = [];\r
\n\t\t\t\tvar mapsConfig = {\r
\n\t\t\t\t\tmapsData: mapsData\r
\n\t\t\t\t};\r
\n\t\t\t\taddresses.each(function(item) {\r
\n\t\t\t\t\tvar addressType = item.get(\"AddressType\").displayValue;\r
\n\t\t\t\t\tvar address = getFullAddress.call(item);\r
\n\t\t\t\t\tvar content = this.Ext.String.format(\"<h2>{0}</h2><div>{1}</div>\", addressType, address);\r
\n\t\t\t\t\tvar dataItem = {\r
\n\t\t\t\t\t\tcaption: addressType,\r
\n\t\t\t\t\t\tcontent: content,\r
\n\t\t\t\t\t\taddress: address,\r
\n\t\t\t\t\t\tgpsE: item.get(config.columnNameLongitude),\r
\n\t\t\t\t\t\tgpsN: item.get(config.columnNameLatitude)\r
\n\t\t\t\t\t};\r
\n\t\t\t\t\tmapsData.push(dataItem);\r
\n\t\t\t\t}, this);\r
\n\t\t\t\tcallback.call(this, mapsConfig);\r
\n\t\t\t} else {\r
\n\t\t\t\tthis.showInformationDialog(resources.localizableStrings.EmptyAddressDetailMessage);\r
\n\t\t\t}\r
\n\t\t}, this);\r
\n\t};\r
\n\r
\n\t/**\r
\n\t * ############# ##### ########.\r
\n\t */\r
\n\tvar currentMaskId;\r
\n\r
\n\t/**\r
\n\t * ########## ##### ########.\r
\n\t * @param {Boolean} showOnMap ########## # ###### #### (#### true ########## ##### # ########## maps-container).\r
\n\t */\r
\n\tvar showMask = function(showOnMap) {\r
\n\t\tvar selector = \"maps-container\";\r
\n\t\tcurrentMaskId = currentMaskId || (showOnMap && Ext.get(selector)\r
\n\t\t\t\t? BPMSoft.Mask.show({selector: \"#\" + selector})\r
\n\t\t\t\t: BPMSoft.Mask.show());\r
\n\t};\r
\n\r
\n\t/**\r
\n\t * ###### ##### ########.\r
\n\t */\r
\n\tvar hideMask = function() {\r
\n\t\tif (!Ext.isEmpty(currentMaskId)) {\r
\n\t\t\tBPMSoft.Mask.hide(currentMaskId);\r
\n\t\t\tcurrentMaskId = null;\r
\n\t\t}\r
\n\t};\r
\n\r
\n\treturn {\r
\n\t\tgetIsEmptyAddress: getIsEmptyAddress,\r
\n\t\tgetFullAddress: getFullAddress,\r
\n\t\tgetMapsConfig: getMapsConfig,\r
\n\t\tsendMapsConfig: sendMapsConfig,\r
\n\t\tonAddressChanged: onAddressChanged,\r
\n\t\tonCoordinatesChanged: onCoordinatesChanged,\r
\n\t\tprocessCoordinatesChange: processCoordinatesChange,\r
\n\t\topenShowOnMap: openShowOnMap,\r
\n\t\tshowMask: showMask,\r
\n\t\thideMask: hideMask\r
\n\t};\r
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
\n      \"UId\": \"1e6e08cd-9ba8-4bdf-a7e2-31b4a57989e5\",\r
\n      \"A2\": \"AddressHelper\",\r
\n      \"A5\": \"a3f84807-bc3c-46d4-9914-21ecb2672eec\",\r
\n      \"B1\": [],\r
\n      \"B2\": [\r
\n        {\r
\n          \"UId\": \"b8f81f59-564d-42de-a773-ade25a0bac41\",\r
\n          \"A2\": \"EmptyAddressDetailMessage\",\r
\n          \"A3\": \"1e6e08cd-9ba8-4bdf-a7e2-31b4a57989e5\",\r
\n          \"A4\": \"1e6e08cd-9ba8-4bdf-a7e2-31b4a57989e5\",\r
\n          \"A5\": \"a3f84807-bc3c-46d4-9914-21ecb2672eec\"\r
\n        }\r
\n      ],\r
\n      \"B3\": [],\r
\n      \"B6\": \"a17aca5a-e9c2-4c5b-a385-df9a3c0837e6\",\r
\n      \"B8\": \"7.6.0.0\",\r
\n      \"HD1\": \"50e3acc0-26fc-4237-a095-849a1d534bd3\",\r
\n      \"HD4\": 1,\r
\n      \"HD6\": \"null\",\r
\n      \"HD5\": [],\r
\n      \"HD7\": [],\r
\n      \"HD8\": [],\r
\n      \"HD11\": [],\r
\n      \"HD9\": \"null\"\r
\n    }\r
\n  }\r
\n}",
  "LocalizableValues": [
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "Отсутствуют записи на детали Адреса.",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "The Address detail contains no records.",
      "ImageData": ""
    },
    {
      "Culture": "he-IL",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "he-IL",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "פירוט הכתובת לא מכיל רשומות.",
      "ImageData": ""
    },
    {
      "Culture": "vi-VN",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "vi-VN",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "Thông tin địa chỉ không chứa bản ghi nào.",
      "ImageData": ""
    },
    {
      "Culture": "ar-SA",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "ar-SA",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "تفاصيل العنوان على تحتوي على اي سجلات.",
      "ImageData": ""
    },
    {
      "Culture": "cs-CZ",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "cs-CZ",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "Na detailu \"Adresy\" nejsou žádné záznamy.",
      "ImageData": ""
    },
    {
      "Culture": "de-DE",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "de-DE",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "Das Adressdetail enthält keine Sätze.",
      "ImageData": ""
    },
    {
      "Culture": "pl-PL",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "pl-PL",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "Szczegóły adresu nie zawierają żadnych rekordów.",
      "ImageData": ""
    },
    {
      "Culture": "uk-UA",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "uk-UA",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "Відсутні записи на деталі Адреси.",
      "ImageData": ""
    },
    {
      "Culture": "th-TH",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "th-TH",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "รายละเอียดที่อยู่ไม่มีบันทึก.",
      "ImageData": ""
    },
    {
      "Culture": "it-IT",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "it-IT",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "Il dettaglio dell'Indirizzo non contiene record.",
      "ImageData": ""
    },
    {
      "Culture": "fr-FR",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "fr-FR",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "L'adresse détaillée ne contient aucun enregistrement.",
      "ImageData": ""
    },
    {
      "Culture": "es-ES",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "Ayudante de dirección",
      "ImageData": ""
    },
    {
      "Culture": "es-ES",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "Detalle de dirección no contiene registros.",
      "ImageData": ""
    },
    {
      "Culture": "ro-RO",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "ro-RO",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "Detaliul Adresa nu contine nicio inregistrare.",
      "ImageData": ""
    },
    {
      "Culture": "sv-SE",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "sv-SE",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "Adressdetaljen innehåller inga poster.",
      "ImageData": ""
    },
    {
      "Culture": "pt-PT",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "pt-PT",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "O detalhamento de Endereço não contém registos.",
      "ImageData": ""
    },
    {
      "Culture": "pt-BR",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "pt-BR",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "O detalhamento de Endereço não contém registros.",
      "ImageData": ""
    },
    {
      "Culture": "nl-NL",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "nl-NL",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "Het addes detail bevat geen records.",
      "ImageData": ""
    },
    {
      "Culture": "fa-IR",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelper",
      "ImageData": ""
    },
    {
      "Culture": "fa-IR",
      "ResourceType": "String",
      "Key": "LocalizableStrings.EmptyAddressDetailMessage.Value",
      "Value": "The Address detail contains no records.",
      "ImageData": ""
    }
  ],
  "Properties": [
    {
      "Name": "CreatedInVersion",
      "Value": "7.6.0.0"
    },
    {
      "Name": "SchemaType",
      "Value": "Module"
    }
  ]
}