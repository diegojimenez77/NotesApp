/**
 * Search module — filtrado de notas por etiqueta y/o texto libre.
 */
(function (global) {
    "use strict";

    function normalizeText(value) {
        if (typeof value !== "string") {
            return "";
        }
        return value
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }

    function filterByTag(notes, tag) {
        const normalized = global.Tags.normalizeTag(tag);
        if (!normalized) {
            return notes.slice();
        }
        return notes.filter(function (note) {
            if (!Array.isArray(note.tags)) {
                return false;
            }
            return note.tags.indexOf(normalized) !== -1;
        });
    }

    function filterByText(notes, query) {
        const term = normalizeText(query).trim();
        if (!term) {
            return notes.slice();
        }
        return notes.filter(function (note) {
            const haystacks = [
                normalizeText(note.title),
                normalizeText(note.content),
                (note.tags || []).map(normalizeText).join(" ")
            ];
            return haystacks.some(function (haystack) {
                return haystack.indexOf(term) !== -1;
            });
        });
    }

    function filterByFolder(notes, folderSelection) {
        if (!folderSelection) {
            return notes.slice();
        }
        if (folderSelection === "__unfiled__") {
            return notes.filter(function (note) {
                return !note.folderId;
            });
        }
        return notes.filter(function (note) {
            return note.folderId === folderSelection;
        });
    }

    function filter(notes, options) {
        const opts = options || {};
        let result = notes.slice();
        if (opts.folder) {
            result = filterByFolder(result, opts.folder);
        }
        if (opts.tag) {
            result = filterByTag(result, opts.tag);
        }
        if (opts.query) {
            result = filterByText(result, opts.query);
        }
        return result;
    }

    global.Search = {
        filterByTag: filterByTag,
        filterByText: filterByText,
        filterByFolder: filterByFolder,
        filter: filter
    };
})(window);
