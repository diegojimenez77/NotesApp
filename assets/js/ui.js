/**
 * UI module — construcción y actualización del DOM con createElement/appendChild.
 * Sin innerHTML. Todos los textos visibles en español.
 */
(function (global) {
    "use strict";

    const DATE_FORMATTER = new Intl.DateTimeFormat("es-ES", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
    });

    function el(tag, className, textContent) {
        const node = document.createElement(tag);
        if (className) {
            node.className = className;
        }
        if (textContent !== undefined && textContent !== null) {
            node.textContent = String(textContent);
        }
        return node;
    }

    function clearChildren(node) {
        while (node.firstChild) {
            node.removeChild(node.firstChild);
        }
    }

    function formatDate(isoString) {
        if (!isoString) {
            return "";
        }
        const date = new Date(isoString);
        if (isNaN(date.getTime())) {
            return "";
        }
        return DATE_FORMATTER.format(date);
    }

    function formatCounter(count) {
        if (count === 1) {
            return "1 nota";
        }
        return count + " notas";
    }

    /* ----------------------------- CHIPS ----------------------------- */

    function createCardChip(tagName) {
        const chip = el("li", "chip");
        chip.appendChild(el("span", "chip__label", tagName));
        return chip;
    }

    function createRemovableChip(tagName, onRemove) {
        const chip = el("li", "chip");
        chip.appendChild(el("span", "chip__label", tagName));
        const removeButton = el("button", "chip__remove", "×");
        removeButton.type = "button";
        removeButton.setAttribute("aria-label", "Quitar etiqueta " + tagName);
        removeButton.addEventListener("click", function () {
            onRemove(tagName);
        });
        chip.appendChild(removeButton);
        return chip;
    }

    /* --------------------------- NOTE CARD --------------------------- */

    function renderNoteCard(note, handlers, theme) {
        const card = el("article", "note-card");
        card.setAttribute("data-note-id", note.id);
        card.tabIndex = 0;
        card.draggable = true;

        if (theme) {
            card.style.setProperty("--note-card-bg1", theme.bg1);
            card.style.setProperty("--note-card-bg2", theme.bg2);
            card.style.setProperty("--note-card-accent", theme.accent);
            card.style.setProperty("--note-card-accent-2", theme.accent);
        }

        card.addEventListener("dragstart", function (event) {
            if (event.dataTransfer) {
                event.dataTransfer.setData("text/plain", note.id);
                event.dataTransfer.setData("application/x-atelier-note-id", note.id);
                event.dataTransfer.effectAllowed = "move";
            }
            card.classList.add("note-card--dragging");
        });

        card.addEventListener("dragend", function () {
            card.classList.remove("note-card--dragging");
        });

        const header = el("header", "note-card__header");
        header.appendChild(el("h3", "note-card__title", note.title));

        const actions = el("div", "note-card__actions");

        const editButton = el("button", "note-card__action", "✎");
        editButton.type = "button";
        editButton.setAttribute("aria-label", "Editar nota");
        editButton.addEventListener("click", function (event) {
            event.stopPropagation();
            handlers.onEdit(note.id);
        });
        actions.appendChild(editButton);

        const deleteButton = el("button", "note-card__action note-card__action--danger", "🗑");
        deleteButton.type = "button";
        deleteButton.setAttribute("aria-label", "Eliminar nota");
        deleteButton.addEventListener("click", function (event) {
            event.stopPropagation();
            handlers.onDelete(note.id);
        });
        actions.appendChild(deleteButton);

        header.appendChild(actions);
        card.appendChild(header);

        if (note.content) {
            card.appendChild(el("p", "note-card__content", note.content));
        }

        const footer = el("footer", "note-card__footer");

        if (Array.isArray(note.tags) && note.tags.length > 0) {
            const tagList = el("ul", "note-card__tags");
            note.tags.forEach(function (tag) {
                tagList.appendChild(createCardChip(tag));
            });
            footer.appendChild(tagList);
        }

        const dateLabel = note.updatedAt && note.updatedAt !== note.createdAt
            ? "Editada el " + formatDate(note.updatedAt)
            : "Creada el " + formatDate(note.createdAt);
        footer.appendChild(el("time", "note-card__date", dateLabel));

        card.appendChild(footer);

        card.addEventListener("click", function () {
            handlers.onEdit(note.id);
        });
        card.addEventListener("keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                handlers.onEdit(note.id);
            }
        });

        return card;
    }

    function renderNotesGrid(container, notes, emptyStateNode, handlers, getTheme) {
        clearChildren(container);
        if (notes.length === 0) {
            emptyStateNode.hidden = false;
            return;
        }
        emptyStateNode.hidden = true;
        notes.forEach(function (note) {
            const theme = typeof getTheme === "function" ? getTheme(note) : null;
            container.appendChild(renderNoteCard(note, handlers, theme));
        });
    }

    /* ------------------------------ SIDEBAR ------------------------------ */

    function renderSidebarItem(label, count, isActive, onSelect) {
        const item = el("li", "tag-list__item" + (isActive ? " tag-list__item--active" : ""));
        item.setAttribute("role", "button");
        item.tabIndex = 0;

        item.appendChild(el("span", "tag-list__name", label));
        if (typeof count === "number") {
            item.appendChild(el("span", "tag-list__count", String(count)));
        }

        const activate = function () {
            onSelect();
        };
        item.addEventListener("click", activate);
        item.addEventListener("keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                activate();
            }
        });
        return item;
    }

    function renderSidebar(listNode, tags, totalCount, activeTag, onSelectTag) {
        clearChildren(listNode);

        listNode.appendChild(
            renderSidebarItem("Todas", totalCount, !activeTag, function () {
                onSelectTag(null);
            })
        );

        if (tags.length === 0) {
            const emptyItem = el("li", "tag-list__item");
            emptyItem.style.cursor = "default";
            emptyItem.appendChild(el("span", "tag-list__name", "Sin etiquetas aún"));
            listNode.appendChild(emptyItem);
            return;
        }

        tags.forEach(function (tag) {
            const isActive = activeTag === tag.name;
            listNode.appendChild(
                renderSidebarItem(tag.name, tag.count, isActive, function () {
                    onSelectTag(tag.name);
                })
            );
        });
    }

    /* ------------------------------ FOLDERS ------------------------------ */

    function readDraggedNoteId(event) {
        if (!event.dataTransfer) {
            return null;
        }
        const typed = event.dataTransfer.getData("application/x-atelier-note-id");
        if (typed) {
            return typed;
        }
        return event.dataTransfer.getData("text/plain") || null;
    }

    function attachDropBehavior(item, selection, onDrop) {
        item.addEventListener("dragover", function (event) {
            event.preventDefault();
            if (event.dataTransfer) {
                event.dataTransfer.dropEffect = "move";
            }
            item.classList.add("folder-list__item--drop");
        });

        item.addEventListener("dragenter", function (event) {
            event.preventDefault();
            item.classList.add("folder-list__item--drop");
        });

        item.addEventListener("dragleave", function (event) {
            if (event.currentTarget.contains(event.relatedTarget)) {
                return;
            }
            item.classList.remove("folder-list__item--drop");
        });

        item.addEventListener("drop", function (event) {
            event.preventDefault();
            item.classList.remove("folder-list__item--drop");
            const noteId = readDraggedNoteId(event);
            if (noteId) {
                onDrop(selection, noteId);
            }
        });
    }

    function renderFolderItem(config) {
        const item = el(
            "li",
            "folder-list__item" + (config.isActive ? " folder-list__item--active" : "")
        );
        item.setAttribute("role", "button");
        item.tabIndex = 0;
        if (config.folderId) {
            item.setAttribute("data-folder-id", config.folderId);
        }

        const icon = el("span", "folder-list__icon");
        icon.setAttribute("aria-hidden", "true");
        if (config.theme) {
            icon.classList.add("folder-list__icon--dot");
            icon.style.backgroundColor = config.theme.accent;
        } else {
            icon.textContent = config.icon || "📁";
        }
        item.appendChild(icon);

        item.appendChild(el("span", "folder-list__name", config.label));

        if (typeof config.count === "number") {
            item.appendChild(el("span", "folder-list__count", String(config.count)));
        }

        if (config.onDelete) {
            const deleteButton = el("button", "folder-list__delete", "×");
            deleteButton.type = "button";
            deleteButton.setAttribute("aria-label", "Eliminar carpeta " + config.label);
            deleteButton.addEventListener("click", function (event) {
                event.stopPropagation();
                config.onDelete();
            });
            item.appendChild(deleteButton);
        }

        const activate = function () {
            config.onSelect();
        };
        item.addEventListener("click", activate);
        item.addEventListener("keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                activate();
            }
        });

        attachDropBehavior(item, config.dropTarget, config.onDrop);

        return item;
    }

    function renderFolders(listNode, folders, counts, activeFolder, handlers) {
        clearChildren(listNode);

        const totalNotes = counts.total;

        listNode.appendChild(
            renderFolderItem({
                folderId: null,
                label: "Todas las notas",
                icon: "✳",
                count: totalNotes,
                isActive: !activeFolder,
                dropTarget: null,
                onSelect: function () {
                    handlers.onSelect(null);
                },
                onDrop: function (target, noteId) {
                    handlers.onDrop(null, noteId);
                }
            })
        );

        listNode.appendChild(
            renderFolderItem({
                folderId: "__unfiled__",
                label: "Sin carpeta",
                icon: "◯",
                count: counts.unfiled,
                isActive: activeFolder === "__unfiled__",
                dropTarget: "__unfiled__",
                onSelect: function () {
                    handlers.onSelect("__unfiled__");
                },
                onDrop: function (target, noteId) {
                    handlers.onDrop(null, noteId);
                }
            })
        );

        if (folders.length === 0) {
            const empty = el("li", "folder-list__empty");
            empty.textContent = "Crea tu primera carpeta con el botón +";
            listNode.appendChild(empty);
            return;
        }

        folders.forEach(function (folder) {
            const theme = handlers.resolveTheme ? handlers.resolveTheme(folder) : null;
            listNode.appendChild(
                renderFolderItem({
                    folderId: folder.id,
                    label: folder.name,
                    icon: "📁",
                    theme: theme,
                    count: counts.byId.get(folder.id) || 0,
                    isActive: activeFolder === folder.id,
                    dropTarget: folder.id,
                    onSelect: function () {
                        handlers.onSelect(folder.id);
                    },
                    onDrop: function (target, noteId) {
                        handlers.onDrop(target, noteId);
                    },
                    onDelete: function () {
                        handlers.onDelete(folder.id);
                    }
                })
            );
        });
    }

    /* ----------------------------- HEADING ----------------------------- */

    function updateHeading(headingNode, counterNode, options, total) {
        const opts = options || {};
        let heading = "Todas las notas";
        if (opts.folderName) {
            heading = "Carpeta: " + opts.folderName;
        } else if (opts.activeFolder === "__unfiled__") {
            heading = "Sin carpeta";
        } else if (opts.activeTag) {
            heading = "Etiqueta: " + opts.activeTag;
        }
        headingNode.textContent = heading;
        counterNode.textContent = formatCounter(total);
    }

    /* ----------------------------- MODAL ----------------------------- */

    function openModal(modalNode, focusTargetNode) {
        modalNode.hidden = false;
        document.body.style.overflow = "hidden";
        if (focusTargetNode && typeof focusTargetNode.focus === "function") {
            window.setTimeout(function () {
                focusTargetNode.focus();
            }, 50);
        }
    }

    function closeModal(modalNode) {
        modalNode.hidden = true;
        document.body.style.overflow = "";
    }

    /* ------------------------ FORM TAG CHIPS ------------------------ */

    function renderFormChips(listNode, tags, onRemove) {
        clearChildren(listNode);
        tags.forEach(function (tag) {
            listNode.appendChild(createRemovableChip(tag, onRemove));
        });
    }

    /* ------------------------ STORAGE INDICATOR ------------------------ */

    const SVG_NS = "http://www.w3.org/2000/svg";

    function svgEl(tag, attrs) {
        const node = document.createElementNS(SVG_NS, tag);
        if (attrs) {
            Object.keys(attrs).forEach(function (key) {
                node.setAttribute(key, String(attrs[key]));
            });
        }
        return node;
    }

    function formatBytes(bytes) {
        if (!bytes || bytes < 1024) {
            return (bytes || 0) + " B";
        }
        const kb = bytes / 1024;
        if (kb < 1024) {
            return kb.toFixed(kb >= 100 ? 0 : 1) + " KB";
        }
        const mb = kb / 1024;
        return mb.toFixed(mb >= 10 ? 1 : 2) + " MB";
    }

    function getStorageStatus(freePercent) {
        if (freePercent <= 15) {
            return "danger";
        }
        if (freePercent <= 40) {
            return "warning";
        }
        return "ok";
    }

    function renderStorageIndicator(container, usage) {
        clearChildren(container);

        const freePercent = usage.freePercent;
        const status = getStorageStatus(freePercent);
        container.classList.remove(
            "storage-indicator--ok",
            "storage-indicator--warning",
            "storage-indicator--danger"
        );
        container.classList.add("storage-indicator--" + status);

        container.appendChild(el("h2", "storage-indicator__title", "Almacenamiento"));

        const body = el("div", "storage-indicator__body");

        const chartWrapper = el("div", "storage-indicator__chart");

        const radius = 42;
        const circumference = 2 * Math.PI * radius;
        const dashFree = (freePercent / 100) * circumference;

        const svg = svgEl("svg", {
            class: "storage-indicator__svg",
            viewBox: "0 0 100 100",
            "aria-hidden": "true",
            focusable: "false"
        });

        svg.appendChild(
            svgEl("circle", {
                class: "storage-indicator__track",
                cx: 50,
                cy: 50,
                r: radius,
                fill: "none",
                "stroke-width": 10
            })
        );

        svg.appendChild(
            svgEl("circle", {
                class: "storage-indicator__progress",
                cx: 50,
                cy: 50,
                r: radius,
                fill: "none",
                "stroke-width": 10,
                "stroke-dasharray": circumference.toFixed(2),
                "stroke-dashoffset": (circumference - dashFree).toFixed(2)
            })
        );

        chartWrapper.appendChild(svg);

        const center = el("div", "storage-indicator__center", Math.round(freePercent) + "%");
        chartWrapper.appendChild(center);

        body.appendChild(chartWrapper);

        const info = el("div", "storage-indicator__info");
        info.appendChild(el("span", "storage-indicator__label", "Memoria libre"));
        info.appendChild(
            el(
                "span",
                "storage-indicator__value",
                formatBytes(usage.freeBytes) + " de " + formatBytes(usage.limitBytes)
            )
        );
        info.appendChild(
            el("span", "storage-indicator__value", "Usado: " + formatBytes(usage.usedBytes))
        );

        body.appendChild(info);
        container.appendChild(body);

        const ariaLabel =
            "Memoria libre: " + Math.round(freePercent) + " por ciento. " +
            formatBytes(usage.freeBytes) + " de " + formatBytes(usage.limitBytes) + " disponibles.";
        container.setAttribute("aria-label", ariaLabel);
    }

    /* ------------------------------ TOAST ------------------------------ */

    function showToast(containerNode, message, variant) {
        const toast = el("div", "toast" + (variant ? " toast--" + variant : ""), message);
        toast.setAttribute("role", "status");
        containerNode.appendChild(toast);
        window.setTimeout(function () {
            if (toast.parentNode === containerNode) {
                containerNode.removeChild(toast);
            }
        }, 2800);
    }

    global.UI = {
        clearChildren: clearChildren,
        renderNotesGrid: renderNotesGrid,
        renderSidebar: renderSidebar,
        renderFolders: renderFolders,
        renderFormChips: renderFormChips,
        renderStorageIndicator: renderStorageIndicator,
        updateHeading: updateHeading,
        openModal: openModal,
        closeModal: closeModal,
        showToast: showToast
    };
})(window);
