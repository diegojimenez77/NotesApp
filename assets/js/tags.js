/**
 * Tags module — utilidades para manipular etiquetas.
 * Las etiquetas se almacenan normalizadas (trim + lowercase).
 */
(function (global) {
    "use strict";

    function normalizeTag(tag) {
        if (typeof tag !== "string") {
            return "";
        }
        return tag.trim().toLowerCase();
    }

    function sanitizeTags(tags) {
        if (!Array.isArray(tags)) {
            return [];
        }
        const seen = new Set();
        const result = [];
        tags.forEach(function (tag) {
            const normalized = normalizeTag(tag);
            if (normalized && !seen.has(normalized)) {
                seen.add(normalized);
                result.push(normalized);
            }
        });
        return result;
    }

    function addTag(tags, tag) {
        const normalized = normalizeTag(tag);
        if (!normalized) {
            return tags.slice();
        }
        if (tags.indexOf(normalized) !== -1) {
            return tags.slice();
        }
        const updated = tags.slice();
        updated.push(normalized);
        return updated;
    }

    function removeTag(tags, tag) {
        const normalized = normalizeTag(tag);
        return tags.filter(function (existing) {
            return existing !== normalized;
        });
    }

    function getAllTags(notes) {
        const counts = new Map();
        notes.forEach(function (note) {
            if (!Array.isArray(note.tags)) {
                return;
            }
            note.tags.forEach(function (tag) {
                const normalized = normalizeTag(tag);
                if (!normalized) {
                    return;
                }
                counts.set(normalized, (counts.get(normalized) || 0) + 1);
            });
        });
        const result = [];
        counts.forEach(function (count, name) {
            result.push({ name: name, count: count });
        });
        result.sort(function (a, b) {
            return a.name.localeCompare(b.name, "es");
        });
        return result;
    }

    global.Tags = {
        normalizeTag: normalizeTag,
        sanitizeTags: sanitizeTags,
        addTag: addTag,
        removeTag: removeTag,
        getAllTags: getAllTags
    };
})(window);
