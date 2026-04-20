/**
 * Notes module — lógica CRUD pura sobre un array de notas.
 * Cada nota tiene la forma:
 *   { id, title, content, tags[], createdAt, updatedAt }
 */
(function (global) {
    "use strict";

    function generateId() {
        const timestamp = Date.now().toString(36);
        const random = Math.random().toString(36).slice(2, 10);
        return "n_" + timestamp + "_" + random;
    }

    function sanitizeNote(note) {
        const title = typeof note.title === "string" ? note.title.trim() : "";
        const content = typeof note.content === "string" ? note.content : "";
        const tags = global.Tags.sanitizeTags(note.tags || []);
        const folderId =
            typeof note.folderId === "string" && note.folderId.trim() !== ""
                ? note.folderId
                : null;
        return { title: title, content: content, tags: tags, folderId: folderId };
    }

    function createNote(notes, data) {
        const clean = sanitizeNote(data);
        if (!clean.title) {
            return { success: false, reason: "missing-title", notes: notes };
        }
        const now = new Date().toISOString();
        const note = {
            id: generateId(),
            title: clean.title,
            content: clean.content,
            tags: clean.tags,
            folderId: clean.folderId,
            createdAt: now,
            updatedAt: now
        };
        const updated = [note].concat(notes);
        return { success: true, notes: updated, note: note };
    }

    function updateNote(notes, id, data) {
        const index = notes.findIndex(function (note) {
            return note.id === id;
        });
        if (index === -1) {
            return { success: false, reason: "not-found", notes: notes };
        }
        const clean = sanitizeNote(data);
        if (!clean.title) {
            return { success: false, reason: "missing-title", notes: notes };
        }
        const current = notes[index];
        const updatedNote = {
            id: current.id,
            title: clean.title,
            content: clean.content,
            tags: clean.tags,
            folderId: data.folderId !== undefined ? clean.folderId : (current.folderId || null),
            createdAt: current.createdAt,
            updatedAt: new Date().toISOString()
        };
        const updated = notes.slice();
        updated[index] = updatedNote;
        return { success: true, notes: updated, note: updatedNote };
    }

    function deleteNote(notes, id) {
        const filtered = notes.filter(function (note) {
            return note.id !== id;
        });
        if (filtered.length === notes.length) {
            return { success: false, reason: "not-found", notes: notes };
        }
        return { success: true, notes: filtered };
    }

    function findNote(notes, id) {
        return notes.find(function (note) {
            return note.id === id;
        }) || null;
    }

    function sortByUpdated(notes) {
        return notes.slice().sort(function (a, b) {
            const aTime = new Date(a.updatedAt || a.createdAt).getTime();
            const bTime = new Date(b.updatedAt || b.createdAt).getTime();
            return bTime - aTime;
        });
    }

    global.Notes = {
        generateId: generateId,
        createNote: createNote,
        updateNote: updateNote,
        deleteNote: deleteNote,
        findNote: findNote,
        sortByUpdated: sortByUpdated
    };
})(window);
