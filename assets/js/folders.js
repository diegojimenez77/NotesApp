/**
 * Folders module — lógica CRUD pura sobre un array de carpetas.
 * Cada carpeta tiene la forma:
 *   { id, name, createdAt }
 */
(function (global) {
    "use strict";

    const BASE_HUES = [
        210, // azul
        148, // verde
        28,  // naranja
        48,  // amarillo
        275, // morado
        335, // rosa
        5,   // rojo suave
        92,  // lima
        195, // cian
        315, // magenta
        250, // índigo
        170  // turquesa
    ];

    function pseudoRandom(seed) {
        const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
        return x - Math.floor(x);
    }

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    function getPaletteSize() {
        return BASE_HUES.length;
    }

    function getTheme(colorIndex) {
        if (typeof colorIndex !== "number" || colorIndex < 0) {
            return null;
        }
        const total = BASE_HUES.length;
        const hue = BASE_HUES[colorIndex % total];
        const tier = Math.floor(colorIndex / total);

        let saturation = 58;
        let bgLight1 = 94;
        let bgLight2 = 88;
        let accentLight = 72;

        if (tier > 0) {
            const r1 = pseudoRandom(colorIndex + 1);
            const r2 = pseudoRandom(colorIndex * 7 + 13);
            const lightShift = (r1 - 0.5) * 8;
            const satShift = (r2 - 0.5) * 14;
            saturation = clamp(saturation + satShift, 42, 72);
            bgLight1 = clamp(bgLight1 + lightShift, 90, 97);
            bgLight2 = clamp(bgLight2 + lightShift, 82, 92);
            accentLight = clamp(accentLight + lightShift, 65, 80);
        }

        const bgSat = saturation;
        const accentSat = clamp(saturation - 12, 32, 60);
        return {
            hue: hue,
            bg1: "hsl(" + hue + ", " + bgSat + "%, " + bgLight1 + "%)",
            bg2: "hsl(" + hue + ", " + Math.max(40, bgSat - 4) + "%, " + bgLight2 + "%)",
            accent: "hsl(" + hue + ", " + accentSat + "%, " + accentLight + "%)"
        };
    }

    function pickNextColorIndex(folders) {
        const usageCounts = new Map();
        folders.forEach(function (folder) {
            if (typeof folder.colorIndex === "number" && folder.colorIndex >= 0) {
                usageCounts.set(folder.colorIndex, (usageCounts.get(folder.colorIndex) || 0) + 1);
            }
        });
        let candidate = 0;
        while (usageCounts.has(candidate)) {
            candidate += 1;
        }
        return candidate;
    }

    function ensureColors(folders) {
        let changed = false;
        const result = [];
        const seen = new Set();
        folders.forEach(function (folder) {
            const hasValidColor =
                typeof folder.colorIndex === "number" && folder.colorIndex >= 0;
            const isDuplicate = hasValidColor && seen.has(folder.colorIndex);
            if (hasValidColor && !isDuplicate) {
                seen.add(folder.colorIndex);
                result.push(folder);
                return;
            }
            changed = true;
            const newIndex = pickNextColorIndex(result);
            seen.add(newIndex);
            result.push(Object.assign({}, folder, { colorIndex: newIndex }));
        });
        return { folders: result, changed: changed };
    }

    function generateId() {
        const timestamp = Date.now().toString(36);
        const random = Math.random().toString(36).slice(2, 10);
        return "f_" + timestamp + "_" + random;
    }

    function sanitizeName(name) {
        if (typeof name !== "string") {
            return "";
        }
        return name.trim().slice(0, 40);
    }

    function existsName(folders, name, excludeId) {
        const normalized = name.toLowerCase();
        return folders.some(function (folder) {
            if (excludeId && folder.id === excludeId) {
                return false;
            }
            return folder.name.toLowerCase() === normalized;
        });
    }

    function createFolder(folders, name) {
        const clean = sanitizeName(name);
        if (!clean) {
            return { success: false, reason: "missing-name", folders: folders };
        }
        if (existsName(folders, clean)) {
            return { success: false, reason: "duplicate", folders: folders };
        }
        const folder = {
            id: generateId(),
            name: clean,
            colorIndex: pickNextColorIndex(folders),
            createdAt: new Date().toISOString()
        };
        const updated = folders.slice();
        updated.push(folder);
        return { success: true, folders: updated, folder: folder };
    }

    function renameFolder(folders, id, newName) {
        const index = folders.findIndex(function (folder) {
            return folder.id === id;
        });
        if (index === -1) {
            return { success: false, reason: "not-found", folders: folders };
        }
        const clean = sanitizeName(newName);
        if (!clean) {
            return { success: false, reason: "missing-name", folders: folders };
        }
        if (existsName(folders, clean, id)) {
            return { success: false, reason: "duplicate", folders: folders };
        }
        const updated = folders.slice();
        updated[index] = Object.assign({}, folders[index], { name: clean });
        return { success: true, folders: updated, folder: updated[index] };
    }

    function deleteFolder(folders, id) {
        const filtered = folders.filter(function (folder) {
            return folder.id !== id;
        });
        if (filtered.length === folders.length) {
            return { success: false, reason: "not-found", folders: folders };
        }
        return { success: true, folders: filtered };
    }

    function findFolder(folders, id) {
        return folders.find(function (folder) {
            return folder.id === id;
        }) || null;
    }

    function sortByName(folders) {
        return folders.slice().sort(function (a, b) {
            return a.name.localeCompare(b.name, "es", { sensitivity: "base" });
        });
    }

    function countNotesByFolder(notes) {
        const counts = new Map();
        let unfiled = 0;
        notes.forEach(function (note) {
            if (note.folderId) {
                counts.set(note.folderId, (counts.get(note.folderId) || 0) + 1);
            } else {
                unfiled += 1;
            }
        });
        return { byId: counts, unfiled: unfiled };
    }

    function assignNoteToFolder(notes, noteId, folderId) {
        const index = notes.findIndex(function (note) {
            return note.id === noteId;
        });
        if (index === -1) {
            return { success: false, notes: notes };
        }
        const current = notes[index];
        const normalizedFolder = folderId ? folderId : null;
        if (current.folderId === normalizedFolder) {
            return { success: false, reason: "no-change", notes: notes };
        }
        const updated = notes.slice();
        updated[index] = Object.assign({}, current, {
            folderId: normalizedFolder,
            updatedAt: new Date().toISOString()
        });
        return { success: true, notes: updated, note: updated[index] };
    }

    function detachNotesFromFolder(notes, folderId) {
        let changed = false;
        const updated = notes.map(function (note) {
            if (note.folderId === folderId) {
                changed = true;
                return Object.assign({}, note, { folderId: null });
            }
            return note;
        });
        return { changed: changed, notes: updated };
    }

    global.Folders = {
        generateId: generateId,
        sanitizeName: sanitizeName,
        createFolder: createFolder,
        renameFolder: renameFolder,
        deleteFolder: deleteFolder,
        findFolder: findFolder,
        sortByName: sortByName,
        countNotesByFolder: countNotesByFolder,
        assignNoteToFolder: assignNoteToFolder,
        detachNotesFromFolder: detachNotesFromFolder,
        getTheme: getTheme,
        getPaletteSize: getPaletteSize,
        pickNextColorIndex: pickNextColorIndex,
        ensureColors: ensureColors
    };
})(window);
