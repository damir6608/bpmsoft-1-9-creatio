{
  "Version": "1.9.1.2",
  "UId": "e2374d01-4303-4b6e-8b51-bdb0812fa506",
  "ManagerName": "ClientUnitSchemaManager",
  "Name": "AddressHelperV2",
  "Caption": "AddressHelperV2",
  "ExtendParent": false,
  "DenyExtending": false,
  "Description": "",
  "Less": "",
  "Js": "define(\"AddressHelperV2\", [\"MapsUtilities\"], function(MapsUtilities) {\r
\n\t/**\r
\n\t * @class BPMSoft.configuration.mixins.AddressHelperV2\r
\n\t */\r
\n\tExt.define(\"BPMSoft.configuration.mixins.AddressHelperV2\", {\r
\n\t\talternateClassName: \"BPMSoft.AddressHelperV2\",\r
\n\r
\n\t\t/**\r
\n\t\t * Forms attribute name.\r
\n\t\t * @private\r
\n\t\t * @param {String} name Attribute name.\r
\n\t\t * @param {String} [prefix] Attribute prefix.\r
\n\t\t * @return {String} Formatted attribute name.\r
\n\t\t */\r
\n\t\tgetAttributeName: function(name, prefix) {\r
\n\t\t\tif (this.Ext.isEmpty(prefix)) {\r
\n\t\t\t\treturn name;\r
\n\t\t\t}\r
\n\t\t\treturn this.Ext.String.format(\"{0}{1}\", prefix, name);\r
\n\t\t},\r
\n\r
\n\t\t/**\r
\n\t\t * Prepares map data.\r
\n\t\t * @private\r
\n\t\t * @return {Object} Map data.\r
\n\t\t */\r
\n\t\tprepareMapData: function(scope) {\r
\n\t\t\tvar addressType = scope.get(\"AddressType\");\r
\n\t\t\tvar addressTypeValue = addressType.displayValue;\r
\n\t\t\tvar address = this.getConfigFullAddress(scope);\r
\n\t\t\tvar content = this.Ext.String.format(\"<h2>{0}</h2><div>{1}</div>\", addressTypeValue, address);\r
\n\t\t\treturn {\r
\n\t\t\t\tcaption: addressTypeValue,\r
\n\t\t\t\tcontent: content,\r
\n\t\t\t\taddress: address,\r
\n\t\t\t\tgpsN: scope.get(\"GPSN\"),\r
\n\t\t\t\tgpsE: scope.get(\"GPSE\"),\r
\n\t\t\t};\r
\n\t\t},\r
\n\t\t/**\r
\n\t\t * Opens map.\r
\n\t\t * @private\r
\n\t\t * @param {Object} mapsConfig Map configuration.\r
\n\t\t * @param {Object} mapsProviderConfig Maps provider config.\r
\n\t\t * @param {Function} [afterRender] Calls after map module render.\r
\n\t\t * @param {Function} [scope] Execution context.\r
\n\t\t */\r
\n\t\topenMap: function(mapsConfig, mapsProviderConfig, afterRender, scope) {\r
\n\t\t\tMapsUtilities.open({\r
\n\t\t\t\tscope: scope || this,\r
\n\t\t\t\tmapsConfig: mapsConfig,\r
\n\t\t\t\tmapsProviderConfig: mapsProviderConfig,\r
\n\t\t\t\tafterRender: afterRender\r
\n\t\t\t});\r
\n\t\t},\r
\n\r
\n\t\t/**\r
\n\t\t * Returns address attribute value.\r
\n\t\t * @private\r
\n\t\t * @param {Object|String} addressAttribute Address attribute.\r
\n\t\t * @return {String} Modified addressAttribute.\r
\n\t\t */\r
\n\t\tgetAddressAttributeValue: function(addressAttribute) {\r
\n\t\t\tif (this.Ext.isObject(addressAttribute)) {\r
\n\t\t\t\treturn addressAttribute.displayValue;\r
\n\t\t\t} else if (!this.Ext.isEmpty(addressAttribute)) {\r
\n\t\t\t\treturn addressAttribute;\r
\n\t\t\t}\r
\n\t\t\treturn null;\r
\n\t\t},\r
\n\r
\n\t\t/**\r
\n\t\t * Returns full address.\r
\n\t\t * @protected\r
\n\t\t * @virtual\r
\n\t\t * @param {BPMSoft.BaseViewModel} [scope] Scope.\r
\n\t\t * @param {String} [attributePrefix] Attributes prefix.\r
\n\t\t * @return {Array} Full address.\r
\n\t\t */\r
\n\t\tgetConfigFullAddress: function(scope, attributePrefix) {\r
\n\t\t\tvar fullAddress = [];\r
\n\t\t\tscope = scope || this;\r
\n\t\t\tvar prefix = attributePrefix || \"\";\r
\n\t\t\tvar addressElementName = [\"Country\", \"Region\", \"City\", \"Address\", \"Zip\"];\r
\n\t\t\tBPMSoft.each(addressElementName, function(item) {\r
\n\t\t\t\tfullAddress.push(this.getAddressAttributeValue(\r
\n\t\t\t\t\tscope.get(this.getAttributeName(item, prefix))));\r
\n\t\t\t}, this);\r
\n\t\t\treturn fullAddress;\r
\n\t\t},\r
\n\r
\n\t\t/**\r
\n\t\t * Returns full address.\r
\n\t\t * @obsolete\r
\n\t\t * @protected\r
\n\t\t * @virtual\r
\n\t\t * @return {Array} Full address.\r
\n\t\t */\r
\n\t\tgetFullAddress: function() {\r
\n\t\t\tvar scope = arguments[0];\r
\n\t\t\tvar attributePrefix = arguments[1];\r
\n\t\t\treturn this.getConfigFullAddress(scope, attributePrefix);\r
\n\t\t},\r
\n\r
\n\r
\n\t\t/**\r
\n\t\t * Returns coordinates.\r
\n\t\t * @protected\r
\n\t\t * @virtual\r
\n\t\t * @param {BPMSoft.BaseViewModel} [scope] Scope.\r
\n\t\t * @param {String} [attributePrefix] Attributes prefix.\r
\n\t\t * @return {Array} Coordinates.\r
\n\t\t */\r
\n\t\tgetCoords: function(scope, attributePrefix) {\r
\n\t\t\tscope = scope || this;\r
\n\t\t\tvar prefix = attributePrefix || \"\";\r
\n\t\t\tvar coords = [];\r
\n\t\t\tcoords.push(scope.get(this.getAttributeName(\"GPSN\", prefix)));\r
\n\t\t\tcoords.push(scope.get(this.getAttributeName(\"GPSE\", prefix)));\r
\n\t\t\treturn coords;\r
\n\t\t},\r
\n\r
\n\t\t/**\r
\n\t\t * Shows address on map.\r
\n\t\t * @param {Object} mapsProviderConfig Maps provider config.\r
\n\t\t * @param {Function} [callback] Callback function.\r
\n\t\t * @param {Function} [scope] Execution context.\r
\n\t\t */\r
\n\t\tshowAddressOnMap: function(mapsProviderConfig, callback, scope) {\r
\n\t\t\tscope = scope || this;\r
\n\t\t\tvar mapData = this.prepareMapData(scope);\r
\n\t\t\tvar mapsConfig = {\r
\n\t\t\t\tmapsData: [mapData]\r
\n\t\t\t};\r
\n\t\t\tthis.openMap(mapsConfig, mapsProviderConfig, callback, scope);\r
\n\t\t},\r
\n\t\t/**\r
\n\t\t * Shows address on map.\r
\n\t\t * @param {Array} [selectedAddresses] Callback function.\r
\n\t\t * @param {Object} mapsProviderConfig Maps provider config.\r
\n\t\t */\r
\n\t\tshowOnMapAddressesFromDetail: function(selectedAddresses, mapsProviderConfig) {\r
\n\t\t\tvar mapsData = [];\r
\n\t\t\tvar mapsConfig = {\r
\n\t\t\t\tmapsData: mapsData\r
\n\t\t\t};\r
\n\t\t\tthis.BPMSoft.each(selectedAddresses, function(address) {\r
\n\t\t\t\tvar addressConfig = this.prepareMapData(address);\r
\n\t\t\t\tvar customAddressConfig = this.getAddressConfig(address);\r
\n\t\t\t\tif (customAddressConfig) {\r
\n\t\t\t\t\tthis.Ext.apply(addressConfig, customAddressConfig);\r
\n\t\t\t\t}\r
\n\t\t\t\tmapsData.push(addressConfig);\r
\n\t\t\t}, this);\r
\n\t\t\tthis.openMap.call(this, mapsConfig, mapsProviderConfig);\r
\n\t\t},\r
\n\r
\n\t\t/**\r
\n\t\t * Get address config.\r
\n\t\t * @protected\r
\n\t\t * @param {BPMSoft.BaseViewModel} address Address view model.\r
\n\t\t * @return {Object} Address config.\r
\n\t\t */\r
\n\t\tgetAddressConfig: BPMSoft.emptyFn\r
\n\t});\r
\n\treturn Ext.create(\"BPMSoft.configuration.mixins.AddressHelperV2\");\r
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
\n      \"UId\": \"e2374d01-4303-4b6e-8b51-bdb0812fa506\",\r
\n      \"A2\": \"AddressHelperV2\",\r
\n      \"A5\": \"0da6dc30-9469-4759-a6ff-d96ba21ffc0a\",\r
\n      \"B1\": [],\r
\n      \"B2\": [],\r
\n      \"B3\": [],\r
\n      \"B6\": \"a17aca5a-e9c2-4c5b-a385-df9a3c0837e6\",\r
\n      \"B8\": \"7.7.0.0\",\r
\n      \"HD1\": \"50e3acc0-26fc-4237-a095-849a1d534bd3\",\r
\n      \"HD4\": 1,\r
\n      \"HD6\": \"null\",\r
\n      \"HD5\": [],\r
\n      \"HD7\": [],\r
\n      \"HD8\": [],\r
\n      \"HD11\": []\r
\n    }\r
\n  }\r
\n}",
  "LocalizableValues": [
    {
      "Culture": "en-US",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    },
    {
      "Culture": "he-IL",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    },
    {
      "Culture": "vi-VN",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    },
    {
      "Culture": "ar-SA",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    },
    {
      "Culture": "cs-CZ",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    },
    {
      "Culture": "de-DE",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    },
    {
      "Culture": "pl-PL",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    },
    {
      "Culture": "th-TH",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    },
    {
      "Culture": "it-IT",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    },
    {
      "Culture": "fr-FR",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    },
    {
      "Culture": "es-ES",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "Ayudante de dirección V2",
      "ImageData": ""
    },
    {
      "Culture": "ro-RO",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    },
    {
      "Culture": "sv-SE",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    },
    {
      "Culture": "pt-PT",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    },
    {
      "Culture": "pt-BR",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    },
    {
      "Culture": "nl-NL",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    },
    {
      "Culture": "fa-IR",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "AddressHelperV2",
      "ImageData": ""
    }
  ],
  "Properties": [
    {
      "Name": "CreatedInVersion",
      "Value": "7.7.0.0"
    },
    {
      "Name": "SchemaType",
      "Value": "Module"
    }
  ]
}