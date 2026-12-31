(function () {
    if (!window.NotesApp || !window.NotesApp.plugins) {
        return;
    }

    function normalizeText(str) {
        return (str || '').replace(/\[\[|\]\]|\*\*|\*|__|_|~~|`/g, '').trim();
    }

    function getCurrentNote() {
        const id = window.NotesApp.getCurrentNoteId();
        const notes = window.NotesApp.getNotes();
        if (id !== null && id !== undefined) {
            const found = notes.find(function (n) {
                return n.id === id;
            });
            if (found) {
                return found;
            }
        }
        const titleEl = document.getElementById('readingTitle');
        if (titleEl) {
            const title = (titleEl.textContent || '').trim();
            const match = notes.find(function (n) {
                return (n.title || '').trim() === title;
            });
            if (match) {
                return match;
            }
        }
        return null;
    }

    function extractSection(markdown, headingText, level) {
        const lines = (markdown || '').split('\n');
        const headingRegex = /^(#{1,6})\s+(.*)$/;
        const target = normalizeText(headingText);
        let start = -1;
        let i;
        for (i = 0; i < lines.length; i++) {
            const m = lines[i].match(headingRegex);
            if (m && m[1].length === level) {
                const textPart = m[2].replace(/\s*#+\s*$/, '').trim();
                if (normalizeText(textPart) === target) {
                    start = i;
                    break;
                }
            }
        }
        if (start === -1) {
            for (i = 0; i < lines.length; i++) {
                const m = lines[i].match(headingRegex);
                if (m) {
                    const textPart = m[2].replace(/\s*#+\s*$/, '').trim();
                    if (normalizeText(textPart) === target) {
                        start = i;
                        break;
                    }
                }
            }
        }
        if (start === -1) {
            return null;
        }
        let end = lines.length;
        for (i = start + 1; i < lines.length; i++) {
            if (headingRegex.test(lines[i])) {
                end = i;
                break;
            }
        }
        return lines.slice(start, end).join('\n');
    }

    function fallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        let ok = false;
        try {
            ok = document.execCommand('copy');
        } catch (e) {
            ok = false;
        }
        document.body.removeChild(ta);
        window.NotesApp.showMessage(ok ? 'Copied section' : 'Copy failed');
    }

    function copyToClipboard(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () {
                window.NotesApp.showMessage('Copied section');
            }).catch(function () {
                fallbackCopy(text);
            });
        } else {
            fallbackCopy(text);
        }
    }

    function handleClick(e) {
        const readingContent = document.getElementById('readingContent');
        if (!readingContent) {
            return;
        }
        const target = e.target;
        if (!target || typeof target.closest !== 'function') {
            return;
        }
        if (target.closest('a')) {
            return;
        }
        const heading = target.closest('h1, h2, h3, h4, h5, h6');
        if (!heading) {
            return;
        }
        if (!readingContent.contains(heading)) {
            return;
        }
        const note = getCurrentNote();
        if (!note) {
            return;
        }
        const level = parseInt(heading.tagName.substring(1), 10);
        const text = (heading.textContent || '').trim();
        const section = extractSection(note.content || '', text, level);
        if (!section) {
            window.NotesApp.showMessage('Heading not found in source');
            return;
        }
        e.preventDefault();
        e.stopPropagation();
        copyToClipboard(section);
    }

    function injectStyle() {
        if (document.getElementById('copyHeadingStyle')) {
            return;
        }
        const style = document.createElement('style');
        style.id = 'copyHeadingStyle';
        style.textContent = '#readingContent h1, #readingContent h2, #readingContent h3, #readingContent h4, #readingContent h5, #readingContent h6 { cursor: pointer; }';
        document.head.appendChild(style);
    }

    window.NotesApp.plugins.register({
        name: 'Copy Heading Section',
        description: 'Click a heading in reading mode to copy its markdown section',
        init: function () {
            injectStyle();
            document.addEventListener('click', handleClick, true);
        }
    });
})();
