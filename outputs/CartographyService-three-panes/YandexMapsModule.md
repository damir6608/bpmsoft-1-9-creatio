{
  "Version": "1.9.1.2",
  "UId": "1e16072c-15d4-48ed-848a-688eaa2ab200",
  "ManagerName": "ClientUnitSchemaManager",
  "Name": "YandexMapsModule",
  "Caption": "Модуль Яндекс карт",
  "ExtendParent": false,
  "DenyExtending": false,
  "Description": "",
  "Less": " ",
  "Js": " define(\"YandexMapsModule\", [\"YandexMapsModuleResources\", \"BaseSchemaModuleV2\", \"css!YandexMapsModule\"],\r
\n\t\tfunction(resources) {\r
\n\t\t\t/**\r
\n\t\t\t * @class BPMSoft.configuration.YandexMapsModule.\r
\n\t\t\t * ##### MapsModule ############ ### ######## ###### #### YandexMapsModule.\r
\n\t\t\t */\r
\n\t\t\tExt.define(\"BPMSoft.configuration.YandexMapsModule\", {\r
\n\t\t\t\talternateClassName: \"BPMSoft.YandexMapsModule\",\r
\n\t\t\t\textend: \"BPMSoft.BaseMapsModule\",\r
\n\t\t\t\t\r
\n\t\t\t\tgetMapAttribution: function() {\r
\n\t\t\t\t\tvar yandexLogoUrl = BPMSoft.ImageUrlBuilder.getUrl(resources.localizableImages.YandexLogo);\r
\n\t\t\t\t\treturn \"&copy; <a href=\" + \"https://yandex.ru/maps\" +\"><img src=\" + yandexLogoUrl + \" alt=\" + \"Yandex\" + \"></img></a>\";\r
\n\t\t\t\t},\r
\n\r
\n\t\t\t\t/**\r
\n\t\t\t\t * @param {Array|String} coordinates Координаты.\r
\n     \t\t\t * @returns {Object} Параметры запроса к геосервису.\r
\n     \t\t\t */\r
\n\t\t\t\tgetReverseGeocodingRequestParams: function(coordinates) {\r
\n\t\t\t\t\tvar params = {};\r
\n\t\t\t\t\tvar mapsProviderConfig = this.$MapsProviderConfig;\r
\n\r
\n\t\t\t\t\tif (mapsProviderConfig.useApiKey) {\r
\n\t\t\t\t\tparams.apikey = mapsProviderConfig.yandexMapsJavaScriptApiGeocoderKey;\r
\n\t\t\t\t\t}\r
\n\r
\n\t\t\t\t\tparams.geocode = coordinates.lng+ ',' + coordinates.lat;\r
\n\t\t\t\t\tparams.format = \"json\";\r
\n\r
\n\t\t\t\t\treturn params;\r
\n\t\t\t\t},\r
\n\r
\n\t\t\t\t/**\r
\n\t\t\t\t * @param {Array|String} address Address.\r
\n     \t\t\t * @returns {Object} Nominatim reauest params.\r
\n     \t\t\t */\r
\n\t\t\t\tgetNominatimRequestParams: function(address) {\r
\n\t\t\t\t\tvar params = {};\r
\n\t\t\t\t\tvar mapsProviderConfig = this.$MapsProviderConfig;\r
\n\r
\n\t\t\t\t\tif (mapsProviderConfig.useApiKey) {\r
\n\t\t\t\t\tparams.apikey = mapsProviderConfig.yandexMapsJavaScriptApiGeocoderKey;\r
\n\t\t\t\t\t}\r
\n\r
\n\t\t\t\t\tvar searchString = BPMSoft.emptyString;\r
\n\t\t\t\t\tif (Ext.isArray(address)) {\r
\n                        searchString = _.compact(address).join(\",\");\r
\n                    }\r
\n\r
\n\t\t\t\t\tparams.geocode = searchString;\r
\n\t\t\t\t\tparams.format = \"json\";\r
\n\r
\n\t\t\t\t\treturn params;\r
\n\t\t\t\t},\r
\n\r
\n\t\t\t\t/**\r
\n                 * Handle success response of nominatim request handler.\r
\n                 * @param {Object} options Nominatim request options.\r
\n                 * @param {Object} jsonData Response.\r
\n                 */\r
\n                successNominatimRequestHandler: function(options, jsonData) {\r
\n\t\t\t\t\tvar pointPos = jsonData.response.GeoObjectCollection.featureMember[0].GeoObject.Point.pos.split(' ');\r
\n\t\t\t\t\t\r
\n\t\t\t\t\tvar prepearedJsonData = { 0: { lon: pointPos[0], lat: pointPos[1] } };\r
\n\r
\n                    this.callParent([options, prepearedJsonData]);\r
\n                },\r
\n\r
\n\t\t\t\t/**\r
\n                 * Обработка успешного ответа обработчика запроса обратного геокодирования.\r
\n                 * @param {Object} options Параметры запроса.\r
\n                 * @param {Object} jsonData Ответ.\r
\n                 */\r
\n                successReverseGeocodingRequestHandler: function(options, jsonData) {\r
\n\t\t\t\t\tlet addressComponents = jsonData.response.GeoObjectCollection.featureMember[0].GeoObject.metaDataProperty.GeocoderMetaData.Address.Components;\r
\n\r
\n\t\t\t\t\tlet prepearedJsonData = {};\r
\n                    addressComponents.forEach(function(item) {\r
\n                        if (item.kind == \"locality\") {\r
\n                            prepearedJsonData.City = item.name;\r
\n                        }\r
\n\r
\n                        if (item.kind == \"street\") {\r
\n                            prepearedJsonData.Address = item.name;\r
\n                        }\r
\n                     });\r
\n\r
\n                     addressComponents.forEach(function(item) {\r
\n                        if (item.kind == \"house\") {\r
\n                            prepearedJsonData.Address += (' ' +  item.name);\r
\n                        }\r
\n                     });\r
\n\r
\n                    this.callParent([options, prepearedJsonData]);\r
\n                },\r
\n\r
\n\t\t\t\t/**\r
\n     \t\t\t * Validates search url params.\r
\n     \t\t\t * @param {Object} params.\r
\n     \t\t\t * @returns {Boolean} Valid or invalid.\r
\n     \t\t\t */\r
\n\t\t\t\tisSearchParamsValid: function(params) {\r
\n\t\t\t\t\tlet validateResultFromParent = this.callParent(arguments);\r
\n\t\t\t\t\t\r
\n\t\t\t\t\tif (!validateResultFromParent) {\r
\n\t\t\t\t\t\treturn validateResultFromParent;\r
\n\t\t\t\t\t}\r
\n\r
\n\t\t\t\t\tlet paramsKeys = BPMSoft.keys(params);\r
\n\r
\n\t\t\t\t\treturn !(paramsKeys.length === 1 && paramsKeys[0] === \"format\");\r
\n\t\t\t\t}\r
\n\t\t\t});\r
\n\t\t\t\r
\n\t\t\treturn BPMSoft.YandexMapsModule;\r
\n\t\t});\r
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
\n      \"UId\": \"1e16072c-15d4-48ed-848a-688eaa2ab200\",\r
\n      \"A2\": \"YandexMapsModule\",\r
\n      \"A5\": \"5faea1d8-f502-4db2-9809-ba3c1115396f\",\r
\n      \"B1\": [],\r
\n      \"B2\": [],\r
\n      \"B3\": [],\r
\n      \"B6\": \"a17aca5a-e9c2-4c5b-a385-df9a3c0837e6\",\r
\n      \"B8\": \"1.4.1.1\",\r
\n      \"HD1\": \"50e3acc0-26fc-4237-a095-849a1d534bd3\",\r
\n      \"HD4\": 1,\r
\n      \"HD6\": \"null\",\r
\n      \"HD5\": [],\r
\n      \"HD7\": [\r
\n        {\r
\n          \"UId\": \"d58e9bed-2d6e-a353-9ad7-a18f4f882d2e\",\r
\n          \"A2\": \"ReRenderMap\",\r
\n          \"A3\": \"1e16072c-15d4-48ed-848a-688eaa2ab200\",\r
\n          \"A4\": \"1e16072c-15d4-48ed-848a-688eaa2ab200\",\r
\n          \"HX2\": 1\r
\n        },\r
\n        {\r
\n          \"UId\": \"5459f423-71d8-1664-ac7f-d631930929d6\",\r
\n          \"A2\": \"AfterRenderMap\",\r
\n          \"A3\": \"1e16072c-15d4-48ed-848a-688eaa2ab200\",\r
\n          \"A4\": \"1e16072c-15d4-48ed-848a-688eaa2ab200\",\r
\n          \"HX1\": 1,\r
\n          \"HX2\": 1\r
\n        },\r
\n        {\r
\n          \"UId\": \"b1017910-6795-7a92-80a7-82172920c605\",\r
\n          \"A2\": \"GetAddressComponents\",\r
\n          \"A3\": \"1e16072c-15d4-48ed-848a-688eaa2ab200\",\r
\n          \"A4\": \"1e16072c-15d4-48ed-848a-688eaa2ab200\",\r
\n          \"HX1\": 1,\r
\n          \"HX2\": 1\r
\n        },\r
\n        {\r
\n          \"UId\": \"2fef02f0-620b-8a65-4121-92cd7d477e4f\",\r
\n          \"A2\": \"GetCoordinates\",\r
\n          \"A3\": \"1e16072c-15d4-48ed-848a-688eaa2ab200\",\r
\n          \"A4\": \"1e16072c-15d4-48ed-848a-688eaa2ab200\",\r
\n          \"HX1\": 1,\r
\n          \"HX2\": 1\r
\n        },\r
\n        {\r
\n          \"UId\": \"c71586a0-06f4-dab8-9ccb-f8fd69e97d12\",\r
\n          \"A2\": \"GetMapsConfig\",\r
\n          \"A3\": \"1e16072c-15d4-48ed-848a-688eaa2ab200\",\r
\n          \"A4\": \"1e16072c-15d4-48ed-848a-688eaa2ab200\",\r
\n          \"HX1\": 1,\r
\n          \"HX2\": 1\r
\n        },\r
\n        {\r
\n          \"UId\": \"a403c875-4970-a897-95b9-65f90b8fab23\",\r
\n          \"A2\": \"SetMapsConfig\",\r
\n          \"A3\": \"1e16072c-15d4-48ed-848a-688eaa2ab200\",\r
\n          \"A4\": \"1e16072c-15d4-48ed-848a-688eaa2ab200\",\r
\n          \"HX2\": 1\r
\n        }\r
\n      ],\r
\n      \"HD8\": [\r
\n        {\r
\n          \"UId\": \"fcdd96cd-a764-dbe0-034a-94c0655f6462\",\r
\n          \"A2\": \"YandexLogo\",\r
\n          \"A3\": \"1e16072c-15d4-48ed-848a-688eaa2ab200\",\r
\n          \"A4\": \"1e16072c-15d4-48ed-848a-688eaa2ab200\"\r
\n        }\r
\n      ],\r
\n      \"HD11\": [],\r
\n      \"HD20\": [],\r
\n      \"HD21\": []\r
\n    }\r
\n  }\r
\n}",
  "LocalizableValues": [
    {
      "Culture": "ru-RU",
      "ResourceType": "String",
      "Key": "Caption",
      "Value": "Модуль Яндекс карт",
      "ImageData": ""
    },
    {
      "Culture": "ru-RU",
      "ResourceType": "SvgImage",
      "Key": "Images.fcdd96cd-a764-dbe0-034a-94c0655f6462.Image",
      "Value": "",
      "ImageData": "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4OCIgaGVpZ2h0PSI0OCIgdmlld0JveD0iMCAwIDg4IDQ4Ij4KICA8ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPgogICAgPHJlY3Qgd2lkdGg9Ijg4IiBoZWlnaHQ9IjQ4Ii8+CiAgICA8ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxNiAxMSkiPgogICAgICA8cGF0aCBmaWxsPSIjRkZGRkZGIiBmaWxsLW9wYWNpdHk9Ii45IiBmaWxsLXJ1bGU9Im5vbnplcm8iIGQ9Ik0xMy40MDQyNTUzLDIyLjYzODI5NzkgTDE1LjI2Mjk3ODcsMjIuNjM4Mjk3OSBDMTUuNzc4MjQxMSwyMi42MzgyOTc5IDE2LjI1NTMwNzcsMjIuNDc0NzYyMiAxNi42NDUxMDY0LDIyLjE5Njc2MjkgQzE3LjAzNDkwNTEsMjIuNDc0NzYyMiAxNy41MTE5NzE3LDIyLjYzODI5NzkgMTguMDI3MjM0LDIyLjYzODI5NzkgTDE4LjU1MTYwNiwyMi42MzgyOTc5IEMxOC41NjQzOTE5LDIzLjk0MzQwNTQgMTkuNjI2MzM3NywyNC45OTc0NDY4IDIwLjkzNDQ2ODEsMjQuOTk3NDQ2OCBMMjIuNjAyNTUzMiwyNC45OTc0NDY4IEMyMy45MTA2ODM2LDI0Ljk5NzQ0NjggMjQuOTcyNjI5NCwyMy45NDM0MDU0IDI0Ljk4NTQxNTIsMjIuNjM4Mjk3OSBMMjUuMzY2OTI1MiwyMi42MzgyOTc5IEMyNS4zNzk3MTEsMjMuOTQzNDA1NCAyNi40NDE2NTY4LDI0Ljk5NzQ0NjggMjcuNzQ5Nzg3MiwyNC45OTc0NDY4IEwyOS40MTc4NzIzLDI0Ljk5NzQ0NjggQzMwLjczMzk1NTEsMjQuOTk3NDQ2OCAzMS44MDA4NTExLDIzLjkzMDU1MDkgMzEuODAwODUxMSwyMi42MTQ0NjgxIEwzMS44MDA4NTExLDIyLjIwNDEwNzcgQzMyLjU5Nzg5MTEsMjIuNTk1NTYxMyAzMy41MTQ5MzU3LDIyLjgwNTEwNjQgMzQuNTQxMjc2NiwyMi44MDUxMDY0IEMzNS43MjAxODk1LDIyLjgwNTEwNjQgMzYuODI5OTA0OSwyMi41NDI3MDQ1IDM3LjgxMTg4MTIsMjIuMDUwODAwNyBDMzguMjMwNzc2OSwyMi40MTY2NTY1IDM4Ljc3ODg2NjYsMjIuNjM4Mjk3OSAzOS4zNzg3MjM0LDIyLjYzODI5NzkgTDQxLjIzNzQ0NjgsMjIuNjM4Mjk3OSBDNDEuODQ1ODQ5NCwyMi42MzgyOTc5IDQyLjQwMDk5OTQsMjIuNDEwMjk2NCA0Mi44MjIxMTMzLDIyLjAzNTA3NjggQzQzLjI1MTU2MjgsMjIuNDE3MzQ3OSA0My44MTI4MjA4LDIyLjYzODI5NzkgNDQuNDA2ODA4NSwyMi42MzgyOTc5IEw0Ni40MzIzNDA0LDIyLjYzODI5NzkgQzQ2Ljk5OTA5ODcsMjIuNjM4Mjk3OSA0Ny41MDE0MDE4LDIyLjQ0ODA1NjMgNDcuODk3MTc3MSwyMi4xMzc4MzMyIEM0OC43MjkzNjQ4LDIyLjU3MzIxNDggNDkuNjk3NDkyMiwyMi44MDUxMDY0IDUwLjc5MzE5MTUsMjIuODA1MTA2NCBDNTIuMzg5MzkwOSwyMi44MDUxMDY0IDUzLjcwODk1MjMsMjIuMjk0NjE5MSA1NC44NDA2MDA5LDIxLjMzMDYyMjIgQzU1LjU2NjQyMzIsMjAuNzEyMzI5MSA1NS44NTM4MjQzLDE5LjcyMDkwNzMgNTUuNTcxMjE2NywxOC44MTAyODI3IEw1NS4xNDIyODA1LDE3LjQyODE1NTEgQzU0LjYyODg2MzYsMTUuNzczODExNiA1Mi41Nzc4NjU5LDE1LjIwMjYwOTUgNTEuMjgzMjE4MSwxNi4zNTM0MDc2IEM1MS4wOTg0NTY4LDE1LjkwNzYyODkgNTEuMDA3NjU5NiwxNS4xNDg2MTQzIDUxLjAwNzY1OTYsMTQuMTU0ODkzNiBDNTEuMDA3NjU5NiwxMy4yODk3NzUxIDUxLjEwMDQyNzUsMTIuNjI1MDMzNiA1MS4yNDA0MjM2LDEyLjE5MTUxMTEgQzUxLjI3MjcwMDQsMTIuMjE1NTE4NiA1MS4zMDU5MTc2LDEyLjI0MTg3NzcgNTEuMzM5MzkwOCwxMi4yNzA1Njg5IEM1Mi43NjI0NzE1LDEzLjQ5MDM1MjQgNTQuOTcxNzA3LDEyLjY2NTU5MDYgNTUuMjQ3MjkyMywxMC44MTE2NTMzIEw1NS41MDk0MTk5LDkuMDQ4MjQ5MDIgQzU1LjY0Nzc2NTgsOC4xMTc1NTg0NiA1NS4yMjU1MTg2LDcuMTkyNjAwMTYgNTQuNDMxNzAzMyw2LjY4NzQ0NDk3IEM1My40MDIzNDI4LDYuMDMyMzk3MzYgNTIuMzQ2NzU1OCw1LjY5NTMxOTE1IDUwLjkzNjE3MDIsNS42OTUzMTkxNSBDNDkuNjc4ODUwNCw1LjY5NTMxOTE1IDQ4LjU4ODc5ODQsNS45OTUzMDAxNyA0Ny42NzU1NzE1LDYuNTQ1NTkxNTkgQzQ3LjI1NDk0MTksNi4xMjg3NjQyMyA0Ni42NzQxNDE4LDUuODYyMTI3NjYgNDYuMDAzNDA0Myw1Ljg2MjEyNzY2IEw0NC4xMjA4NTExLDUuODYyMTI3NjYgQzQzLjU5MDU5MjUsNS44NjIxMjc2NiA0My4wODY2NDU5LDYuMDM4MTgyMDIgNDIuNjc5MjQxLDYuMzQ3NjI2ODYgQzQyLjI3ODkzMTksNi4wNDI5ODQ1MSA0MS43NzkzMSw1Ljg2MjEyNzY2IDQxLjIzNzQ0NjgsNS44NjIxMjc2NiBMMzkuMzc4NzIzNCw1Ljg2MjEyNzY2IEMzOC42MDc3MDEzLDUuODYyMTI3NjYgMzcuOTIyMjA0LDYuMjI4MzAzMTggMzcuNDg2NjQ5Nyw2Ljc5NjIzNjExIEMzNi42MTMxNTU0LDYuMDc3MzA1MjcgMzUuNTAyMDU4Myw1LjY5NTMxOTE1IDM0LjE2LDUuNjk1MzE5MTUgQzMyLjY1NDMyMTQsNS42OTUzMTkxNSAzMS40NTIxMzEsNi4xODI2NTIzOSAzMC41MzA5MDEzLDcuMDU3MTUzODEgQzMwLjExOTM3ODgsNi4zNDI5Mjk4NiAyOS4zNDgxNzg1LDUuODYyMTI3NjYgMjguNDY0NjgwOSw1Ljg2MjEyNzY2IEwyMi44ODg1MTA2LDUuODYyMTI3NjYgQzIyLjMxMzkzNzEsNS44NjIxMjc2NiAyMS43ODY4NTg4LDYuMDY1NDc4OTEgMjEuMzc1MzE5MSw2LjQwNDEzODAxIEMyMC45NjM3Nzk1LDYuMDY1NDc4OTEgMjAuNDM2NzAxMiw1Ljg2MjEyNzY2IDE5Ljg2MjEyNzcsNS44NjIxMjc2NiBMMTguMDI3MjM0LDUuODYyMTI3NjYgQzE3LjUxMTk3MTcsNS44NjIxMjc2NiAxNy4wMzQ5MDUxLDYuMDI1NjYzMzMgMTYuNjQ1MTA2NCw2LjMwMzY2MjU5IEMxNi4yNTUzMDc3LDYuMDI1NjYzMzMgMTUuNzc4MjQxMSw1Ljg2MjEyNzY2IDE1LjI2Mjk3ODcsNS44NjIxMjc2NiBMMTMuNDA0MjU1Myw1Ljg2MjEyNzY2IEwxMy40MDQyNTUzLDMuMjE3MDIxMjggQzEzLjQwNDI1NTMsMS45MDA5Mzg0NyAxMi4zMzczNTk0LDAuODM0MDQyNTUzIDExLjAyMTI3NjYsMC44MzQwNDI1NTMgTDguMjgwODUxMDYsMC44MzQwNDI1NTMgQzQuMDQ3OTE5MTksMC44MzQwNDI1NTMgMC45NDEyNzY1OTYsMy45MDk5MjYzMSAwLjk0MTI3NjU5Niw4LjU3ODcyMzQgQzAuOTQxMjc2NTk2LDEwLjg2ODkwNjMgMS42MDY4MzI2NywxMi42OTc3MzQgMi44NjYwMTQ2MSwxNC4wMTY2MzMxIEwwLjQ2NjA5MzAwMywxOS4yNjQyMjI5IEMtMC4yNTU3MTEzOTYsMjAuODQyNDk2NyAwLjg5NzY5NDUwNywyMi42MzgyOTc5IDIuNjMzMTkxNDksMjIuNjM4Mjk3OSBMNC43NTQwNDI1NSwyMi42MzgyOTc5IEM1LjY5NTE4Mzg0LDIyLjYzODI5NzkgNi41NDgxNjQ0LDIyLjA4NDM3OTQgNi45MzA5ODAyNywyMS4yMjQ2MTI2IEw2Ljk3MDk2MDgyLDIxLjEzNDgyMDIgQzcuMzIwOTIyMTIsMjIuMDE1NjAxNSA4LjE4MDkzMzI5LDIyLjYzODI5NzkgOS4xODYzODI5OCwyMi42MzgyOTc5IEwxMS4wMjEyNzY2LDIyLjYzODI5NzkgQzExLjQ1NTMyMDksMjIuNjM4Mjk3OSAxMS44NjIyNjE1LDIyLjUyMjI1MzYgMTIuMjEyNzY2LDIyLjMxOTQ5NzcgQzEyLjU2MzI3MDQsMjIuNTIyMjUzNiAxMi45NzAyMTExLDIyLjYzODI5NzkgMTMuNDA0MjU1MywyMi42MzgyOTc5IFoiLz4KICAgICAgPHBvbHlnb24gZmlsbD0iIzAwMDAwMCIgcG9pbnRzPSIxOC4wMjcgOC4yNDUgMTguMDI3IDEzLjM0NSAxNS4yNjMgMTMuMzQ1IDE1LjI2MyA4LjI0NSAxMy40MDQgOC4yNDUgMTMuNDA0IDIwLjI1NSAxNS4yNjMgMjAuMjU1IDE1LjI2MyAxNC44NyAxOC4wMjcgMTQuODcgMTguMDI3IDIwLjI1NSAxOS44NjIgMjAuMjU1IDE5Ljg2MiA4LjI0NSIvPgogICAgICA8cG9seWdvbiBmaWxsPSIjMDAwMDAwIiBwb2ludHM9IjQ0LjQwNyAyMC4yNTUgNDYuNDMyIDIwLjI1NSA0My4wMjUgMTMuODkzIDQ2LjAwMyA4LjI0NSA0NC4xMjEgOC4yNDUgNDEuMjM3IDEzLjc5NyA0MS4yMzcgOC4yNDUgMzkuMzc5IDguMjQ1IDM5LjM3OSAyMC4yNTUgNDEuMjM3IDIwLjI1NSA0MS4yMzcgMTQuMjc0Ii8+CiAgICAgIDxwYXRoIGZpbGw9IiMwMDAwMDAiIGQ9Ik01MC43OTMxOTE1IDIwLjQyMjEyNzdDNTEuODg5MzYxNyAyMC40MjIxMjc3IDUyLjY1MTkxNDkgMjAuMDY0NjgwOSA1My4yOTUzMTkxIDE5LjUxNjU5NTdMNTIuODY2MzgzIDE4LjEzNDQ2ODFDNTIuNDM3NDQ2OCAxOC41MTU3NDQ3IDUxLjc0NjM4MyAxOC44NzMxOTE1IDUwLjg0MDg1MTEgMTguODczMTkxNSA0OS4zMzk1NzQ1IDE4Ljg3MzE5MTUgNDguNjI0NjgwOSAxNy4xNTc0NDY4IDQ4LjYyNDY4MDkgMTQuMTU0ODkzNiA0OC42MjQ2ODA5IDExLjEyODUxMDYgNDkuNTc3ODcyMyA5LjYyNzIzNDA0IDUwLjkxMjM0MDQgOS42MjcyMzQwNCA1MS42NzQ4OTM2IDkuNjI3MjM0MDQgNTIuMzg5Nzg3MiAxMC4wMzIzNDA0IDUyLjg5MDIxMjggMTAuNDYxMjc2Nkw1My4xNTIzNDA0IDguNjk3ODcyMzRDNTIuNjI4MDg1MSA4LjM2NDI1NTMyIDUyLjAwODUxMDYgOC4wNzgyOTc4NyA1MC45MzYxNzAyIDguMDc4Mjk3ODcgNDguMTI0MjU1MyA4LjA3ODI5Nzg3IDQ2LjY3MDYzODMgMTAuNDg1MTA2NCA0Ni42NzA2MzgzIDE0LjI1MDIxMjggNDYuNjcwNjM4MyAxOC4zNDg5MzYyIDQ4LjIxOTU3NDUgMjAuNDIyMTI3NyA1MC43OTMxOTE1IDIwLjQyMjEyNzd6TTI5LjQxNzg3MjMgMTguNzMwMjEyOEwyOS40MTc4NzIzIDIyLjYxNDQ2ODEgMjcuNzQ5Nzg3MiAyMi42MTQ0NjgxIDI3Ljc0OTc4NzIgMjAuMjU1MzE5MSAyMi42MDI1NTMyIDIwLjI1NTMxOTEgMjIuNjAyNTUzMiAyMi42MTQ0NjgxIDIwLjkzNDQ2ODEgMjIuNjE0NDY4MSAyMC45MzQ0NjgxIDE4LjczMDIxMjggMjEuNjczMTkxNSAxOC43MzAyMTI4QzIyLjc2OTM2MTcgMTYuMTgwNDI1NSAyMi44ODg1MTA2IDEyLjQ2Mjk3ODcgMjIuODg4NTEwNiA5LjI2OTc4NzIzTDIyLjg4ODUxMDYgOC4yNDUxMDYzOCAyOC40NjQ2ODA5IDguMjQ1MTA2MzggMjguNDY0NjgwOSAxOC43MzAyMTI4IDI5LjQxNzg3MjMgMTguNzMwMjEyOHpNMjYuNjI5Nzg3MiAxOC43MzAyMTI4TDI2LjYyOTc4NzIgOS43NDYzODI5OCAyNC41NTY1OTU3IDkuNzQ2MzgyOTggMjQuNTU2NTk1NyA5Ljk2MDg1MTA2QzI0LjU1NjU5NTcgMTIuNDg2ODA4NSAyNC40Mzc0NDY4IDE2LjE4MDQyNTUgMjMuNDM2NTk1NyAxOC43MzAyMTI4TDI2LjYyOTc4NzIgMTguNzMwMjEyOHpNMzcuNDk2MTcwMiAxOS40NDUxMDY0QzM2LjczMzYxNyAyMC4wNDA4NTExIDM1LjczMjc2NiAyMC40MjIxMjc3IDM0LjU0MTI3NjYgMjAuNDIyMTI3NyAzMi4wNjI5Nzg3IDIwLjQyMjEyNzcgMzAuNTM3ODcyMyAxOC40NDQyNTUzIDMwLjUzNzg3MjMgMTQuNzUwNjM4MyAzMC41Mzc4NzIzIDEwLjg5MDIxMjggMzEuNjEwMjEyOCA4LjA3ODI5Nzg3IDM0LjE2IDguMDc4Mjk3ODcgMzYuMTYxNzAyMSA4LjA3ODI5Nzg3IDM3LjQ3MjM0MDQgOS41Nzk1NzQ0NyAzNy40NzIzNDA0IDEzLjY1NDQ2ODFMMzcuNDcyMzQwNCAxNC42NzkxNDg5IDMyLjQ2ODA4NTEgMTQuNjc5MTQ4OUMzMi40NjgwODUxIDE3LjM5NTc0NDcgMzMuMjMwNjM4MyAxOC44MjU1MzE5IDM0LjcwODA4NTEgMTguODI1NTMxOSAzNS43NTY1OTU3IDE4LjgyNTUzMTkgMzYuNTkwNjM4MyAxOC4zNDg5MzYyIDM3LjA2NzIzNCAxOC4wMTUzMTkxTDM3LjQ5NjE3MDIgMTkuNDQ1MTA2NHpNMzQuMTYgOS42MDM0MDQyNkMzMy4wMTYxNzAyIDkuNjAzNDA0MjYgMzIuNjExMDYzOCAxMS4wMDkzNjE3IDMyLjQ5MTkxNDkgMTMuMTU0MDQyNkwzNS41NjU5NTc0IDEzLjE1NDA0MjZDMzUuNTY1OTU3NCAxMS4xMDQ2ODA5IDM1LjIzMjM0MDQgOS42MDM0MDQyNiAzNC4xNiA5LjYwMzQwNDI2eiIvPgogICAgICA8cGF0aCBmaWxsPSIjRkYwMDAwIiBkPSJNOS4xODYzODI5OCwxMy43MjU5NTc0IEw3LjY2MTI3NjYsMTMuNzI1OTU3NCBMNC43NTQwNDI1NSwyMC4yNTUzMTkxIEwyLjYzMzE5MTQ5LDIwLjI1NTMxOTEgTDUuODI2MzgyOTgsMTMuMjczMTkxNSBDNC4zMjUxMDYzOCwxMi41MTA2MzgzIDMuMzI0MjU1MzIsMTEuMTI4NTEwNiAzLjMyNDI1NTMyLDguNTc4NzIzNCBDMy4zMjQyNTUzMiw1LjAwNDI1NTMyIDUuNTg4MDg1MTEsMy4yMTcwMjEyOCA4LjI4MDg1MTA2LDMuMjE3MDIxMjggTDExLjAyMTI3NjYsMy4yMTcwMjEyOCBMMTEuMDIxMjc2NiwyMC4yNTUzMTkxIEw5LjE4NjM4Mjk4LDIwLjI1NTMxOTEgTDkuMTg2MzgyOTgsMTMuNzI1OTU3NCBaIE05LjE4NjM4Mjk4LDEyLjIwMDg1MTEgTDkuMTg2MzgyOTgsNC43NjU5NTc0NSBMOC4yMDkzNjE3LDQuNzY1OTU3NDUgQzYuNzMxOTE0ODksNC43NjU5NTc0NSA1LjMwMjEyNzY2LDUuNzQyOTc4NzIgNS4zMDIxMjc2Niw4LjU3ODcyMzQgQzUuMzAyMTI3NjYsMTEuMzE5MTQ4OSA2LjYxMjc2NTk2LDEyLjIwMDg1MTEgOC4yMDkzNjE3LDEyLjIwMDg1MTEgTDkuMTg2MzgyOTgsMTIuMjAwODUxMSBaIi8+CiAgICA8L2c+CiAgPC9nPgo8L3N2Zz4K"
    }
  ],
  "Properties": [
    {
      "Name": "CreatedInVersion",
      "Value": "1.4.1.1"
    },
    {
      "Name": "SchemaType",
      "Value": "Module"
    }
  ]
}