import { EDITOR_SOURCE_RESTORE_SCRIPT, type PreservedEditorSource } from './richTextEditorContent';
import { FIELD_PICTURE_SCRIPT } from './fieldPictureScript';
import { PASTED_HTML_FILTER_SCRIPT } from './pastedHtmlScript';
import { richTextBridgeScript } from './richTextCommands';
import { cspHashSource } from './sha256';

/**
 * The script every rich text field document runs — the native WebView and the web iframe alike.
 *
 * It is a constant on purpose. The per-field values (the field HTML, the minimum height, whether
 * the field is editable, whether pasted pictures become PNGs, and on web the host page's origin)
 * travel in a JSON element the document carries, so the script text never changes and its hash
 * can be named in the web app's Content-Security-Policy. The blank iframe inherits its parent
 * page's policy, and the production policy allows no inline script it cannot name by hash.
 */

/** The id of the `<script type="application/json">` element holding the field's config. */
export const RICH_TEXT_EDITOR_CONFIG_ID = 'tus-editor-config';

export interface RichTextEditorDocumentConfig {
    html: string;
    preserved?: PreservedEditorSource;
    minHeight: number;
    editable: boolean;
    pasteImagesAsPng: boolean;
    /** Spoken for the button a tapped picture gets. */
    pictureOptionsLabel?: string;
    /** Web only: the app page's origin, the one target the iframe may post to. */
    hostOrigin?: string;
}

/**
 * Serialize the config for a `<script type="application/json">` element. Escaping `<` and `>`
 * keeps field HTML from closing the element early; the JSON itself is unchanged by it.
 */
export function richTextEditorConfigJson(config: RichTextEditorDocumentConfig): string {
    return JSON.stringify(config)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
}

