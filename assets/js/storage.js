/**
 * Storage module — persistencia de notas en localStorage.
 * Expone un objeto global `Storage` con API de lectura/escritura.
 */
(function (global) {
    "use strict";

    const STORAGE_KEY = "atelier.notes.v1";
    const FOLDERS_KEY = "atelier.folders.v1";
    const STORAGE_LIMIT_BYTES = 5 * 1024 * 1024;

    function loadNotes() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                return [];
            }
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) {
                return [];
            }
            return parsed;
        } catch (error) {
            return [];
        }
    }

    function saveNotes(notes) {
        try {
            const serialized = JSON.stringify(notes);
            localStorage.setItem(STORAGE_KEY, serialized);
            return true;
        } catch (error) {
            return false;
        }
    }

    function clearNotes() {
        localStorage.removeItem(STORAGE_KEY);
    }

    function loadFolders() {
        try {
            const raw = localStorage.getItem(FOLDERS_KEY);
            if (!raw) {
                return [];
            }
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) {
                return [];
            }
            return parsed;
        } catch (error) {
            return [];
        }
    }

    function saveFolders(folders) {
        try {
            localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders));
            return true;
        } catch (error) {
            return false;
        }
    }

    function getByteSize(value) {
        if (!value) {
            return 0;
        }
        if (typeof Blob === "function") {
            try {
                return new Blob([value]).size;
            } catch (error) {
                // Fallback below.
            }
        }
        let bytes = 0;
        for (let i = 0; i < value.length; i += 1) {
            const code = value.charCodeAt(i);
            if (code < 0x80) {
                bytes += 1;
            } else if (code < 0x800) {
                bytes += 2;
            } else if (code >= 0xd800 && code <= 0xdbff) {
                bytes += 4;
                i += 1;
            } else {
                bytes += 3;
            }
        }
        return bytes;
    }

    function getUsage() {
        const notesRaw = localStorage.getItem(STORAGE_KEY) || "";
        const foldersRaw = localStorage.getItem(FOLDERS_KEY) || "";
        const usedBytes = getByteSize(notesRaw) + getByteSize(foldersRaw);
        const limitBytes = STORAGE_LIMIT_BYTES;
        const usedPercent = Math.min(100, (usedBytes / limitBytes) * 100);
        const freePercent = Math.max(0, 100 - usedPercent);
        return {
            usedBytes: usedBytes,
            limitBytes: limitBytes,
            freeBytes: Math.max(0, limitBytes - usedBytes),
            usedPercent: usedPercent,
            freePercent: freePercent
        };
    }

    global.Storage = {
        loadNotes: loadNotes,
        saveNotes: saveNotes,
        clearNotes: clearNotes,
        loadFolders: loadFolders,
        saveFolders: saveFolders,
        getUsage: getUsage,
        getByteSize: getByteSize,
        STORAGE_LIMIT_BYTES: STORAGE_LIMIT_BYTES
    };
})(window);
