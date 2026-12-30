define("UsrCartographyPaneSplitter", [], function() {
    "use strict";

    /**
     * Управляет одним разделителем и хранит доли его панелей между рендерами раздела.
     * @constructor
     * @param {string} orientation Ориентация полосы: vertical для колонок, horizontal для строк.
     * @param {Function} schedule Планирует обновление раскладки и карты на ближайший кадр.
     */
    function UsrCartographyPaneSplitter(orientation, schedule) {
        this.orientation = orientation;
        this.vertical = orientation === "vertical";
        this.schedule = schedule;
        this.share = this.restoreShare = 0.5;
        const stop = this.usrStopDrag.bind(this);
        this.handlers = {
            pointerdown: this.usrStartDrag.bind(this),
            pointermove: this.usrMoveDrag.bind(this),
            pointerup: stop,
            pointercancel: stop,
            lostpointercapture: stop,
            keydown: this.usrKeyDown.bind(this),
            dblclick: this.usrReset.bind(this)
        };
    }

    /**
     * Находит полосу своей ориентации и однократно подключает управление.
     * @param {HTMLElement} root Рабочая область раздела.
     */
    UsrCartographyPaneSplitter.prototype.usrAttach = function(root) {
        if (this.bar) {
            return;
        }
        const bar = root.querySelector(".usr-cartography-splitter--" + this.orientation);
        if (!bar) {
            return;
        }
        this.bar = bar;
        this.grid = bar.parentElement;
        bar.tabIndex = 0;
        bar.setAttribute("role", "separator");
        bar.setAttribute("aria-orientation", this.orientation);
        bar.setAttribute("aria-label", this.vertical ? "Ширина реестра" : "Высота карты");
        bar.setAttribute("aria-controls", this.vertical ? "UsrCartographyRegistry" : "UsrCartographyTopContent");
        bar.setAttribute("aria-valuemin", "0");
        bar.setAttribute("aria-valuemax", "100");
        for (const name in this.handlers) {
            bar.addEventListener(name, this.handlers[name]);
        }
    };

    /**
     * Измеряет место для двух панелей без полосы разделителя.
     * @returns {number} Общая ширина колонок или высота строк в пикселях.
     */
    UsrCartographyPaneSplitter.prototype.usrGetSpace = function() {
        const bar = this.bar;
        const parent = this.grid;
        return this.vertical ? parent.clientWidth - bar.offsetWidth : parent.clientHeight - bar.offsetHeight;
    };

    /**
     * Запоминает пропорцию до сворачивания и ограничивает положение краями панели.
     * @param {number} share Желаемая доля реестра или карты от 0 до 1.
     */
    UsrCartographyPaneSplitter.prototype.usrSetShare = function(share) {
        share = Math.max(0, Math.min(1, share));
        if (share === this.share) {
            return;
        }
        const start = this.drag ? this.drag.share : this.share;
        if ((share === 0 || share === 1) && start > 0 && start < 1) {
            this.restoreShare = start;
        }
        this.share = share;
        this.schedule();
    };

    /** Применяет доли к сетке и исключает свёрнутую панель из навигации клавишей Tab. */
    UsrCartographyPaneSplitter.prototype.usrApply = function() {
        const bar = this.bar;
        const share = this.share;
        if (!bar || share === this.applied) {
            return;
        }
        const grid = this.grid;
        grid.style.setProperty("--usr-first-share", share + "fr");
        grid.style.setProperty("--usr-second-share", (1 - share) + "fr");
        grid.classList.toggle("usr-cartography-first-hidden", share === 0);
        grid.classList.toggle("usr-cartography-second-hidden", share === 1);
        const percent = Math.round(share * 100);
        bar.setAttribute("aria-valuenow", percent);
        bar.setAttribute("aria-valuetext", percent + "%");
        bar.title = share === 0 || share === 1 ?
            "Нажмите, чтобы вернуть скрытую панель, или потяните разделитель." :
            "Потяните до края, чтобы скрыть панель. Двойной щелчок разделит место поровну.";
        this.applied = share;
    };

    /**
     * Захватывает основной указатель и фиксирует исходную пропорцию панелей.
     * @param {PointerEvent} event Нажатие с идентификатором pointerId и координатами clientX, clientY в пикселях.
     */
    UsrCartographyPaneSplitter.prototype.usrStartDrag = function(event) {
        if (event.button !== 0 || !event.isPrimary || this.drag) {
            return;
        }
        const space = this.usrGetSpace();
        if (space <= 0) {
            return;
        }
        event.preventDefault();
        this.bar.focus({ preventScroll: true });
        this.bar.setPointerCapture(event.pointerId);
        this.drag = {
            id: event.pointerId,
            origin: this.vertical ? event.clientX : event.clientY,
            space: space,
            share: this.share
        };
        this.bar.classList.add("usr-cartography-splitter--active");
    };

    /**
     * Перемещает полосу по своей оси и доводит её до края в пределах 12 пикселей.
     * @param {PointerEvent} event Перемещение с идентификатором pointerId и координатами clientX, clientY в пикселях.
     */
    UsrCartographyPaneSplitter.prototype.usrMoveDrag = function(event) {
        const drag = this.drag;
        if (!drag || drag.id !== event.pointerId) {
            return;
        }
        const delta = (this.vertical ? event.clientX : event.clientY) - drag.origin;
        if (!drag.moved && Math.abs(delta) < 3) {
            return;
        }
        drag.moved = true;
        const position = drag.share * drag.space + delta;
        const snap = Math.min(12, drag.space / 10);
        this.usrSetShare(position <= snap ? 0 : position >= drag.space - snap ? 1 : position / drag.space);
    };

    /**
     * Освобождает указатель. Короткое нажатие на полосу у края возвращает скрытую панель.
     * @param {PointerEvent} [event] Событие окончания захвата с полями pointerId и type.
     */
    UsrCartographyPaneSplitter.prototype.usrStopDrag = function(event) {
        const drag = this.drag;
        if (!drag || (event && event.pointerId !== drag.id)) {
            return;
        }
        this.drag = null;
        if (this.bar.hasPointerCapture(drag.id)) {
            this.bar.releasePointerCapture(drag.id);
        }
        this.bar.classList.remove("usr-cartography-splitter--active");
        if (event && event.type === "pointerup" && !drag.moved && (drag.share === 0 || drag.share === 1)) {
            this.usrSetShare(this.restoreShare);
        }
    };

    /**
     * Сдвигает полосу на 16 пикселей стрелками своей оси, сворачивает панель или делит место поровну.
     * @param {KeyboardEvent} event Нажатие на разделителе с именем клавиши в поле key.
     */
    UsrCartographyPaneSplitter.prototype.usrKeyDown = function(event) {
        const space = this.usrGetSpace();
        if (space <= 0 || this.drag) {
            return;
        }
        // Шаги в целых пикселях исключают остаток доли при достижении края.
        let position = Math.round(this.share * space);
        switch (event.key) {
            case this.vertical ? "ArrowLeft" : "ArrowUp": position -= 16; break;
            case this.vertical ? "ArrowRight" : "ArrowDown": position += 16; break;
            case "Home": position = 0; break;
            case "End": position = space; break;
            case "Enter": position = space / 2; break;
            default: return;
        }
        event.preventDefault();
        event.stopPropagation();
        this.usrSetShare(position / space);
    };

    /** Возвращает равные размеры панелей по двойному щелчку. */
    UsrCartographyPaneSplitter.prototype.usrReset = function() {
        this.usrSetShare(0.5);
    };

    /** Снимает обработчики и стили перед повторным рендером или закрытием раздела. */
    UsrCartographyPaneSplitter.prototype.usrDetach = function() {
        if (!this.bar) {
            return;
        }
        this.usrStopDrag();
        for (const name in this.handlers) {
            this.bar.removeEventListener(name, this.handlers[name]);
        }
        this.grid.style.removeProperty("--usr-first-share");
        this.grid.style.removeProperty("--usr-second-share");
        this.grid.classList.remove("usr-cartography-first-hidden", "usr-cartography-second-hidden");
        this.bar = this.grid = this.applied = null;
    };

    return UsrCartographyPaneSplitter;
});
