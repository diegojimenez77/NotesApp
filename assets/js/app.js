/**
 * App — orquestador principal. Coordina módulos Storage, Notes, Tags, Search y UI.
 * Maneja el estado global en memoria y los event listeners.
 */
(function (global) {
    "use strict";

    const state = {
        notes: [],
        folders: [],
        activeTag: null,
        activeFolder: null,
        query: "",
        editingNoteId: null,
        draftTags: [],
        pendingDeleteId: null,
        pendingDeleteFolderId: null,
        pendingImport: null
    };

    const dom = {};

    function cacheDom() {
        dom.searchInput = document.getElementById("search-input");
        dom.sidebarToggle = document.getElementById("sidebar-toggle");
        dom.sidebar = document.getElementById("sidebar");
        dom.tagList = document.getElementById("tag-list");
        dom.storageIndicator = document.getElementById("storage-indicator");
        dom.folderList = document.getElementById("folder-list");
        dom.folderForm = document.getElementById("folder-form");
        dom.folderFormInput = document.getElementById("folder-form-input");
        dom.folderFormCancel = document.querySelector("[data-cancel-folder]");
        dom.createFolderButton = document.getElementById("create-folder-button");
        dom.notesHeading = document.getElementById("notes-heading");
        dom.notesCounter = document.getElementById("notes-counter");
        dom.notesGrid = document.getElementById("notes-grid");
        dom.emptyState = document.getElementById("empty-state");
        dom.createNoteButton = document.getElementById("create-note-button");

        dom.modal = document.getElementById("modal");
        dom.modalTitle = document.getElementById("modal-title");
        dom.noteForm = document.getElementById("note-form");
        dom.noteTitleInput = document.getElementById("note-title");
        dom.noteContentInput = document.getElementById("note-content");
        dom.noteTagInput = document.getElementById("note-tag-input");
        dom.tagChipsList = document.getElementById("tag-chips");
        dom.formChars = document.getElementById("note-form-chars");
        dom.formBytes = document.getElementById("note-form-bytes");

        dom.confirmModal = document.getElementById("confirm-modal");
        dom.confirmAccept = document.getElementById("confirm-accept");

        dom.exportButton = document.getElementById("export-button");
        dom.importButton = document.getElementById("import-button");
        dom.importModal = document.getElementById("import-modal");
        dom.importSummary = document.getElementById("import-summary");
        dom.importMerge = document.getElementById("import-merge");
        dom.importReplace = document.getElementById("import-replace");

        dom.toastContainer = document.getElementById("toast-container");
    }

    function saveState() {
        global.Storage.saveNotes(state.notes);
    }

    function getActiveFolderName() {
        if (!state.activeFolder || state.activeFolder === "__unfiled__") {
            return null;
        }
        const folder = global.Folders.findFolder(state.folders, state.activeFolder);
        return folder ? folder.name : null;
    }

    function render() {
        const sortedNotes = global.Notes.sortByUpdated(state.notes);
        const filtered = global.Search.filter(sortedNotes, {
            folder: state.activeFolder,
            tag: state.activeTag,
            query: state.query
        });

        global.UI.renderSidebar(
            dom.tagList,
            global.Tags.getAllTags(state.notes),
            state.notes.length,
            state.activeTag,
            handleSelectTag
        );

        const folderCounts = global.Folders.countNotesByFolder(state.notes);
        global.UI.renderFolders(
            dom.folderList,
            global.Folders.sortByName(state.folders),
            {
                byId: folderCounts.byId,
                unfiled: folderCounts.unfiled,
                total: state.notes.length
            },
            state.activeFolder,
            {
                onSelect: handleSelectFolder,
                onDrop: handleDropNoteOnFolder,
                onDelete: handleDeleteFolder,
                resolveTheme: function (folder) {
                    return global.Folders.getTheme(folder.colorIndex);
                }
            }
        );

        global.UI.updateHeading(
            dom.notesHeading,
            dom.notesCounter,
            {
                activeTag: state.activeTag,
                activeFolder: state.activeFolder,
                folderName: getActiveFolderName()
            },
            filtered.length
        );

        const themeByFolder = new Map();
        state.folders.forEach(function (folder) {
            themeByFolder.set(folder.id, global.Folders.getTheme(folder.colorIndex));
        });

        global.UI.renderNotesGrid(
            dom.notesGrid,
            filtered,
            dom.emptyState,
            {
                onEdit: handleEditNote,
                onDelete: handleRequestDelete
            },
            function (note) {
                if (!note.folderId) {
                    return null;
                }
                return themeByFolder.get(note.folderId) || null;
            }
        );

        global.UI.renderStorageIndicator(dom.storageIndicator, global.Storage.getUsage());
    }

    /* ---------------------- Tag & Search handlers ---------------------- */

    function handleSelectTag(tagName) {
        state.activeTag = tagName;
        closeSidebarOnMobile();
        render();
    }

    function handleSearchInput(event) {
        state.query = event.target.value || "";
        render();
    }

    /* ------------------------ Modal (form) logic ------------------------ */

    function resetForm() {
        dom.noteForm.reset();
        dom.noteTagInput.value = "";
        state.editingNoteId = null;
        state.draftTags = [];
        global.UI.renderFormChips(dom.tagChipsList, state.draftTags, handleRemoveDraftTag);
        updateFormCounter();
    }

    function formatBytesShort(bytes) {
        if (bytes < 1024) {
            return bytes + " B";
        }
        const kb = bytes / 1024;
        if (kb < 1024) {
            return kb.toFixed(kb >= 100 ? 0 : 1) + " KB";
        }
        const mb = kb / 1024;
        return mb.toFixed(mb >= 10 ? 1 : 2) + " MB";
    }

    function updateFormCounter() {
        const title = dom.noteTitleInput.value || "";
        const content = dom.noteContentInput.value || "";
        const combined = title + content;
        const chars = Array.from(combined).length;
        const bytes = global.Storage.getByteSize(combined);
        dom.formChars.textContent = chars.toLocaleString("es-ES");
        dom.formBytes.textContent = formatBytesShort(bytes);
    }

    function openCreateModal() {
        resetForm();
        dom.modalTitle.textContent = "Nueva nota";
        global.UI.openModal(dom.modal, dom.noteTitleInput);
    }

    function openEditModal(noteId) {
        const note = global.Notes.findNote(state.notes, noteId);
        if (!note) {
            return;
        }
        resetForm();
        state.editingNoteId = note.id;
        dom.modalTitle.textContent = "Editar nota";
        dom.noteTitleInput.value = note.title;
        dom.noteContentInput.value = note.content;
        state.draftTags = note.tags.slice();
        global.UI.renderFormChips(dom.tagChipsList, state.draftTags, handleRemoveDraftTag);
        updateFormCounter();
        global.UI.openModal(dom.modal, dom.noteTitleInput);
    }

    function closeNoteModal() {
        global.UI.closeModal(dom.modal);
        resetForm();
    }

    function handleEditNote(noteId) {
        openEditModal(noteId);
    }

    function handleAddDraftTag(rawValue) {
        const updated = global.Tags.addTag(state.draftTags, rawValue);
        if (updated.length === state.draftTags.length) {
            dom.noteTagInput.value = "";
            return;
        }
        state.draftTags = updated;
        dom.noteTagInput.value = "";
        global.UI.renderFormChips(dom.tagChipsList, state.draftTags, handleRemoveDraftTag);
    }

    function handleRemoveDraftTag(tagName) {
        state.draftTags = global.Tags.removeTag(state.draftTags, tagName);
        global.UI.renderFormChips(dom.tagChipsList, state.draftTags, handleRemoveDraftTag);
    }

    function handleTagInputKeydown(event) {
        if (event.key === "Enter" || event.key === ",") {
            event.preventDefault();
            handleAddDraftTag(dom.noteTagInput.value);
            return;
        }
        if (event.key === "Backspace" && dom.noteTagInput.value === "" && state.draftTags.length > 0) {
            const last = state.draftTags[state.draftTags.length - 1];
            handleRemoveDraftTag(last);
        }
    }

    function handleTagInputBlur() {
        if (dom.noteTagInput.value.trim() !== "") {
            handleAddDraftTag(dom.noteTagInput.value);
        }
    }

    function handleSubmitNote(event) {
        event.preventDefault();

        if (dom.noteTagInput.value.trim() !== "") {
            handleAddDraftTag(dom.noteTagInput.value);
        }

        const payload = {
            title: dom.noteTitleInput.value,
            content: dom.noteContentInput.value,
            tags: state.draftTags
        };

        if (!payload.title.trim()) {
            global.UI.showToast(dom.toastContainer, "El título es obligatorio", "error");
            dom.noteTitleInput.focus();
            return;
        }

        let result;
        let isNew = false;
        if (state.editingNoteId) {
            result = global.Notes.updateNote(state.notes, state.editingNoteId, payload);
        } else {
            result = global.Notes.createNote(state.notes, payload);
            isNew = true;
        }

        if (!result.success) {
            global.UI.showToast(dom.toastContainer, "No se pudo guardar la nota", "error");
            return;
        }

        state.notes = result.notes;

        if (state.activeTag && state.draftTags.indexOf(state.activeTag) === -1) {
            state.activeTag = null;
        }

        saveState();
        render();
        closeNoteModal();
        global.UI.showToast(
            dom.toastContainer,
            isNew ? "Nota creada" : "Nota actualizada",
            "success"
        );
    }

    /* ----------------------- Delete confirmation ----------------------- */

    function handleRequestDelete(noteId) {
        state.pendingDeleteId = noteId;
        global.UI.openModal(dom.confirmModal, dom.confirmAccept);
    }

    function closeConfirmModal() {
        global.UI.closeModal(dom.confirmModal);
        state.pendingDeleteId = null;
    }

    function handleConfirmDelete() {
        const id = state.pendingDeleteId;
        if (!id) {
            closeConfirmModal();
            return;
        }
        const result = global.Notes.deleteNote(state.notes, id);
        if (!result.success) {
            closeConfirmModal();
            global.UI.showToast(dom.toastContainer, "No se encontró la nota", "error");
            return;
        }
        state.notes = result.notes;

        if (state.activeTag) {
            const tagStillExists = global.Tags.getAllTags(state.notes).some(function (tag) {
                return tag.name === state.activeTag;
            });
            if (!tagStillExists) {
                state.activeTag = null;
            }
        }

        saveState();
        render();
        closeConfirmModal();
        global.UI.showToast(dom.toastContainer, "Nota eliminada", "success");
    }

    /* ------------------------ Folders handlers ------------------------ */

    function saveFoldersState() {
        global.Storage.saveFolders(state.folders);
    }

    function handleSelectFolder(folderSelection) {
        state.activeFolder = folderSelection;
        closeSidebarOnMobile();
        render();
    }

    function openFolderForm() {
        dom.folderForm.hidden = false;
        dom.createFolderButton.setAttribute("aria-expanded", "true");
        dom.folderFormInput.value = "";
        window.setTimeout(function () {
            dom.folderFormInput.focus();
        }, 50);
    }

    function closeFolderForm() {
        dom.folderForm.hidden = true;
        dom.createFolderButton.setAttribute("aria-expanded", "false");
        dom.folderFormInput.value = "";
    }

    function toggleFolderForm() {
        if (dom.folderForm.hidden) {
            openFolderForm();
        } else {
            closeFolderForm();
        }
    }

    function handleSubmitFolder(event) {
        event.preventDefault();
        const name = dom.folderFormInput.value;
        const result = global.Folders.createFolder(state.folders, name);
        if (!result.success) {
            const messages = {
                "missing-name": "Indica un nombre para la carpeta",
                duplicate: "Ya existe una carpeta con ese nombre"
            };
            global.UI.showToast(
                dom.toastContainer,
                messages[result.reason] || "No se pudo crear la carpeta",
                "error"
            );
            dom.folderFormInput.focus();
            return;
        }
        state.folders = result.folders;
        saveFoldersState();
        closeFolderForm();
        render();
        global.UI.showToast(dom.toastContainer, 'Carpeta "' + result.folder.name + '" creada', "success");
    }

    function handleDeleteFolder(folderId) {
        const folder = global.Folders.findFolder(state.folders, folderId);
        if (!folder) {
            return;
        }
        const detach = global.Folders.detachNotesFromFolder(state.notes, folderId);
        if (detach.changed) {
            state.notes = detach.notes;
            global.Storage.saveNotes(state.notes);
        }
        const result = global.Folders.deleteFolder(state.folders, folderId);
        if (!result.success) {
            return;
        }
        state.folders = result.folders;
        saveFoldersState();
        if (state.activeFolder === folderId) {
            state.activeFolder = null;
        }
        render();
        global.UI.showToast(
            dom.toastContainer,
            'Carpeta "' + folder.name + '" eliminada',
            "success"
        );
    }

    function handleDropNoteOnFolder(folderId, noteId) {
        const result = global.Folders.assignNoteToFolder(state.notes, noteId, folderId);
        if (!result.success) {
            return;
        }
        state.notes = result.notes;
        global.Storage.saveNotes(state.notes);
        render();
        const folder = folderId
            ? global.Folders.findFolder(state.folders, folderId)
            : null;
        const destination = folder ? folder.name : "Sin carpeta";
        global.UI.showToast(
            dom.toastContainer,
            'Nota movida a "' + destination + '"',
            "success"
        );
    }

    /* ------------------------ Backup handlers ------------------------ */

    function handleExport() {
        if (state.notes.length === 0) {
            global.UI.showToast(dom.toastContainer, "No hay notas que exportar", "error");
            return;
        }
        try {
            const result = global.Backup.exportNotes(state.notes);
            global.UI.showToast(
                dom.toastContainer,
                "Exportadas " + state.notes.length + " notas (" + formatBytesShort(result.bytes) + ")",
                "success"
            );
        } catch (error) {
            global.UI.showToast(dom.toastContainer, "No se pudo exportar", "error");
        }
    }

    function openImportModal(importedNotes, skipped) {
        state.pendingImport = importedNotes;
        const baseMessage =
            "Se han detectado " +
            importedNotes.length +
            " nota" +
            (importedNotes.length === 1 ? "" : "s") +
            " válida" +
            (importedNotes.length === 1 ? "" : "s") +
            " en el archivo.";
        const skippedMessage =
            skipped > 0
                ? " Se ignorarán " + skipped + " entrada" + (skipped === 1 ? "" : "s") + " con formato incorrecto."
                : "";
        dom.importSummary.textContent = baseMessage + skippedMessage;
        global.UI.openModal(dom.importModal, dom.importMerge);
    }

    function closeImportModal() {
        global.UI.closeModal(dom.importModal);
        state.pendingImport = null;
    }

    function handleImport() {
        global.Backup.pickFile()
            .then(function (file) {
                if (!file) {
                    return null;
                }
                return global.Backup.readFile(file);
            })
            .then(function (text) {
                if (text === null) {
                    return;
                }
                const parsed = global.Backup.parseImportText(text);
                if (!parsed.success) {
                    const reasons = {
                        "invalid-json": "El archivo no es un JSON válido",
                        "invalid-format": "El archivo no contiene notas reconocibles",
                        "empty": "El archivo no contiene notas válidas"
                    };
                    global.UI.showToast(
                        dom.toastContainer,
                        reasons[parsed.reason] || "No se pudo importar",
                        "error"
                    );
                    return;
                }
                openImportModal(parsed.notes, parsed.skipped || 0);
            })
            .catch(function () {
                global.UI.showToast(dom.toastContainer, "No se pudo leer el archivo", "error");
            });
    }

    function finalizeImport(resultNotes, successMessage) {
        state.notes = resultNotes;
        if (state.activeTag) {
            const tagStillExists = global.Tags.getAllTags(state.notes).some(function (tag) {
                return tag.name === state.activeTag;
            });
            if (!tagStillExists) {
                state.activeTag = null;
            }
        }
        const saved = global.Storage.saveNotes(state.notes);
        if (!saved) {
            global.UI.showToast(
                dom.toastContainer,
                "Importado en memoria, pero no cabe en el almacenamiento",
                "error"
            );
        } else {
            global.UI.showToast(dom.toastContainer, successMessage, "success");
        }
        render();
        closeImportModal();
    }

    function handleImportMerge() {
        if (!state.pendingImport) {
            closeImportModal();
            return;
        }
        const result = global.Backup.mergeNotes(state.notes, state.pendingImport);
        const message =
            "Fusionadas: " +
            result.added +
            " nuevas, " +
            result.updated +
            " actualizadas";
        finalizeImport(result.notes, message);
    }

    function handleImportReplace() {
        if (!state.pendingImport) {
            closeImportModal();
            return;
        }
        const result = global.Backup.replaceNotes(state.pendingImport);
        finalizeImport(result.notes, "Notas reemplazadas: " + result.notes.length);
    }

    /* ------------------------ Sidebar (mobile) ------------------------ */

    function toggleSidebar() {
        const isOpen = dom.sidebar.classList.toggle("sidebar--open");
        dom.sidebarToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    }

    function closeSidebarOnMobile() {
        if (window.matchMedia("(max-width: 960px)").matches) {
            dom.sidebar.classList.remove("sidebar--open");
            dom.sidebarToggle.setAttribute("aria-expanded", "false");
        }
    }

    /* ----------------------------- Events ----------------------------- */

    function attachEvents() {
        dom.searchInput.addEventListener("input", handleSearchInput);

        dom.createNoteButton.addEventListener("click", function (event) {
            event.preventDefault();
            openCreateModal();
        });

        dom.noteForm.addEventListener("submit", handleSubmitNote);
        dom.noteTagInput.addEventListener("keydown", handleTagInputKeydown);
        dom.noteTagInput.addEventListener("blur", handleTagInputBlur);

        dom.noteTitleInput.addEventListener("input", updateFormCounter);
        dom.noteContentInput.addEventListener("input", updateFormCounter);

        const closeModalButtons = document.querySelectorAll("[data-close-modal]");
        closeModalButtons.forEach(function (button) {
            button.addEventListener("click", function (event) {
                event.preventDefault();
                closeNoteModal();
            });
        });

        const closeConfirmButtons = document.querySelectorAll("[data-close-confirm]");
        closeConfirmButtons.forEach(function (button) {
            button.addEventListener("click", function (event) {
                event.preventDefault();
                closeConfirmModal();
            });
        });

        dom.confirmAccept.addEventListener("click", function (event) {
            event.preventDefault();
            handleConfirmDelete();
        });

        dom.sidebarToggle.addEventListener("click", function (event) {
            event.preventDefault();
            toggleSidebar();
        });

        dom.createFolderButton.addEventListener("click", function (event) {
            event.preventDefault();
            toggleFolderForm();
        });

        dom.folderForm.addEventListener("submit", handleSubmitFolder);

        dom.folderFormCancel.addEventListener("click", function (event) {
            event.preventDefault();
            closeFolderForm();
        });

        dom.folderFormInput.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                event.preventDefault();
                closeFolderForm();
            }
        });

        dom.exportButton.addEventListener("click", function (event) {
            event.preventDefault();
            handleExport();
        });

        dom.importButton.addEventListener("click", function (event) {
            event.preventDefault();
            handleImport();
        });

        dom.importMerge.addEventListener("click", function (event) {
            event.preventDefault();
            handleImportMerge();
        });

        dom.importReplace.addEventListener("click", function (event) {
            event.preventDefault();
            handleImportReplace();
        });

        const closeImportButtons = document.querySelectorAll("[data-close-import]");
        closeImportButtons.forEach(function (button) {
            button.addEventListener("click", function (event) {
                event.preventDefault();
                closeImportModal();
            });
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") {
                if (!dom.modal.hidden) {
                    closeNoteModal();
                }
                if (!dom.confirmModal.hidden) {
                    closeConfirmModal();
                }
                if (!dom.importModal.hidden) {
                    closeImportModal();
                }
            }
        });
    }

    /* -------------------------- Initialization -------------------------- */

    function init() {
        cacheDom();
        state.notes = global.Storage.loadNotes();
        const loadedFolders = global.Storage.loadFolders();
        const ensured = global.Folders.ensureColors(loadedFolders);
        state.folders = ensured.folders;
        if (ensured.changed) {
            global.Storage.saveFolders(state.folders);
        }
        attachEvents();
        render();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})(window);
