/**
 * How a note field takes in pictures and lets one be changed, as source the field's own document
 * runs (lib/richTextEditorScript.ts adds it to the field script).
 *
 * Every picture that enters without the paper-clip becomes a media file, as in Anki: a pasted or
 * dropped picture file, and a picture written into pasted HTML as a `data:` URL. The document only
 * redraws it as PNG or JPEG; the app stores the file and answers with its name, and the reference
 * goes in at the caret. Until then a save's flush is held, so a save pressed straight after a
 * paste writes the note with its picture.
 *
 * A picture tapped in the field gets a frame and a button that asks the app for its options (size,
 * crop, remove). Both are drawn beside the field's content, never in it, so nothing of them can be
 * saved. A change replaces the element through execCommand, which keeps it on the undo stack.
 *
 * Plain script text without template interpolation, and nothing in it an inline script element
 * could mistake for markup.
 */
export const FIELD_PICTURE_SCRIPT = String.raw`
function createTusFieldPictures(host) {
  var MAX_DIMENSION = 4096;
  var MAX_PICTURES = 40;
  var EMBEDDED = /data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+\/=]+/gi;
  var PLACEHOLDER = 'tus-pasted-picture-';
  var editor = host.editor;

  // ---- a save waits for what is still on its way into the field ----
  var pending = 0;
  var heldTokens = [];
  function hold() { pending += 1; }
  function release() {
    pending -= 1;
    if (pending === 0) heldTokens.splice(0).forEach(function (token) { host.post({ type: 'flushed', token: token }); });
  }
  function answerFlush(token) {
    if (pending === 0) { host.post({ type: 'flushed', token: token }); return; }
    heldTokens.push(token);
    host.post({ type: 'flushHeld', token: token });
  }

  // ---- storing ----
  var waiting = {};
  var sequence = 0;

  // Redraws one picture and hands it to the app; done gets the stored file's name, or null.
  function storeUrl(url, done) {
    var image = new Image();
    image.onload = function () {
      var dataUrl = '';
      try {
        var canvas = document.createElement('canvas');
        var sourceWidth = image.naturalWidth || image.width;
        var sourceHeight = image.naturalHeight || image.height;
        var scale = Math.min(1, MAX_DIMENSION / Math.max(sourceWidth, sourceHeight));
        canvas.width = Math.max(1, Math.round(sourceWidth * scale));
        canvas.height = Math.max(1, Math.round(sourceHeight * scale));
        var context = canvas.getContext('2d');
        if (!context) { done(null); return; }
        if (!host.asPng) {
          // JPEG has no transparency; a transparent area would otherwise turn black.
          context.fillStyle = '#ffffff';
          context.fillRect(0, 0, canvas.width, canvas.height);
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        dataUrl = host.asPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.9);
      } catch (error) {
        done(null);
        return;
      }
      sequence += 1;
      waiting[sequence] = done;
      host.post({ type: 'pasteImage', id: sequence, dataUrl: dataUrl });
    };
    image.onerror = function () { done(null); };
    image.src = url;
  }

  // The app's answer: the name the picture was stored under, or null when it could not be.
  function stored(id, filename) {
    var done = waiting[id];
    if (!done) return;
    delete waiting[id];
    done(typeof filename === 'string' && filename ? filename : null);
  }

  function store(source, done) {
    if (typeof source === 'string') { storeUrl(source, done); return; }
    if (!source) { done(null); return; }
    var reader = new FileReader();
    reader.onload = function () { storeUrl(String(reader.result || ''), done); };
    reader.onerror = function () { done(null); };
    reader.readAsDataURL(source);
  }

  // One after another, so the pictures keep their order and only one is in memory at a time.
  function storeAll(sources, done) {
    var names = [];
    (function next() {
      if (names.length === sources.length) { done(names); return; }
      store(sources[names.length], function (name) { names.push(name); next(); });
    })();
  }

  function reportFailures(names) {
    var failed = names.filter(function (name) { return !name; }).length;
    if (failed) host.post({ type: 'pictureFailed', failed: failed, total: names.length });
  }

  function insertAndRelease(html) {
    try {
      if (html) host.insert(html);
    } finally {
      release();
    }
  }

  function addFiles(files) {
    hold();
    storeAll(files.slice(0, MAX_PICTURES), function (names) {
      insertAndRelease(names.filter(Boolean).map(function (name) { return '<img src="' + name + '">'; }).join(''));
      reportFailures(names);
    });
  }

  // ---- pasted HTML ----
  // Takes the pictures written into the HTML itself out of it, so neither the filter nor the
  // field ever handles megabytes of base64; insertPasted puts their stored names in their place.
  function extractEmbedded(html) {
    var pictures = [];
    var text = html.replace(EMBEDDED, function (url) {
      pictures.push(url);
      return PLACEHOLDER + (pictures.length - 1);
    });
    return { html: text, pictures: pictures };
  }

  function insertPasted(html, pictures) {
    hold();
    // On the document's next turn, outside the paste event, as every other insertion.
    setTimeout(function () {
      if (!pictures.length) { insertAndRelease(html); return; }
      storeAll(pictures.slice(0, MAX_PICTURES), function (names) {
        insertAndRelease(html.replace(/<img\b[^>]*\bsrc="tus-pasted-picture-(\d+)"[^>]*>/gi, function (tag, index) {
          var name = names[Number(index)];
          return name ? tag.replace(PLACEHOLDER + index, name) : '';
        }));
        reportFailures(names);
      });
    }, 0);
  }

  // ---- drag and drop ----
  function carriesFiles(event) {
    var types = event.dataTransfer && event.dataTransfer.types;
    return !!types && Array.prototype.indexOf.call(types, 'Files') !== -1;
  }
  function placeCaretAt(x, y) {
    if (!document.caretRangeFromPoint) return;
    var range = document.caretRangeFromPoint(x, y);
    var selection = window.getSelection();
    if (!range || !selection || !editor.contains(range.startContainer)) return;
    selection.removeAllRanges();
    selection.addRange(range);
  }
  document.addEventListener('dragover', function (event) { if (carriesFiles(event)) event.preventDefault(); });
  document.addEventListener('drop', function (event) {
    // Left alone, the browser would open the file in place of the field and take the text with it.
    if (!carriesFiles(event)) return;
    event.preventDefault();
    if (!host.editable) return;
    var pictures = Array.prototype.filter.call(event.dataTransfer.files || [], function (file) {
      return /^image\//i.test(file.type || '');
    });
    if (!pictures.length) { host.post({ type: 'pictureFailed', failed: 0, total: 0 }); return; }
    placeCaretAt(event.clientX, event.clientY);
    host.saveSelection();
    addFiles(pictures);
  });

  // ---- the tapped picture ----
  var current = null;
  var tools = null;

  function buildTools() {
    tools = document.createElement('div');
    tools.id = 'tus-picture-tools';
    tools.innerHTML = '<button type="button"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'
      + '<circle cx="5.5" cy="12" r="1.75"/><circle cx="12" cy="12" r="1.75"/><circle cx="18.5" cy="12" r="1.75"/></svg></button>';
    var button = tools.firstChild;
    button.setAttribute('aria-label', host.optionsLabel);
    // The field keeps its caret while the button is pressed.
    button.addEventListener('mousedown', function (event) { event.preventDefault(); });
    button.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      if (!current) return;
      host.post({
        type: 'picture',
        filename: current.getAttribute('data-tus-src') || current.getAttribute('src') || '',
        width: (current.style && current.style.width) || ''
      });
    });
    document.body.appendChild(tools);
  }

  function hideTools() { if (tools) tools.style.display = 'none'; }

  function refreshTools() {
    if (!tools || tools.style.display === 'none') return;
    if (!current || !editor.contains(current)) { hideTools(); return; }
    var box = current.getBoundingClientRect();
    tools.style.left = (box.left + window.scrollX) + 'px';
    tools.style.top = (box.top + window.scrollY) + 'px';
    tools.style.width = box.width + 'px';
    tools.style.height = box.height + 'px';
  }

  editor.addEventListener('click', function (event) {
    var target = event.target;
    if (!host.editable || !target || target.tagName !== 'IMG' || target.closest('tus-source')) { hideTools(); return; }
    current = target;
    if (!tools) buildTools();
    tools.style.display = 'block';
    refreshTools();
  });
  editor.addEventListener('input', hideTools);

  // Swaps the picture for an edited copy (or nothing) as one undoable step, keyboard left down.
  function change(request) {
    var picture = current;
    if (!host.editable || !picture || !editor.contains(picture)) return;
    host.quietly(function () {
      editor.focus();
      var selection = window.getSelection();
      var range = document.createRange();
      range.selectNode(picture);
      selection.removeAllRanges();
      selection.addRange(range);
      if (request.action === 'remove') {
        host.edit(function () { return document.execCommand('delete'); });
        current = null;
      } else {
        var copy = picture.cloneNode(false);
        if (request.action === 'width') {
          copy.removeAttribute('width');
          copy.removeAttribute('height');
          copy.style.removeProperty('height');
          if (request.value) copy.style.width = request.value;
          else copy.style.removeProperty('width');
          if (!copy.getAttribute('style')) copy.removeAttribute('style');
        } else if (request.action === 'replace') {
          copy.removeAttribute('data-tus-src');
          copy.setAttribute('src', request.value);
        }
        copy.setAttribute('data-tus-picked', '');
        host.edit(function () { return document.execCommand('insertHTML', false, host.showable(copy.outerHTML)); });
        current = editor.querySelector('[data-tus-picked]');
        if (current) current.removeAttribute('data-tus-picked');
      }
      hideTools();
      host.changed();
    });
  }

  return {
    hold: hold, release: release, answerFlush: answerFlush, isPending: function () { return pending > 0; },
    stored: stored, addFiles: addFiles, extractEmbedded: extractEmbedded, insertPasted: insertPasted,
    change: change, hideTools: hideTools, refreshTools: refreshTools
  };
}
`;
