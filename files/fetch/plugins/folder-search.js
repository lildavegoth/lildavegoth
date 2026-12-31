(function () {
    if (!window.NotesApp || !window.NotesApp.plugins) {
        return;
    }

    let folderSearchTerm = '';

    function withFolderFilter(fn) {
        const term = folderSearchTerm.trim().toLowerCase();
        if (!term) {
            fn();
            return;
        }
        const folders = window.NotesApp.getFolders();
        const allFolders = folders.slice();
        const matching = allFolders.filter(function (f) {
            return (f.name || '').toLowerCase().indexOf(term) !== -1;
        });
        const showIds = new Set();
        const expandIds = new Set();
        matching.forEach(function (f) {
            showIds.add(f.id);
            let parentId = f.parentId;
            while (parentId !== null && parentId !== undefined) {
                showIds.add(parentId);
                expandIds.add(parentId);
                const parent = allFolders.find(function (x) {
                    return x.id === parentId;
                });
                parentId = parent ? parent.parentId : null;
            }
        });
        expandIds.forEach(function (id) {
            expandedFolders.add(id);
        });
        folders.length = 0;
        allFolders.forEach(function (f) {
            if (showIds.has(f.id)) {
                folders.push(f);
            }
        });
        try {
            fn();
        } finally {
            folders.length = 0;
            allFolders.forEach(function (f) {
                folders.push(f);
            });
        }
    }

    function createSearchUI() {
        const sidebar = document.getElementById('homeSidebar');
        if (!sidebar) {
            return;
        }
        if (document.getElementById('folderSearchWrap')) {
            return;
        }
        const wrap = document.createElement('div');
        wrap.id = 'folderSearchWrap';
        wrap.style.cssText = 'padding:0 10px 8px 10px;flex-shrink:0;';
        wrap.innerHTML = '<div class="home-search-input-wrapper"><input type="text" id="folderSearchInput" class="home-search-input" placeholder="Search folders..."><div class="home-search-icon"><i class="fas fa-search" style="color:var(--accent-color);"></i></div></div>';
        const folderList = document.getElementById('homeFolderList');
        if (folderList && folderList.parentNode === sidebar) {
            sidebar.insertBefore(wrap, folderList);
        } else {
            sidebar.appendChild(wrap);
        }
        const input = document.getElementById('folderSearchInput');
        input.addEventListener('input', function () {
            folderSearchTerm = this.value;
            window.NotesApp.renderHomeFolders();
        });
    }

    window.NotesApp.plugins.register({
        name: 'Folder Search Sidebar',
        description: 'Search folders from the sidebar and auto-expand matches',
        init: function () {
            const previousRenderHomeFolders = window.renderHomeFolders;
            window.renderHomeFolders = function () {
                withFolderFilter(previousRenderHomeFolders);
            };
            createSearchUI();
            window.NotesApp.renderHomeFolders();
        }
    });
})();