/* Необязательно: выполнить в F12 → Console на открытом реестре.
 * Только читает DOM. Не читает записи, не меняет конфигурацию и данные.
 * Перед запуском откройте панель расширенного фильтра.
 */
(function() {
    "use strict";
    var interesting = /SectionContainer|DataViewsContainer|GridDataView|QuickFilter|Filter.*Container|Folder.*Container|UsrCartography/i;
    var result = Array.prototype.slice.call(document.querySelectorAll("[id]"))
        .filter(function(element) {
            return interesting.test(element.id) && element.getClientRects().length > 0;
        })
        .map(function(element) {
            var parents = [];
            var parent = element.parentElement;
            while (parent && parent !== document.body && parents.length < 8) {
                parents.push(parent.id || parent.tagName + "." + parent.className);
                parent = parent.parentElement;
            }
            var style = window.getComputedStyle(element);
            return {
                id: element.id,
                marker: element.getAttribute("data-item-marker"),
                parentChain: parents.join(" ← "),
                height: element.clientHeight,
                scrollHeight: element.scrollHeight,
                overflowY: style.overflowY
            };
        });
    console.table(result);
    return result;
}());
