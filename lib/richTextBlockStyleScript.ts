/**
 * The paragraph-level part of the formatting bridge: which blocks a selection touches, and line
 * spacing on them with an undo step of its own. Source text for the same reason as the bridge
 * itself; `richTextBridgeScript()` (lib/richTextCommands.ts) writes it into its own function body,
 * whose variables and helpers it uses, so it does not run alone.
 */
export const BLOCK_STYLE_SCRIPT = `  // The blocks a selection touches, for the paragraph-level controls. A collapsed caret yields
  // the one block it sits in; a selection spanning three paragraphs yields all three, which is
  // what makes line spacing behave the way Word's paragraph menu does rather than only changing
  // the paragraph the selection happens to start in.
  function blockElementsInRange(range) {
    var blocks = [];
    if (!range) return blocks;

    function blockFor(node) {
      var walk = elementFor(node);
      var guard = 0;
      while (walk && walk !== editor && walk.nodeType === 1 && guard < 64) {
        if (BLOCK_CONTAINER_TAGS.indexOf(String(walk.tagName || '').toLowerCase()) !== -1) return walk;
        walk = walk.parentElement || walk.parentNode;
        guard += 1;
      }
      return null;
    }

    function push(element) {
      if (element && blocks.indexOf(element) === -1) blocks.push(element);
    }

    push(blockFor(range.startContainer));
    if (range.collapsed) return blocks;
    push(blockFor(range.endContainer));

    var container = elementFor(range.commonAncestorContainer);
    if (!container || typeof doc.createTreeWalker !== 'function') return blocks;
    var walker;
    try {
      walker = doc.createTreeWalker(container, 4 /* NodeFilter.SHOW_TEXT */, null);
    } catch (error) {
      return blocks;
    }
    var node = walker.nextNode ? walker.nextNode() : null;
    var guard = 0;
    while (node && guard < 4096) {
      if (String(node.nodeValue || '').trim() && rangeHoldsNode(range, node)) push(blockFor(node));
      node = walker.nextNode ? walker.nextNode() : null;
      guard += 1;
    }
    return blocks;
  }

  // Write one paragraph declaration. An empty value removes it instead of writing an empty one,
  // so "reset to default" leaves clean HTML rather than an empty declaration behind.
  function writeBlockStyle(element, property, value) {
    var style = element && element.style;
    if (!style) return false;
    if (value) style[property] = value;
    else if (typeof style.removeProperty === 'function') style.removeProperty(hyphenate(property));
    else style[property] = '';
    return true;
  }

  // Word's Undo shows you what it undid. When the caret has since moved out of every paragraph a
  // step touched, it is collapsed back into the first of them so the restored spacing is on
  // screen. A caret already inside one of them is left exactly where the user put it. Best effort
  // only: a document that cannot build the range keeps the caret it has.
  function revealBlock(entries) {
    var target = null;
    for (var index = 0; index < entries.length && !target; index += 1) {
      if (insideEditor(entries[index].element)) target = entries[index].element;
    }
    if (!target) return false;
    var live = liveCaretRange();
    var walk = live ? elementFor(live.startContainer) : null;
    var guard = 0;
    while (walk && walk !== editor && guard < 64) {
      if (walk === target) return false;
      walk = walk.parentElement || walk.parentNode;
      guard += 1;
    }
    try {
      var caret = doc.createRange();
      caret.selectNodeContents(target);
      caret.collapse(true);
      var selection = activeSelection();
      if (!selection) return false;
      selection.removeAllRanges();
      selection.addRange(caret);
      savedRange = caret.cloneRange();
      return true;
    } catch (error) {
      return false;
    }
  }

  // Paragraph-level formatting execCommand has no verb for.
  //
  // WebKit's undo stack only records its own editing commands, so a declaration written straight
  // onto the element is invisible to it. Rather than leave the change outside Undo, the step is
  // recorded here with the value each block held before it, and runHistory puts those values
  // back when the step comes up. That keeps the caret and every inline style in the block, which
  // rebuilding the blocks through insertHTML to make WebKit record the edit would not.
  //
  // A press that would write the value a block already has is not an edit: choosing 1.5 twice
  // leaves one thing to undo, the way a word processor's paragraph menu does.
  function applyBlockStyle(property, value) {
    var restored = restoreSelection();
    var blocks = blockElementsInRange(editorRange());
    if (!blocks.length) return { restored: restored, applied: false };
    var after = value ? String(value) : '';
    var step = { kind: 'blockStyle', property: property, blocks: [] };
    suppressAutoEdits = true;
    try {
      for (var index = 0; index < blocks.length; index += 1) {
        var element = blocks[index];
        if (!element.style) continue;
        var before = String(element.style[property] || '');
        if (before === after) continue;
        if (!writeBlockStyle(element, property, after)) continue;
        step.blocks.push({ element: element, before: before, after: after });
      }
    } finally {
      suppressAutoEdits = false;
    }
    if (!step.blocks.length) return { restored: restored, applied: false };
    recordStep(step);
    lastEditKind = 'command';
    lastEditStamp = Date.now();
    return { restored: restored, applied: true };
  }`;
