define("UsrCartographyLayout", ["UsrCartographyMap", "UsrCartographyPaneSplitter"], function(UsrCartographyMap, PaneSplitter) {
    "use strict";

    /**
     * Управляет тремя панелями, двумя разделителями и картой в экземпляре раздела.
     * @constructor
     * @param {Object} model Модель раздела с атрибутом IsCardVisible, событиями его изменения
     * и методами usrUpdateMapButton, usrLoadPageTabs, usrUnloadPageTabs. Необязательный метод
     * usrGetMapDataConfig задаёт источники данных карты.
     */
    function UsrCartographyLayout(model) {
        this.model = model;
        this.frame = null;
        this.beforeExpand = null;
        this.schedule = this.usrSchedule.bind(this);
        this.refresh = this.usrRefresh.bind(this);
        this.stopDrag = this.usrStopDrag.bind(this);
        this.columns = new PaneSplitter("vertical", this.schedule);
        this.rows = new PaneSplitter("horizontal", this.schedule);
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
            let ancestor = root;
            while (ancestor && ancestor !== document.body) {
                this.observer.observe(ancestor);
                ancestor = ancestor.parentElement;
            }
        }
        this.usrRefresh();
    };

    /** Объединяет изменения размеров и положения разделителей в один пересчёт на кадр. */
    UsrCartographyLayout.prototype.usrSchedule = function() {
        if (this.root && this.frame === null) {
            this.frame = window.requestAnimationFrame(this.refresh);
        }
    };

    /**
     * Определяет режим карты по фактическому положению разделителей, включая ручное перемещение.
     * @returns {boolean} Признак одновременного сворачивания реестра и нижней панели.
     */
    UsrCartographyLayout.prototype.usrIsMapExpanded = function() {
        return this.columns.share === 0 && this.rows.share === 1;
    };

    /** Запоминает обе доли перед расширением карты или восстанавливает их, включая крайние положения. */
    UsrCartographyLayout.prototype.usrToggleMap = function() {
        if (!this.root || this.model.get("IsCardVisible") === true) {
            return;
        }
        this.usrStopDrag();
        if (this.usrIsMapExpanded()) {
            // При ручном раскрытии карты прежние размеры хранят сами разделители.
            const previous = this.beforeExpand;
            this.columns.usrSetShare(previous ? previous.columns : this.columns.restoreShare);
            this.rows.usrSetShare(previous ? previous.rows : this.rows.restoreShare);
        } else {
            this.beforeExpand = { columns: this.columns.share, rows: this.rows.share };
            this.columns.usrSetShare(0);
            this.rows.usrSetShare(1);
        }
    };

    /** Подключает карту и разделители даже без настроек источников в разделе и ожидает недостающие узлы. */
    UsrCartographyLayout.prototype.usrAttachChildren = function() {
        if (!this.map) {
            const mapHost = this.root.querySelector(".usr-cartography-map");
            if (mapHost) {
                const config = typeof this.model.usrGetMapDataConfig === "function" ?
                    this.model.usrGetMapDataConfig() : undefined;
                this.map = new UsrCartographyMap(mapHost, config);
                if (this.observer) {
                    this.observer.observe(mapHost);
                }
            }
        }
        this.columns.usrAttach(this.root);
        this.rows.usrAttach(this.root);
        this.bottom = this.root.querySelector(".usr-cartography-bottom");
        // Вставка в готовую сетку не всегда меняет её размер.
        if (this.map && this.columns.bar && this.rows.bar && this.bottom) {
            this.usrStopWaiting();
        } else if (!this.pendingChildren && window.MutationObserver) {
            this.pendingChildren = new window.MutationObserver(this.schedule);
            this.pendingChildren.observe(this.root, { childList: true, subtree: true });
        }
    };

    /** Прекращает ожидание недостающих узлов после их появления или при закрытии раздела. */
    UsrCartographyLayout.prototype.usrStopWaiting = function() {
        if (this.pendingChildren) {
            this.pendingChildren.disconnect();
            this.pendingChildren = null;
        }
    };

    /** Применяет обе доли и отменяет сохранённую раскладку при ручном выходе из режима карты. */
    UsrCartographyLayout.prototype.usrApplySplitters = function() {
        this.columns.usrApply();
        this.rows.usrApply();
        const expanded = this.usrIsMapExpanded();
        if (!expanded) {
            this.beforeExpand = null;
        }
        this.model.usrUpdateMapButton(expanded);
    };

    /** Переключает встроенную и штатную карточки и подгоняет панели под видимую часть окна. */
    UsrCartographyLayout.prototype.usrRefresh = function() {
        this.frame = null;
        if (!this.root || !document.documentElement.contains(this.root)) {
            return;
        }
        if (!this.map || !this.columns.bar || !this.rows.bar || !this.bottom) {
            this.usrAttachChildren();
        }
        const suspended = this.model.get("IsCardVisible") === true;
        this.root.classList.toggle("usr-cartography-workspace--suspended", suspended);
        this.host.classList.toggle("usr-cartography-host", !suspended);
        if (suspended) {
            this.model.usrUnloadPageTabs();
            this.usrStopDrag();
            this.root.style.removeProperty("height");
            return;
        }
        const bounds = this.root.getBoundingClientRect();
        const height = Math.max(0, Math.floor(window.innerHeight - Math.max(0, bounds.top) - 12));
        this.usrApplySplitters();
        if (this.root.style.height !== height + "px") {
            this.root.style.height = height + "px";
        }
        if (this.map) {
            this.map.usrRefresh();
        }
        if (this.bottom && this.columns.share < 1 && this.rows.share < 1) {
            this.model.usrLoadPageTabs(this.bottom.id);
        }
    };

    /** Завершает оба захвата перед сменой режима или при потере окном фокуса. */
    UsrCartographyLayout.prototype.usrStopDrag = function() {
        this.columns.usrStopDrag();
        this.rows.usrStopDrag();
    };

    /** Освобождает подписки, захват указателя, карточку, карту и стили перед заменой дерева или закрытием. */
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
        this.columns.usrDetach();
        this.rows.usrDetach();
        this.model.usrUnloadPageTabs();
        this.bottom = null;
        if (this.map) {
            this.map.usrDestroy();
            this.map = null;
        }
        this.host.classList.remove("usr-cartography-host");
        this.root.classList.remove("usr-cartography-workspace--suspended");
        this.root.style.removeProperty("height");
        this.root = this.host = null;
    };

    return UsrCartographyLayout;
});
