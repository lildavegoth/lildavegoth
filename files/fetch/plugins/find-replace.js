(function () {
    if (!window.NotesApp || !window.NotesApp.plugins) {
        return;
    }

    let barEl = null;

    function getTextarea() {
        return document.getElementById('editorContent');
    }

    function escapeRegex(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function fireInput(ta) {
        ta.dispatchEvent(new Event('input', {
            bubbles: true
        }));
    }

    function findNext(fromSelection) {
        const ta = getTextarea();
        const findInput = document.getElementById('findReplaceFind');
        if (!ta || !findInput) {
            return;
        }
        const term = findInput.value;
        if (!term) {
            return;
        }
        let start = fromSelection ? ta.selectionEnd : ta.selectionStart;
        let idx = ta.value.indexOf(term, start);
        if (idx === -1) {
            idx = ta.value.indexOf(term, 0);
        }
        if (idx === -1) {
            window.NotesApp.showMessage('Not found');
            return;
        }
        ta.focus();
        ta.setSelectionRange(idx, idx + term.length);
    }

    function replaceOne() {
        const ta = getTextarea();
        const findInput = document.getElementById('findReplaceFind');
        const replaceInput = document.getElementById('findReplaceReplace');
        if (!ta || !findInput || !replaceInput) {
            return;
        }
        const term = findInput.value;
        const repl = replaceInput.value;
        if (!term) {
            return;
        }
        const selStart = ta.selectionStart;
        const selEnd = ta.selectionEnd;
        if (ta.value.slice(selStart, selEnd) === term) {
            ta.setRangeText(repl, selStart, selEnd, 'end');
            fireInput(ta);
            findNext(true);
        } else {
            findNext(false);
        }
    }

    function replaceAll() {
        const ta = getTextarea();
        const findInput = document.getElementById('findReplaceFind');
        const replaceInput = document.getElementById('findReplaceReplace');
        if (!ta || !findInput || !replaceInput) {
            return;
        }
        const term = findInput.value;
        const repl = replaceInput.value;
        if (!term) {
            return;
        }
        const re = new RegExp(escapeRegex(term), 'g');
        const newValue = ta.value.replace(re, repl);
        if (newValue === ta.value) {
            window.NotesApp.showMessage('No matches');
            return;
        }
        ta.value = newValue;
        fireInput(ta);
        window.NotesApp.showMessage('Replaced all');
    }

    function toggleBar() {
        if (!barEl) {
            return;
        }
        if (barEl.style.display === 'none' || !barEl.style.display) {
            barEl.style.display = 'flex';
            const findInput = document.getElementById('findReplaceFind');
            if (findInput) {
                findInput.focus();
            }
        } else {
            barEl.style.display = 'none';
        }
    }

    function createBar() {
        if (barEl) {
            return;
        }
        const page = document.getElementById('noteEditorPage');
        if (!page) {
            return;
        }
        const header = page.querySelector('.editor-header');
        if (!header) {
            return;
        }
        barEl = document.createElement('div');
        barEl.id = 'findReplaceBar';
        barEl.style.cssText = 'display:none;gap:8px;padding:8px 12px;background:var(--bg-card);border:1px solid rgba(255,255,255,0.1);border-radius:var(--radius-small);margin:0 12px 8px 12px;align-items:center;flex-wrap:wrap;';
        barEl.innerHTML =
            '<input type="text" id="findReplaceFind" placeholder="Find..." style="flex:1 1 140px;min-width:120px;padding:8px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:var(--text-primary);outline:none;font-size:0.9rem;resize:none;">' +
            '<input type="text" id="findReplaceReplace" placeholder="Replace..." style="flex:1 1 140px;min-width:120px;padding:8px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:8px;color:var(--text-primary);outline:none;font-size:0.9rem;resize:none;">' +
            '<button type="button" id="findReplaceNext" style="padding:8px 12px;background:rgba(193,252,50,0.1);border:1px solid rgba(193,252,50,0.3);color:var(--accent-color);border-radius:8px;cursor:pointer;font-size:0.85rem;font-weight:600;">Next</button>' +
            '<button type="button" id="findReplaceOne" style="padding:8px 12px;background:rgba(193,252,50,0.1);border:1px solid rgba(193,252,50,0.3);color:var(--accent-color);border-radius:8px;cursor:pointer;font-size:0.85rem;font-weight:600;">Replace</button>' +
            '<button type="button" id="findReplaceAll" style="padding:8px 12px;background:var(--accent-color);border:none;color:#000;border-radius:8px;cursor:pointer;font-size:0.85rem;font-weight:600;">All</button>' +
            '<button type="button" id="findReplaceClose" style="padding:8px 10px;background:transparent;border:1px solid rgba(255,255,255,0.1);color:var(--text-secondary);border-radius:8px;cursor:pointer;font-size:0.85rem;">×</button>';
        header.insertAdjacentElement('afterend', barEl);
        document.getElementById('findReplaceNext').addEventListener('click', function () {
            findNext(false);
        });
        document.getElementById('findReplaceOne').addEventListener('click', replaceOne);
        document.getElementById('findReplaceAll').addEventListener('click', replaceAll);
        document.getElementById('findReplaceClose').addEventListener('click', function () {
            barEl.style.display = 'none';
        });
        const findInput = document.getElementById('findReplaceFind');
        findInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                findNext(false);
            }
        });
        const replaceInput = document.getElementById('findReplaceReplace');
        replaceInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                replaceOne();
            }
        });
    }

    window.NotesApp.plugins.register({
        name: 'Find & Replace',
        description: 'Find and replace text in the note editor',
        init: function () {
            window.toggleFindReplace = toggleBar;
            window.NotesApp.registerToolbarButton({
                icon: '<i class="fas fa-exchange-alt"></i>',
                tooltip: 'Find & Replace',
                action: function () {
                    createBar();
                    toggleBar();
                }
            });
        }
    });
})();