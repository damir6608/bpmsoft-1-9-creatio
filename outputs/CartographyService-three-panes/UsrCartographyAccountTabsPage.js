/*
 * Отдельная модель представления страницы с родителем AccountPageV2.
 * Родителя укажите в свойствах схемы в IDE конфигурации.
 */
define("UsrCartographyAccountTabsPage", [], function() {
    "use strict";

    return {
        entitySchemaName: "Account",
        details: /**SCHEMA_DETAILS*/{}/**SCHEMA_DETAILS*/,
        modules: /**SCHEMA_MODULES*/{}/**SCHEMA_MODULES*/,
        businessRules: /**SCHEMA_BUSINESS_RULES*/{}/**SCHEMA_BUSINESS_RULES*/,
        businessRulesMultiplyActions: /**SCHEMA_ANGULAR_BUSINESS_RULES*/{}/**SCHEMA_ANGULAR_BUSINESS_RULES*/,
        methods: {
            // Общим заголовком управляет раздел или открытая им штатная карточка.
            // Вложенная страница пропускает публикации InitDataViews и UpdatePageHeaderCaption.
            /** @inheritdoc */
            initHeader: function() {},

            /** @inheritdoc */
            updatePageHeaderCaption: function(changedColumnName) {},

            /** @inheritdoc */
            clearPageHeaderCaption: function() {}
        },
        diff: /**SCHEMA_DIFF*/[
            {
                "operation": "insert",
                "name": "UsrCartographyTabsRoot",
                "values": {
                    "itemType": BPMSoft.ViewItemType.CONTAINER,
                    "wrapClass": ["usr-cartography-tabs-root"],
                    "items": []
                }
            },
            // Переносим унаследованную ветку целиком до удаления старого корня.
            {
                "operation": "move",
                "name": "TabsContainer",
                "parentName": "UsrCartographyTabsRoot",
                "propertyName": "items",
                "index": 0
            },
            {
                "operation": "remove",
                "name": "CardContentWrapper"
            }
        ]/**SCHEMA_DIFF*/
    };
});
