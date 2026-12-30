/* Необязательно: выполнить в F12 → Console на открытом реестре.
 * Только читает DOM. Не читает записи, не меняет конфигурацию и данные.
 * Перед запуском откройте панель расширенного фильтра.
 */
/**
 * Показывает геометрию панелей и перекрытия верхнего края без чтения значений полей.
 * @returns {Object[]} Сведения о контейнерах и разделителях в текущем документе.
 */
(function usrDiagnoseLayout() {
    "use strict";
    const interesting = /SectionContainer|DataViewsContainer|GridDataView|GridUtilsContainer|QuickFilter|Filter.*Container|Folder.*Container/i;

    /**
     * Находит перекрывающий элемент по центру верхнего края контейнера.
     * @param {HTMLElement} element Проверяемая панель или разделитель.
     * @param {DOMRect} rect Положение и размеры элемента в пикселях относительно окна.
     * @returns {string} Идентификатор помехи, причина отсутствия замера или пустая строка при доступном крае.
     */
    function usrFindCover(element, rect) {
        if (!rect.width || !rect.height) {
            return "нет размера";
        }
        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + Math.min(2, rect.height / 2));
        if (!hit) {
            return "вне окна";
        }
        if (element.contains(hit)) {
            return "";
        }
        const container = hit.closest("[id]");
        return container ? container.id : hit.tagName;
    }

    /**
     * Включает скрытые узлы рабочей области, чтобы отличить скрытие разделителя от перекрытия.
     * @param {HTMLElement} element Узел с DOM-идентификатором.
     * @returns {boolean} Нужно ли добавить элемент в отчёт.
     */
    function usrIsLayoutElement(element) {
        const pane = /Cartography(Workspace|Registry|Right|TopContent|BottomContent|MapHost|Splitter|HorizontalSplitter)/i;
        return pane.test(element.id) || (interesting.test(element.id) && element.getClientRects().length > 0);
    }

    /**
     * Собирает цепочку родителей и вычисленные стили одного контейнера.
     * @param {HTMLElement} element Элемент раздела.
     * @returns {Object} Положение, размеры в пикселях и результат проверки верхнего края.
     */
    function usrDescribeElement(element) {
        const parents = [];
        let parent = element.parentElement;
        while (parent && parent !== document.body && parents.length < 8) {
            parents.push(parent.id || parent.tagName + "." + parent.className);
            parent = parent.parentElement;
        }
        const style = window.getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return {
            id: element.id,
            marker: element.getAttribute("data-item-marker"),
            display: style.display,
            position: style.position,
            top: rect.top,
            width: rect.width,
            height: rect.height,
            coveredBy: usrFindCover(element, rect),
            scrollHeight: element.scrollHeight,
            overflowY: style.overflowY,
            parentChain: parents.join(" ← ")
        };
    }

    const result = Array.prototype.slice.call(document.querySelectorAll("[id]"))
        .filter(usrIsLayoutElement)
        .map(usrDescribeElement);
    console.table(result);
    return result;
}());