export const RICH_TEXT_EDITOR_SCRIPT = `${richTextBridgeScript()}
${PASTED_HTML_FILTER_SCRIPT}
${FIELD_PICTURE_SCRIPT}
(function () {
  const configElement = document.getElementById('${RICH_TEXT_EDITOR_CONFIG_ID}');
  const config = JSON.parse((configElement && configElement.textContent) || '{}');
  ${EDITOR_SOURCE_RESTORE_SCRIPT}
  const restoreSource = restoreEditorSource;
  let preserved = config.preserved || {};
  const editable = config.editable !== false;
  const minHeight = Number(config.minHeight) || 0;
  const editor = document.getElementById('editor');
  // Selection and pending-format handling lives in lib/richTextCommands.ts so it can be
  // unit-tested against a fake DOM; see the WebKit notes there for why it is not inline.
  const bridge = createTusFormattingBridge(editor, document);
  const pasteFilter = createTusPasteFilter();
  let lastHeight = 0;
  let lastState = '';
  // Numbers each reported edit, so the host can tell a late message from a newer reading.
  let changeSeq = 0;
  // The copy a field is saved from is parsed into a document with no window, which loads
  // nothing. Made in the field's own document, every picture in the copy was fetched on each
  // edit: on web, once its src is set back to the bare filename below, from the page's origin,
  // which answers 404.
  const exportDocument = document.implementation.createHTMLDocument('');
  editor.innerHTML = showableHtml(typeof config.html === 'string' ? config.html : '');

  // On web the field's media lives in IndexedDB, and the host shows each file through an object
  // URL. A bare filename that reached this document as a src would first be fetched from the
  // page's origin, a 404 per picture or sound, so web HTML is parsed apart from the field before
  // it goes in: the filename moves to data-tus-src, where the host finds it and cleanForExport
  // puts it back, and src is left empty, which loads nothing. The native WebView reads the
  // document from the media folder, where the bare name is the file, so its HTML is left alone.
  function showableHtml(html) {
    if (!config.hostOrigin || !html) return html;
    const temp = exportDocument.createElement('div');
    temp.innerHTML = html;
    const media = temp.querySelectorAll('img[src], audio[src], video[src], source[src]');
    let changed = false;
    for (let i = 0; i < media.length; i++) {
      const src = media[i].getAttribute('src') || '';
      if (!src || /^(?:[a-z][a-z0-9+.-]*:|\\/\\/|\\/|#)/i.test(src)) continue;
      if (!media[i].hasAttribute('data-tus-src')) media[i].setAttribute('data-tus-src', src);
      media[i].setAttribute('src', '');
      changed = true;
    }
    return changed ? temp.innerHTML : html;
  }

  function cleanForExport(html) {
    if (!html) return '';
    const temp = exportDocument.createElement('div');
    // Marks a script puts on an element for a moment (an undo can bring one back) are never saved.
    temp.innerHTML = html.replace(/ data-tus-(?:caret|picked)(?:="")?(?=[\\s>])/g, '');
    const wraps = temp.querySelectorAll('.tus-audio-wrap');
    for (let i = 0; i < wraps.length; i++) {
      const wrap = wraps[i];
      const aud = wrap.querySelector('audio');
      if (aud && wrap.parentNode) {
        delete aud.dataset.tusSpeedInit;
        wrap.parentNode.insertBefore(aud, wrap);
        wrap.remove();
      }
    }
    const btns = temp.querySelectorAll('.tus-audio-speed-btn');
    for (let j = 0; j < btns.length; j++) {
      btns[j].remove();
    }
    // The web host shows stored media through object URLs and keeps the filename the field really
    // refers to in data-tus-src, so the saved field names the file again, never the URL.
    const resolved = temp.querySelectorAll('[data-tus-src]');
    for (let k = 0; k < resolved.length; k++) {
      resolved[k].setAttribute('src', resolved[k].getAttribute('data-tus-src') || '');
      resolved[k].removeAttribute('data-tus-src');
    }
    return restoreSource(temp.innerHTML, preserved);
  }

  function initAudioControls() {
    const speeds = [0.75, 1.0, 1.25, 1.5, 2.0];
    const audios = editor.querySelectorAll('audio');
    for (let i = 0; i < audios.length; i++) {
      (function (audio) {
        if (audio.dataset.tusSpeedInit) return;
        audio.dataset.tusSpeedInit = 'true';
        let curRate = 1.0;
        audio.playbackRate = curRate;
        audio.defaultPlaybackRate = curRate;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tus-audio-speed-btn';
        btn.setAttribute('contenteditable', 'false');
        btn.textContent = curRate + 'x';
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          let idx = speeds.indexOf(audio.playbackRate || 1.0);
          if (idx === -1) idx = 1;
          const next = speeds[(idx + 1) % speeds.length];
          audio.playbackRate = next;
          audio.defaultPlaybackRate = next;
          btn.textContent = next + 'x';
        });
        if (audio.parentNode && !audio.parentNode.classList.contains('tus-audio-wrap')) {
          const wrap = document.createElement('span');
          wrap.className = 'tus-audio-wrap';
          wrap.setAttribute('contenteditable', 'false');
          audio.parentNode.insertBefore(wrap, audio);
          wrap.appendChild(audio);
          wrap.appendChild(btn);
        }
      })(audios[i]);
    }
  }

  initAudioControls();

  function isChangeCaseShortcut(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return false;
    return !!event.shiftKey && String(event.key || '').toLowerCase() === 'f3';
  }

  // The native WebView injects ReactNativeWebView. The web build runs this document in an iframe
  // of the app page instead and answers through postMessage, addressed to that page's origin only.
  function post(payload) {
    const message = JSON.stringify(payload);
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(message);
    } else if (config.hostOrigin && window.parent && window.parent !== window) {
      window.parent.postMessage({ tusEditor: message }, config.hostOrigin);
    }
  }

  function saveSelection() { bridge.saveSelection(); }

  function restoreSelection() { bridge.restoreSelection(); }

  // Toolbar state follows the caret, not just the last command. A press on a native toolbar
  // button takes first-responder status away from the WebView, so a reading taken while the
  // caret is not in the document would blank every lit button between two presses — the last
  // reading from inside the editor is kept instead, exactly as a ribbon stays lit.
  function reportState(force) {
    const signals = bridge.readSignals();
    if (!signals.inEditor && !force) return;
    const serialized = JSON.stringify(signals);
    if (!force && serialized === lastState) return;
    lastState = serialized;
    post({ type: 'state', state: signals });
  }

  function reportHeight() {
    requestAnimationFrame(function () {
      const height = Math.max(minHeight, Math.ceil(editor.scrollHeight));
      if (height !== lastHeight) {
        lastHeight = height;
        post({ type: 'height', height: height });
      }
      pictures.refreshTools();
      reportCaret(false);
    });
  }

  // Where the caret's line is in this frame, so the screen around it can keep that line above the
  // keyboard. An empty line has no text to measure: the node the caret stands at answers for it.
  function caretBox() {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount || !editor.contains(selection.focusNode)) return null;
    const range = document.createRange();
    const node = selection.focusNode;
    // WebKit can keep the old offset for a moment after the field's HTML was replaced under it.
    range.setStart(node, Math.min(selection.focusOffset, (node.nodeType === 3 ? node.length : node.childNodes.length) || 0));
    range.collapse(true);
    const rects = range.getClientRects();
    if (rects.length) return rects[rects.length - 1];
    const at = node.nodeType === 1 ? (node.childNodes[selection.focusOffset] || node) : node.parentElement;
    if (!at || !at.getBoundingClientRect) return null;
    const box = at.getBoundingClientRect();
    // The empty field itself: its first line, not the whole box.
    return at === editor ? { top: box.top, bottom: Math.min(box.bottom, box.top + 40) } : box;
  }

  // The host turns this on once the field is as tall as it gets and scrolls inside itself. While
  // that scrolling was off, iOS dropped the scroll that would have followed the caret.
  let followCaret = false;
  window.__tusEditorFollowCaret = function (on) {
    followCaret = on === true;
    if (followCaret) reportCaret(true);
  };

  let caretQueued = false;
  let lastCaret = '';
  function reportCaret(force) {
    if (force) lastCaret = '';
    if (caretQueued || !window.ReactNativeWebView) return;
    caretQueued = true;
    requestAnimationFrame(function () {
      caretQueued = false;
      if (document.activeElement !== editor) return;
      let box = caretBox();
      if (!box) return;
      if (followCaret && window.innerHeight) {
        // A line taller than the frame (a large picture) shows its end and is not scrolled back up.
        const fits = box.bottom - box.top + 16 <= window.innerHeight;
        const hidden = box.bottom + 8 > window.innerHeight ? box.bottom + 8 - window.innerHeight : (fits ? Math.min(0, box.top - 8) : 0);
        if (hidden) {
          window.scrollBy(0, hidden);
          box = caretBox() || box;
        }
      }
      const limit = window.innerHeight || box.bottom;
      const top = Math.round(Math.min(Math.max(0, box.top), limit));
      const bottom = Math.round(Math.min(Math.max(0, box.bottom), limit));
      if (lastCaret === top + ':' + bottom) return;
      lastCaret = top + ':' + bottom;
      post({ type: 'caret', top: top, bottom: bottom });
    });
  }

  function emitChange() {
    saveSelection();
    changeSeq += 1;
    post({ type: 'change', html: cleanForExport(editor.innerHTML), seq: changeSeq });
    reportState(true);
    reportHeight();
  }

  // The host passes the number, counted over every field of the note as Anki does; the field's
  // own count is only a fallback. The selection keeps its formatting and media (EDT-3).
  function insertCloze(requested) {
    restoreSelection();
    const selection = window.getSelection();
    let selectedHtml = '';
    if (selection && selection.rangeCount && !selection.isCollapsed) {
      const holder = document.createElement('div');
      holder.appendChild(selection.getRangeAt(0).cloneContents());
      selectedHtml = holder.innerHTML;
    }
    const used = Array.from(editor.innerHTML.matchAll(/\\{\\{c(\\d+)::/gi)).map(function (match) { return Number(match[1]) || 0; });
    const asked = Number(requested);
    const next = asked > 0 && Math.floor(asked) === asked ? asked : (used.length ? Math.max.apply(null, used) + 1 : 1);
    bridge.editDocument(function () {
      return selectedHtml
        ? document.execCommand('insertHTML', false, '{{c' + next + '::' + selectedHtml + '}}')
        : document.execCommand('insertText', false, '{{c' + next + '::}}');
    });
  }

  window.__tusEditorCommand = function (payload) {
    if (payload.command === 'cloze') {
      insertCloze(payload.value);
    } else {
      const result = bridge.runCommand(payload.command, payload.value || null);
      if (payload.command === 'hiliteColor' && !result.applied) {
        bridge.runCommand('backColor', payload.value || null);
      }
    }
    emitChange();
  };

  window.__tusEditorRequestState = function () { reportState(true); };

  // The web host reads the field straight from this document before it saves: the message for
  // the last keystroke can still be queued behind the click that saves.
  window.__tusEditorReadHtml = function () {
    const reading = { html: cleanForExport(editor.innerHTML), seq: changeSeq };
    // Something pasted is still on its way in: the host flushes and reads again.
    if (pictures.isPending()) reading.pending = true;
    return reading;
  };

  // The native host cannot read this document synchronously, so before it saves it sends a token
  // and waits for it to come back (lib/editorFlushBarrier.ts). Messages arrive in the order they
  // were posted, so every edit reported before this answer has reached the host by then.
  // A paste is filtered, and its pictures stored, after its event (lib/fieldPictureScript.ts);
  // until that has landed the field has not said its last word, so the answer waits for it.
  window.__tusEditorFlush = function (token) { pictures.answerFlush(token); };
  window.__tusEditorPictureStored = function (id, filename) { pictures.stored(id, filename); };
  window.__tusEditorPicture = function (request) { pictures.change(request || {}); };

  window.__tusEditorReplaceSelectionText = function (text) {
    bridge.replaceSelectionText(text);
    emitChange();
  };

  // Paragraph-level formatting (line spacing). Kept apart from __tusEditorCommand because it
  // is not an execCommand verb and must not go through the pending-typing-style repair path.
  window.__tusEditorBlockStyle = function (property, value) {
    bridge.applyBlockStyle(property, value);
    emitChange();
  };

  // An attachment from the field's paper-clip goes in where the caret was, without bringing the
  // keyboard up: the app sheet it came from has just closed, and on iPhone any focus a script
  // gives this document opens the keyboard. When the field is not already being typed in, it is
  // focused only for the insertion, with inputmode none (no on-screen keyboard), and let go again;
  // the caret stays saved for the next insertion.
  function quietly(action) {
    const quiet = document.activeElement !== editor;
    if (quiet) editor.setAttribute('inputmode', 'none');
    try {
      action();
    } finally {
      if (quiet) {
        editor.blur();
        editor.removeAttribute('inputmode');
      }
    }
  }

  // Whether the caret's line already holds something before the caret. A block inserted there is
  // merged into that line by the browser, which dropped a callout's box and kept only its tint.
  function lineHasContentBefore(range) {
    let node = range.startContainer;
    if (node.nodeType === 3) {
      if (String(node.nodeValue || '').slice(0, range.startOffset).trim()) return true;
      node = node.previousSibling || node.parentNode;
      if (node && node.nodeType !== 3 && node.contains(range.startContainer)) return climb(node);
    } else {
      const before = node.childNodes[range.startOffset - 1];
      if (!before) return climb(node);
      node = before;
    }
    return siblingsHaveContent(node);

    function climb(element) {
      while (element && element !== editor && !isBlock(element)) {
        if (element.previousSibling) return siblingsHaveContent(element.previousSibling);
        element = element.parentNode;
      }
      return false;
    }
    function siblingsHaveContent(from) {
      for (let walk = from; walk; walk = walk.previousSibling) {
        if (walk.nodeType === 3) {
          if (String(walk.nodeValue || '').trim()) return true;
        } else if (walk.nodeType === 1) {
          if (walk.tagName === 'BR' || isBlock(walk)) return false;
          if (walk.tagName === 'IMG' || String(walk.textContent || '').trim() || walk.querySelector('img, audio, video')) return true;
        }
      }
      return from && from.parentNode ? climb(from.parentNode) : false;
    }
    function isBlock(element) {
      return /^(?:P|DIV|UL|OL|LI|TABLE|THEAD|TBODY|TR|TD|TH|H[1-6]|BLOCKQUOTE|PRE|HR)$/.test(element.tagName);
    }
  }

  // A box or a table goes on a line of its own. What was selected moves into it (its first cell)
  // instead of being replaced by it, and the caret waits there for the rest.
  function insertBlock(html) {
    restoreSelection();
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;
    const range = selection.getRangeAt(0);
    const temp = exportDocument.createElement('div');
    temp.innerHTML = html;
    const block = temp.firstElementChild;
    if (!block) return;
    const target = block.querySelector('th, td') || block.querySelector('div') || block;
    const holder = document.createElement('div');
    if (!range.collapsed) holder.appendChild(range.cloneContents());
    const selected = holder.innerHTML;
    target.innerHTML = selected || '<br>';
    target.setAttribute('data-tus-caret', '');
    const blockHtml = (lineHasContentBefore(range) ? '<br>' : '') + temp.innerHTML;
    bridge.editDocument(function () { return document.execCommand('insertHTML', false, blockHtml); });
    const landed = editor.querySelector('[data-tus-caret]');
    if (landed) {
      landed.removeAttribute('data-tus-caret');
      const caret = document.createRange();
      caret.selectNodeContents(landed);
      caret.collapse(!selected);
      selection.removeAllRanges();
      selection.addRange(caret);
    }
    initAudioControls();
    emitChange();
  }

  window.__tusEditorInsertHtml = function (html, options) {
    if (options && options.block) {
      insertBlock(typeof html === 'string' ? html : html.html);
      return;
    }
    const insert = function () {
      restoreSelection();
      let processedHtml = html;
      if (html && typeof html === 'object') {
        Object.assign(preserved, html.preserved || {});
        processedHtml = html.html;
      }
      if (typeof html === 'string') {
        processedHtml = html.replace(/\\[sound:([^\\]]+)\\]/gi, function (_, fn) {
          return '<audio controls src="' + fn + '" disableRemotePlayback controlsList="nodownload"></audio>';
        });
      }
      processedHtml = showableHtml(processedHtml);
      bridge.editDocument(function () { return document.execCommand('insertHTML', false, processedHtml); });
      initAudioControls();
      emitChange();
    };
    if (options && options.focus === false) quietly(insert);
    else insert();
  };

  const pictures = createTusFieldPictures({
    editor: editor,
    editable: editable,
    asPng: !!config.pasteImagesAsPng,
    optionsLabel: String(config.pictureOptionsLabel || ''),
    post: post,
    saveSelection: saveSelection,
    // A picture can land after the learner has moved on; it must not pull the keyboard back up.
    insert: function (html) { window.__tusEditorInsertHtml(html, { focus: false }); },
    edit: function (action) { bridge.editDocument(action); },
    showable: showableHtml,
    changed: emitChange,
    quietly: quietly
  });

  window.__tusEditorWrapSelection = function (prefix, suffix) {
    restoreSelection();
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;

    const range = selection.getRangeAt(0);
    const selectedContainer = document.createElement('div');
    selectedContainer.appendChild(range.cloneContents());
    const selectedHtml = selectedContainer.innerHTML;
    const markerBase = '__tus_editor_' + Date.now() + '_' + Math.random().toString(36).slice(2);
    const startMarkerId = markerBase + '_start';
    const endMarkerId = markerBase + '_end';

    if (range.collapsed) {
      const cursorMarkerId = markerBase + '_cursor';
      bridge.editDocument(function () {
        return document.execCommand(
          'insertHTML',
          false,
          prefix + '<span id="' + cursorMarkerId + '">&#8203;</span>' + suffix,
        );
      });
      const cursorMarker = document.getElementById(cursorMarkerId);
      if (cursorMarker) {
        const caret = document.createRange();
        caret.setStartBefore(cursorMarker);
        caret.collapse(true);
        cursorMarker.remove();
        selection.removeAllRanges();
        selection.addRange(caret);
      }
    } else {
      bridge.editDocument(function () {
        return document.execCommand(
          'insertHTML',
          false,
          '<span id="' + startMarkerId + '"></span>' + prefix + selectedHtml + suffix + '<span id="' + endMarkerId + '"></span>',
        );
      });
      const startMarker = document.getElementById(startMarkerId);
      const endMarker = document.getElementById(endMarkerId);
      if (startMarker && endMarker) {
        const formattedSelection = document.createRange();
        formattedSelection.setStartAfter(startMarker);
        formattedSelection.setEndBefore(endMarker);
        startMarker.remove();
        endMarker.remove();
        selection.removeAllRanges();
        selection.addRange(formattedSelection);
      }
    }
    saveSelection();
    emitChange();
  };

  window.__tusEditorSetHtml = function (html) {
    if (html && typeof html === 'object') {
      if (cleanForExport(editor.innerHTML) === html.original) return;
      preserved = html.preserved || {};
      editor.innerHTML = showableHtml(html.html);
    } else {
      if (cleanForExport(editor.innerHTML) === html) return;
      editor.innerHTML = showableHtml(html);
    }
    pictures.hideTools();
    initAudioControls();
    bridge.clearSavedRange();
    reportHeight();
  };

  window.__tusEditorFocus = function () { editor.focus(); };
  window.__tusEditorBlur = function () {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    editor.blur();
    pictures.hideTools();
  };
  editor.addEventListener('input', function () { bridge.noteEdit('typing'); emitChange(); });
  // A hardware keyboard is the second way this editor is driven, so the shortcut table is the
  // same one the toolbar buttons use and every press lands on the same command path — the
  // toolbar therefore lights up for Cmd+B exactly as it does for a tap.
  editor.addEventListener('keydown', function (event) {
    if (!editable) {
      if ((event.metaKey || event.ctrlKey) && (event.key === 'c' || event.key === 'a')) return;
      event.preventDefault();
      return;
    }
    // Change Case is Shift+F3 in Word, the one binding with no Cmd or Ctrl, so it is matched
    // before the modifier-gated table rather than inside it.
    if (isChangeCaseShortcut(event)) {
      event.preventDefault();
      post({ type: 'shortcut', shortcut: 'changeCase' });
      return;
    }
    // Cmd/Ctrl+Enter saves the note, as Add does in Anki; the screen owns the save.
    if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key === 'Enter') {
      event.preventDefault();
      post({ type: 'shortcut', shortcut: 'save' });
      return;
    }
    const shortcut = bridge.resolveShortcut(event);
    if (shortcut) {
      event.preventDefault();
      // Grow and shrink are not execCommand verbs: the size ladder lives in the toolbar, which
      // is the only side that knows which step comes next. They go back to React as-is.
      if (shortcut.command === 'growFont' || shortcut.command === 'shrinkFont') {
        post({ type: 'shortcut', shortcut: shortcut.command });
        return;
      }
      window.__tusEditorCommand({ command: shortcut.command, value: shortcut.value || null });
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.metaKey && !event.ctrlKey) {
      // Word starts a normal paragraph after a heading and leaves a quote once the line is
      // empty. The default insertion runs first, so a failed normalization still leaves the
      // user with the new line they asked for.
      setTimeout(function () {
        if (bridge.normalizeBlockAfterEnter()) emitChange();
        else reportState(false);
      }, 0);
    }
  });
  editor.addEventListener('paste', function (event) {
    if (!editable) {
      event.preventDefault();
      return;
    }
    // Every pasted picture is stored as media: as PNG with "Paste clipboard images as PNG",
    // otherwise as JPEG (EDT-7). Nothing is left for the sanitizer to turn into src="#".
    const files = Array.from((event.clipboardData && event.clipboardData.items) || [])
      .filter(function (item) { return item.kind === 'file' && /^image\\//i.test(item.type || ''); });
    // Text copied from a page arrives dressed in that page's fonts, sizes and colours, which the
    // paste filter (lib/pastedHtmlScript.ts) takes off. It runs here, inside the field, so nothing
    // has to travel to the app and back before the text is in. A paste that carries plain text
    // only is left to the browser.
    let pastedHtml = '';
    let pastedText = '';
    try {
      pastedHtml = (event.clipboardData && event.clipboardData.getData('text/html')) || '';
      pastedText = (event.clipboardData && event.clipboardData.getData('text/plain')) || '';
    } catch (error) {
      pastedHtml = '';
    }
    const embedded = pictures.extractEmbedded(pastedHtml);
    if (embedded.html.length > 2000000) embedded.html = '';
    // Word, Excel and PowerPoint put a picture of the copied text beside the text itself; the
    // words are what was copied. Markup without words (a picture copied from a page) is a picture.
    const words = files.length ? pasteFilter.sanitize(embedded.html).replace(/<[^>]+>|&nbsp;|\\s/g, '') : '';
    if (files.length && !words) {
      event.preventDefault();
      saveSelection();
      pictures.addFiles(files.map(function (item) { return item.getAsFile(); }));
      return;
    }
    if (!embedded.html) return;
    const filtered = pasteFilter.fieldHtml(embedded.html, pastedText);
    if (!filtered) return;
    event.preventDefault();
    saveSelection();
    pictures.insertPasted(filtered, embedded.pictures);
  });
  // The focused field owns the toolbar, so its state is always resent: the previous field's
  // reading is still what the toolbar shows, and a deduplicated report would leave it there.
  editor.addEventListener('focus', function () { post({ type: 'focus' }); reportState(true); reportCaret(true); });
  editor.addEventListener('blur', saveSelection);
  window.addEventListener('pagehide', saveSelection);
  editor.addEventListener('keyup', function () { saveSelection(); reportState(false); });
  editor.addEventListener('mouseup', function () { saveSelection(); reportState(false); });
  editor.addEventListener('touchend', function () { saveSelection(); reportState(false); });
  document.addEventListener('selectionchange', function () {
    const selection = window.getSelection();
    if (selection && selection.rangeCount && editor.contains(selection.anchorNode)) {
      saveSelection();
      reportState(false);
      reportCaret(false);
    }
  });
  // A line added at the end shows only once the host has made the frame taller.
  window.addEventListener('resize', function () { reportCaret(false); });
  if (window.ResizeObserver) new ResizeObserver(reportHeight).observe(editor);
  reportHeight();
  post({ type: 'ready' });
})();`;

/** CSP source that allows exactly {@link RICH_TEXT_EDITOR_SCRIPT} to run. */
export const RICH_TEXT_EDITOR_SCRIPT_HASH = cspHashSource(RICH_TEXT_EDITOR_SCRIPT);
