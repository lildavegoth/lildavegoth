(function () {
    if (!window.NotesApp || !window.NotesApp.plugins) {
        return;
    }

    const STORAGE_KEY = 'privateFolderIds';

    function getPrivateIds() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            if (Array.isArray(parsed)) {
                return parsed;
            }
            return [];
        } catch (e) {
            return [];
        }
    }

    function savePrivateIds(ids) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    }

    function isPrivate(folderId) {
        if (folderId === null || folderId === undefined) {
            return false;
        }
        return getPrivateIds().indexOf(folderId) !== -1;
    }

    function inPrivateFolder() {
        if (typeof currentHomeFolderId === 'undefined') {
            return false;
        }
        if (currentHomeFolderId === null) {
            return false;
        }
        return isPrivate(currentHomeFolderId);
    }

    function togglePrivate(folderId) {
        const ids = getPrivateIds();
        const idx = ids.indexOf(folderId);
        if (idx === -1) {
            ids.push(folderId);
        } else {
            ids.splice(idx, 1);
        }
        savePrivateIds(ids);
        window.NotesApp.renderHome();
        window.NotesApp.showMessage(idx === -1 ? 'Folder set to private' : 'Folder set to public');
    }

    function hidePrivate(fn) {
        const notes = window.NotesApp.getNotes();
        const original = notes.slice();
        let changed = false;
        for (let i = notes.length - 1; i >= 0; i--) {
            if (isPrivate(notes[i].folderId)) {
                notes.splice(i, 1);
                changed = true;
            }
        }
        try {
            fn();
        } finally {
            if (changed) {
                notes.length = 0;
                for (let j = 0; j < original.length; j++) {
                    notes.push(original[j]);
                }
            }
        }
    }

    function buildMenu(folderId, x, y) {
        const menu = document.createElement('div');
        menu.style.cssText = 'position:fixed;z-index:1000001;background:#1c1c1c;border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:8px 0;min-width:160px;';
        menu.style.left = Math.min(x, window.innerWidth - 170) + 'px';
        menu.style.top = Math.min(y, window.innerHeight - 220) + 'px';

        const priv = isPrivate(folderId);

        const options = [
            {
                label: 'New Note',
                icon: '<i class="fas fa-plus"></i>',
                action: function () {
                    window.createNewNoteInFolder(folderId);
                }
            },
            {
                label: 'Rename',
                icon: '<i class="fas fa-pencil-alt"></i>',
                action: function () {
                    window.openRenameFolderPopup(folderId);
                }
            },
            {
                label: 'Move',
                icon: '<i class="fas fa-folder"></i>',
                action: function () {
                    window.openMoveFolderPopup(folderId);
                }
            },
            {
                label: priv ? 'Set to Public' : 'Set to Private',
                icon: '<i class="fas fa-' + (priv ? 'unlock' : 'lock') + '"></i>',
                action: function () {
                    togglePrivate(folderId);
                }
            },
            {
                label: 'Delete',
                icon: '<i class="fas fa-trash"></i>',
                action: function () {
                    window.deleteFolderWithConfirmation(folderId);
                }
            }
        ];

        options.forEach(function (opt) {
            const btn = document.createElement('button');
            btn.style.cssText = 'display:flex;align-items:center;gap:10px;width:100%;padding:10px 16px;background:transparent;border:none;color:var(--text-primary);cursor:pointer;font-size:14px;text-align:left;';
            btn.innerHTML = opt.icon + ' ' + opt.label;
            btn.addEventListener('click', function () {
                if (menu.parentNode) {
                    document.body.removeChild(menu);
                }
                opt.action();
            });
            menu.appendChild(btn);
        });

        document.body.appendChild(menu);

        document.addEventListener('click', function handler(e) {
            if (!menu.contains(e.target)) {
                if (menu.parentNode) {
                    document.body.removeChild(menu);
                }
                document.removeEventListener('click', handler);
            }
        });
    }

    window.NotesApp.plugins.register({
        name: 'Private Folder',
        description: 'Hide notes inside private folders from Home and All Notes',
        init: function () {
            window.showFolderContextMenu = buildMenu;

            const originalRenderHomeNotes = window.renderHomeNotes;
            window.renderHomeNotes = function () {
                if (inPrivateFolder()) {
                    originalRenderHomeNotes();
                    return;
                }
                hidePrivate(originalRenderHomeNotes);
            };

            const originalRenderHomeFolders = window.renderHomeFolders;
            window.renderHomeFolders = function () {
                hidePrivate(originalRenderHomeFolders);
            };
        }
    });
})();