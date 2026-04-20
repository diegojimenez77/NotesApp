/**
 * Backup module — exportar/importar notas en JSON.
 * Permite hacer copias de seguridad manuales sin salir de localStorage.
 */
(function (global) {
    "use strict";

    const EXPORT_VERSION = 1;

    function pad(value) {
        return String(value).padStart(2, "0");
    }

    function buildFilename() {
        const now = new Date();
        const stamp =
            now.getFullYear() +
            "-" +
            pad(now.getMonth() + 1) +
            "-" +
            pad(now.getDate()) +
            "_" +
            pad(now.getHours()) +
            pad(now.getMinutes());
        return "notas-atelier-" + stamp + ".json";
    }

    function exportNotes(notes) {
        const payload = {
            app: "atelier-notes",
            version: EXPORT_VERSION,
            exportedAt: new Date().toISOString(),
            count: notes.length,
            notes: notes
        };
        const json = JSON.stringify(payload, null, 2);
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = buildFilename();
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        return { filename: link.download, bytes: blob.size };
    }

    function isValidNote(candidate) {
        if (!candidate || typeof candidate !== "object") {
            return false;
        }
        if (typeof candidate.title !== "string" || candidate.title.trim() === "") {
            return false;
        }
        return true;
    }

    function normalizeImportedNote(raw) {
        const now = new Date().toISOString();
        const id =
            typeof raw.id === "string" && raw.id.trim() !== ""
                ? raw.id
                : global.Notes.generateId();
        const title = typeof raw.title === "string" ? raw.title.trim() : "";
        const content = typeof raw.content === "string" ? raw.content : "";
        const tags = global.Tags.sanitizeTags(raw.tags || []);
        const createdAt = typeof raw.createdAt === "string" ? raw.createdAt : now;
        const updatedAt = typeof raw.updatedAt === "string" ? raw.updatedAt : createdAt;
        return {
            id: id,
            title: title,
            content: content,
            tags: tags,
            createdAt: createdAt,
            updatedAt: updatedAt
        };
    }

    function extractNotes(parsed) {
        if (Array.isArray(parsed)) {
            return parsed;
        }
        if (parsed && typeof parsed === "object" && Array.isArray(parsed.notes)) {
            return parsed.notes;
        }
        return null;
    }

    function parseImportText(text) {
        let parsed;
        try {
            parsed = JSON.parse(text);
        } catch (error) {
            return { success: false, reason: "invalid-json" };
        }
        const rawNotes = extractNotes(parsed);
        if (!rawNotes) {
            return { success: false, reason: "invalid-format" };
        }
        const imported = [];
        let skipped = 0;
        rawNotes.forEach(function (raw) {
            if (!isValidNote(raw)) {
                skipped += 1;
                return;
            }
            imported.push(normalizeImportedNote(raw));
        });
        if (imported.length === 0) {
            return { success: false, reason: "empty", skipped: skipped };
        }
        return { success: true, notes: imported, skipped: skipped };
    }

    function readFile(file) {
        return new Promise(function (resolve, reject) {
            if (!file) {
                reject(new Error("no-file"));
                return;
            }
            if (typeof file.text === "function") {
                file.text().then(resolve).catch(reject);
                return;
            }
            const reader = new FileReader();
            reader.onload = function () {
                resolve(String(reader.result));
            };
            reader.onerror = function () {
                reject(reader.error || new Error("read-error"));
            };
            reader.readAsText(file);
        });
    }

    function pickFile(accept) {
        return new Promise(function (resolve) {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = accept || "application/json,.json";
            input.style.display = "none";
            document.body.appendChild(input);
            input.addEventListener("change", function () {
                const file = input.files && input.files[0] ? input.files[0] : null;
                document.body.removeChild(input);
                resolve(file);
            });
            input.click();
        });
    }

    function mergeNotes(currentNotes, importedNotes) {
        const byId = new Map();
        currentNotes.forEach(function (note) {
            byId.set(note.id, note);
        });
        let added = 0;
        let updated = 0;
        importedNotes.forEach(function (imported) {
            const existing = byId.get(imported.id);
            if (!existing) {
                byId.set(imported.id, imported);
                added += 1;
                return;
            }
            const existingTime = new Date(existing.updatedAt || existing.createdAt).getTime();
            const importedTime = new Date(imported.updatedAt || imported.createdAt).getTime();
            if (importedTime > existingTime) {
                byId.set(imported.id, imported);
                updated += 1;
            }
        });
        const result = [];
        byId.forEach(function (note) {
            result.push(note);
        });
        return { notes: result, added: added, updated: updated };
    }

    function replaceNotes(importedNotes) {
        return { notes: importedNotes.slice() };
    }

    global.Backup = {
        exportNotes: exportNotes,
        parseImportText: parseImportText,
        readFile: readFile,
        pickFile: pickFile,
        mergeNotes: mergeNotes,
        replaceNotes: replaceNotes
    };
})(window);
