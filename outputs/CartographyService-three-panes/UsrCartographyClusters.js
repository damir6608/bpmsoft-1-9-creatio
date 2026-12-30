define("UsrCartographyClusters", [], function() {
    "use strict";

    const clusterRadius = 48;
    const markerGap = 26;
    const rowHeight = 32;
    const columnWidth = 84;

    /**
     * Записывает опорную точку в ячейку, чтобы при поиске не перебирать все группы.
     * @param {Map} grid Сетка групп с ключами из номеров столбца и строки.
     * @param {Object} group Группа с опорной точкой anchor в пикселях проекции.
     * @param {number} radius Размер ячейки в пикселях.
     */
    function usrIndexGroup(grid, group, radius) {
        const key = Math.floor(group.anchor.x / radius) + ":" + Math.floor(group.anchor.y / radius);
        if (!grid.has(key)) {
            grid.set(key, []);
        }
        grid.get(key).push(group);
    }

    /**
     * Находит ближайшую группу в радиусе метки, включая соседние ячейки сетки.
     * @param {Map} grid Группы по ключу из номера столбца и строки.
     * @param {Object} point Координаты x и y в пикселях проекции на текущем уровне.
     * @param {number} radius Радиус поиска и размер ячейки в пикселях.
     * @returns {Object|null} Группа с неподвижной опорной точкой или null для новой группы.
     */
    function usrFindGroup(grid, point, radius) {
        const column = Math.floor(point.x / radius);
        const row = Math.floor(point.y / radius);
        let nearest = null;
        let distance = radius;
        for (let x = column - 1; x <= column + 1; x++) {
            for (let y = row - 1; y <= row + 1; y++) {
                const cell = grid.get(x + ":" + y);
                if (cell) {
                    cell.forEach(function(group) {
                        const gap = point.distanceTo(group.anchor);
                        if (gap <= distance) {
                            nearest = group;
                            distance = gap;
                        }
                    });
                }
            }
        }
        return nearest;
    }

    /**
     * Собирает близкие узлы без разбиения групп предыдущего уровня.
     * @param {Object} map Карта Leaflet с проекцией штатного провайдера.
     * @param {Object[]} nodes Метки и группы с положением position и числом трекеров count.
     * @param {number} zoom Уровень масштаба, для которого строятся группы.
     * @param {number} radius Радиус объединения в пикселях.
     * @returns {Object[]} Группы с массивом узлов members, числом трекеров count и суммами
     *     пиксельных координат x и y, взвешенными по числу исходных трекеров.
     */
    function usrCollectGroups(map, nodes, zoom, radius) {
        const grid = new Map();
        const groups = [];
        nodes.forEach(function(node) {
            const point = map.project(node.position, zoom);
            let group = usrFindGroup(grid, point, radius);
            if (!group) {
                // Опора остаётся на месте, чтобы цепочка близких точек не увела группу за пределы радиуса.
                group = { anchor: point, members: [], x: 0, y: 0, count: 0 };
                usrIndexGroup(grid, group, radius);
                groups.push(group);
            }
            group.members.push(node);
            group.x += point.x * node.count;
            group.y += point.y * node.count;
            group.count += node.count;
        });
        return groups;
    }

    /**
     * Раскладывает значки одной группы по свободным местам с отступом для подписи справа.
     * @param {Object} map Карта Leaflet для перевода пикселей обратно в координаты.
     * @param {Object} group Группа из count меток members с суммами координат x и y в пикселях.
     * @param {number} zoom Максимальный уровень масштаба карты.
     * @param {Map} occupied Занятые позиции в пиксельной сетке.
     */
    function usrPlaceGroup(map, group, zoom, occupied) {
        const rows = Math.ceil(Math.sqrt(group.count * 2));
        const columns = Math.ceil(group.count / rows);
        for (let column = 0; column < columns; column++) {
            const height = Math.min(rows, group.count - column * rows);
            const point = group.anchor.clone();
            point.x = group.x / group.count + 28 + (column - (columns - 1) / 2) * columnWidth;
            point.y = group.y / group.count - (height - 1) * rowHeight / 2;
            for (let row = 0; row < height; row++) {
                // Соседние группы могут претендовать на одну строку даже при разных координатах.
                while (usrFindGroup(occupied, point, markerGap)) {
                    point.y += rowHeight;
                }
                group.members[column * rows + row].displayPosition = map.unproject(point, zoom);
                usrIndexGroup(occupied, { anchor: point.clone() }, markerGap);
                point.y += rowHeight;
            }
        }
    }

    /**
     * Находит перекрывающиеся значки при предельном приближении, сохраняя координаты трекеров.
     * @param {Object} map Карта Leaflet для перевода пикселей обратно в координаты.
     * @param {Object[]} singles Исходные метки с положением position и масштабом появления minZoom.
     * @param {number} zoom Максимальный уровень масштаба карты.
     */
    function usrSeparateMarkers(map, singles, zoom) {
        const close = singles.filter(function(node) {
            return node.minZoom === zoom;
        });
        const overlaps = usrCollectGroups(map, close, zoom, markerGap).filter(function(group) {
            return group.count > 1;
        });
        if (!overlaps.length) {
            return;
        }
        const occupied = new Map();
        singles.forEach(function(node) {
            usrIndexGroup(occupied, { anchor: map.project(node.position, zoom) }, markerGap);
        });
        overlaps.forEach(function(group) {
            usrPlaceGroup(map, group, zoom, occupied);
        });
    }

    /**
     * Сохраняет неизменившиеся узлы и задаёт центр и масштаб раскрытия новым группам.
     * @param {Object} map Карта Leaflet с проекцией штатного провайдера.
     * @param {Object[]} nodes Метки и группы более крупного масштаба с полями position и count.
     * @param {number} zoom Уровень масштаба для объединения.
     * @returns {Object[]} Узлы этого уровня с масштабом раскрытия splitZoom для групп.
     */
    function usrGroupLevel(map, nodes, zoom) {
        let level = nodes;
        let radius = clusterRadius;
        while (level.length > 1) {
            const groups = usrCollectGroups(map, level, zoom, radius);
            if (groups.length === level.length) {
                break;
            }
            level = groups.map(function(group) {
                if (group.members.length === 1) {
                    return group.members[0];
                }
                return {
                    position: map.unproject([group.x / group.count, group.y / group.count], zoom),
                    count: group.count,
                    splitZoom: zoom + 1
                };
            });
            // Взвешенные центры могут оказаться ближе друг к другу, чем исходные опорные точки.
            radius = 36;
        }
        level.forEach(function(node) {
            node.minZoom = zoom;
        });
        return level;
    }

    /**
     * Строит уровни от отдельных трекеров до общего обзора без привязки к границам окна.
     * @param {Object} map Карта Leaflet с заданной подложкой и пределом приближения.
     * @param {UsrTracker[]} trackers Трекеры с проверенными lat и lng в градусах в порядке списка.
     * @returns {Object[][]} Уровни по номеру масштаба. Последний содержит все метки с индексом
     *     index и минимальным масштабом minZoom, на котором метка видна отдельно.
     */
    function usrBuildLevels(map, trackers) {
        const limit = map.getMaxZoom();
        const maxZoom = Number.isFinite(limit) ? Math.floor(limit) : 18;
        const levels = [];
        levels[maxZoom] = trackers.map(function(item, index) {
            return { position: [item.lat, item.lng], index: index, count: 1, minZoom: maxZoom };
        });
        for (let zoom = maxZoom - 1; zoom >= 0; zoom--) {
            levels[zoom] = usrGroupLevel(map, levels[zoom + 1], zoom);
        }
        usrSeparateMarkers(map, levels[maxZoom], maxZoom);
        return levels;
    }

    return usrBuildLevels;
});
