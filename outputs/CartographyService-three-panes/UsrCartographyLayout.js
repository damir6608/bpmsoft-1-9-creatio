define("UsrCartographyLayout", ["UsrCartographyMap"], function(UsrCartographyMap) {
    "use strict";

    /**
     * Управляет реестром и картой, сохраняя выбранную пропорцию до закрытия раздела.
     * @constructor
     * @param {Object} model Модель раздела с атрибутом IsCardVisible и событиями его изменения.
     */
    function UsrCartographyLayout(model) {
        this.model = model;
        this.share = 0.5;
        this.frame = null;
        this.schedule = this.usrSchedule.bind(this);
        this.refresh = this.usrRefresh.bind(this);
        this.stopDrag = this.usrStopDrag.bind(this);
        this.handlers = {
            pointerdown: this.usrStartDrag.bind(this),
            pointermove: this.usrMoveDrag.bind(this),
            pointerup: this.stopDrag,
            pointercancel: this.stopDrag,
            lostpointercapture: this.stopDrag,
            keydown: this.usrKeyDown.bind(this),
            dblclick: this.usrReset.bind(this)
        };
    }

    /**
     * Подключает раскладку к актуальному дереву раздела после рендера.
     * @param {HTMLElement|null} root Рабочая область UsrCartographyWorkspace, если она отрисована.
     */
    UsrCartographyLayout.prototype.usrRender = function(root) {
        this.usrDetach();
        if (!root) {
            return;
        }
        this.root = root;
        this.host = root.parentElement;
        window.addEventListener("resize", this.schedule);
        window.addEventListener("blur", this.stopDrag);
        this.model.on("change:IsCardVisible", this.schedule, this.model);
        if (window.ResizeObserver) {
            this.observer = new window.ResizeObserver(this.schedule);
            var ancestor = root;
            while (ancestor && ancestor !== document.body) {
                this.observer.observe(ancestor);
                ancestor = ancestor.parentElement;
            }
        }
        this.usrRefresh();
    };

    /** Объединяет изменения размеров и положения разделителя в один пересчёт на кадр. */
    UsrCartographyLayout.prototype.usrSchedule = function() {
        if (this.root && this.frame === null) {
            this.frame = window.requestAnimationFrame(this.refresh);
        }
    };

    /** Подключает дочерние элементы, в том числе появившиеся после первого рендера. */
    UsrCartographyLayout.prototype.usrAttachChildren = function() {
        if (!this.map) {
            var mapHost = this.root.querySelector(".usr-cartography-map");
            if (mapHost) {
                this.map = new UsrCartographyMap(mapHost);
                if (this.observer) {
                    this.observer.observe(mapHost);
                }
            }
        }
        if (!this.splitter) {
            this.splitter = this.root.querySelector(".usr-cartography-splitter");
            if (this.splitter) {
                this.usrInitSplitter();
            }
        }
        // Вставка в готовую сетку не всегда меняет её размер.
        if (this.map && this.splitter) {
            this.usrStopWaiting();
        } else if (!this.pendingChildren && window.MutationObserver) {
            this.pendingChildren = new window.MutationObserver(this.schedule);
            this.pendingChildren.observe(this.root, { childList: true });
        }
    };

    /** Прекращает ожидание недостающих узлов после их появления или при закрытии раздела. */
    UsrCartographyLayout.prototype.usrStopWaiting = function() {
        if (this.pendingChildren) {
            this.pendingChildren.disconnect();
            this.pendingChildren = null;
        }
    };

    /** Возвращает штатный режим карточки или подгоняет обе панели под видимую часть окна. */
    UsrCartographyLayout.prototype.usrRefresh = function() {
        this.frame = null;
        if (!this.root || !document.documentElement.contains(this.root)) {
            return;
        }
        if (!this.splitter || !this.map) {
            this.usrAttachChildren();
        }
        var suspended = this.model.get("IsCardVisible") === true;
        this.root.classList.toggle("usr-cartography-workspace--suspended", suspended);
        this.host.classList.toggle("usr-cartography-host", !suspended);
        if (suspended) {
            this.usrStopDrag();
            this.width = 0;
            this.root.style.removeProperty("height");
            return;
        }
        var bounds = this.root.getBoundingClientRect();
        var height = Math.max(0, Math.floor(window.innerHeight - Math.max(0, bounds.top) - 12));
        if (this.splitter) {
            this.usrApplyShare(bounds.width - this.splitter.offsetWidth);
        }
        if (this.root.style.height !== height + "px") {
            this.root.style.height = height + "px";
        }
        if (this.map) {
            this.map.usrRefresh();
        }
    };

    /** Делает вертикальный разделитель доступным с клавиатуры и подключает события указателя. */
    UsrCartographyLayout.prototype.usrInitSplitter = function() {
        var bar = this.splitter;
        bar.tabIndex = 0;
        bar.title = "Перетащите разделитель для изменения ширины. Двойной щелчок вернёт пропорцию 50/50.";
        bar.setAttribute("role", "separator");
        bar.setAttribute("aria-orientation", "vertical");
        bar.setAttribute("aria-label", "Ширина реестра");
        bar.setAttribute("aria-controls", "UsrCartographyRegistry");
        for (var name in this.handlers) {
            bar.addEventListener(name, this.handlers[name]);
        }
    };

    /**
     * Оставляет место обеим панелям даже в узком окне.
     * @param {number} share Желаемая доля реестра в суммарной ширине панелей.
     * @returns {number} Допустимая доля от 0 до 1 при текущей ширине.
     */
    UsrCartographyLayout.prototype.usrClampShare = function(share) {
        return Math.max(this.minimum, Math.min(1 - this.minimum, share));
    };

    /**
     * Масштабирует колонки без потери выбранной пропорции при временном сужении окна.
     * @param {number} width Ширина рабочей области за вычетом разделителя в пикселях.
     */
    UsrCartographyLayout.prototype.usrApplyShare = function(width) {
        this.width = width;
        if (width <= 0) {
            return;
        }
        this.minimum = Math.min(280 / width, 0.3);
        var share = this.usrClampShare(this.share);
        // Ширина карты в сетке равна 1fr, поэтому реестру задаём отношение ширин.
        this.root.style.setProperty("--usr-registry-share", share / (1 - share) + "fr");
        this.splitter.setAttribute("aria-valuemin", Math.round(100 * this.minimum));
        this.splitter.setAttribute("aria-valuemax", Math.round(100 * (1 - this.minimum)));
        this.splitter.setAttribute("aria-valuenow", Math.round(100 * share));
        this.splitter.setAttribute("aria-valuetext", Math.round(100 * share) + "%");
    };

    /**
     * Захватывает основной указатель и запоминает точку захвата внутри разделителя.
     * @param {PointerEvent} event Событие pointerdown с идентификатором и координатой X в пикселях.
     */
    UsrCartographyLayout.prototype.usrStartDrag = function(event) {
        if (event.button !== 0 || !event.isPrimary || this.drag || this.width <= 0) {
            return;
        }
        event.preventDefault();
        this.splitter.focus({ preventScroll: true });
        this.splitter.setPointerCapture(event.pointerId);
        this.drag = { id: event.pointerId, x: event.clientX, share: this.usrClampShare(this.share) };
        this.splitter.classList.add("usr-cartography-splitter--active");
    };

    /**
     * Меняет долю реестра на величину горизонтального перемещения указателя.
     * @param {PointerEvent} event Событие pointermove с координатой clientX в пикселях.
     */
    UsrCartographyLayout.prototype.usrMoveDrag = function(event) {
        if (this.drag && this.drag.id === event.pointerId && this.width > 0) {
            this.share = this.usrClampShare(this.drag.share + (event.clientX - this.drag.x) / this.width);
            this.usrSchedule();
        }
    };

    /**
     * Завершает перетаскивание при отпускании указателя, потере фокуса или скрытии панелей.
     * @param {Event} [event] Событие окна либо событие указателя с идентификатором pointerId.
     */
    UsrCartographyLayout.prototype.usrStopDrag = function(event) {
        if (!this.drag || (event && event.pointerId != null && event.pointerId !== this.drag.id)) {
            return;
        }
        var id = this.drag.id;
        this.drag = null;
        if (this.splitter.hasPointerCapture(id)) {
            this.splitter.releasePointerCapture(id);
        }
        this.splitter.classList.remove("usr-cartography-splitter--active");
    };

    /**
     * Сдвигает разделитель стрелками на 16 пикселей или до границы клавишами Home и End.
     * @param {KeyboardEvent} event Нажатие клавиши на разделителе с именем клавиши в key.
     */
    UsrCartographyLayout.prototype.usrKeyDown = function(event) {
        if (this.width <= 0 || this.drag) {
            return;
        }
        var share = this.usrClampShare(this.share);
        switch (event.key) {
            case "ArrowLeft": share -= 16 / this.width; break;
            case "ArrowRight": share += 16 / this.width; break;
            case "Home": share = 0; break;
            case "End": share = 1; break;
            case "Enter": share = 0.5; break;
            default: return;
        }
        event.preventDefault();
        event.stopPropagation();
        this.share = this.usrClampShare(share);
        this.usrSchedule();
    };

    /** Возвращает равную ширину панелей по двойному щелчку. */
    UsrCartographyLayout.prototype.usrReset = function() {
        this.share = 0.5;
        this.usrSchedule();
    };

    /** Освобождает подписки, захват указателя, карту и стили перед заменой дерева или закрытием. */
    UsrCartographyLayout.prototype.usrDetach = function() {
        if (!this.root) {
            return;
        }
        window.removeEventListener("resize", this.schedule);
        window.removeEventListener("blur", this.stopDrag);
        this.model.un("change:IsCardVisible", this.schedule, this.model);
        this.usrStopWaiting();
        if (this.observer) {
            this.observer.disconnect();
            this.observer = null;
        }
        if (this.frame !== null) {
            window.cancelAnimationFrame(this.frame);
            this.frame = null;
        }
        if (this.splitter) {
            this.usrStopDrag();
            for (var name in this.handlers) {
                this.splitter.removeEventListener(name, this.handlers[name]);
            }
            this.splitter = null;
        }
        if (this.map) {
            this.map.usrDestroy();
            this.map = null;
        }
        this.host.classList.remove("usr-cartography-host");
        this.root.classList.remove("usr-cartography-workspace--suspended");
        this.root.style.removeProperty("height");
        this.root.style.removeProperty("--usr-registry-share");
        this.root = this.host = null;
    };

    return UsrCartographyLayout;
});
