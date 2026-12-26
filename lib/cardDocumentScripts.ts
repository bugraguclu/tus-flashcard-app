/**
 * Scripts the reviewer's card view runs inside the card document: binding Anki's hint reveal,
 * reporting the card's height, and reporting where the answer starts. `components/CardWebView.tsx`
 * injects them; they post their findings back through `window.ReactNativeWebView`.
 */
import { MATHJAX_TYPESET_EVENT, MATHJAX_TYPESET_PROMISE } from './mathjax';

/**
 * Anki's `{{hint:Field}}` ships an inline onclick that the sanitizer strips, so the reveal is
 * bound here instead. The markup itself stays Anki's, which is what the note type styles.
 */
export const HINT_BINDER = `(function(){
    var links = document.querySelectorAll('a.hint[data-hint-target]');
    for (var index = 0; index < links.length; index++) {
        links[index].addEventListener('click', function(event){
            event.preventDefault();
            var target = document.getElementById(this.getAttribute('data-hint-target'));
            if (!target) return;
            target.style.display = 'block';
            this.style.display = 'none';
        });
    }
})();`;

/**
 * Measures the rendered card and reports its height back to React Native. Runs after load and
 * again whenever images finish or the layout changes, so cloze reveals and late-loading media
 * resize the frame instead of being clipped.
 *
 * Trailing padding is capped rather than measured. Templates written for Anki's full-screen
 * reviewer pad the bottom of the card so its last line clears the answer bar — the AnKing note
 * type adds 5em on mobile plus 2rem under `#qa` — and in a frame that sizes itself to the card
 * that padding is a screenful of blank space under every card. A sentinel after the last child
 * of `#qa` marks where the content ends; padding is empty by definition, so trimming it never
 * clips anything the card shows.
 */
export const HEIGHT_REPORTER = `(function(){
    var lastHeight = 0;
    var MAX_TRAILING_SPACE = 16;
    function sentinel(){
        var qa = document.getElementById('qa');
        if (!qa) return null;
        var marker = document.getElementById('tus-content-end');
        if (!marker) {
            marker = document.createElement('div');
            marker.id = 'tus-content-end';
            marker.setAttribute('aria-hidden', 'true');
            marker.style.cssText = 'display:block;height:0;margin:0;padding:0;border:0;clear:both;';
        }
        if (marker.parentNode !== qa || qa.lastChild !== marker) qa.appendChild(marker);
        return marker;
    }
    function report(){
        var body = document.body;
        if (!body) return;
        // The card element, not the document: documentElement.scrollHeight is never smaller than
        // the viewport, so measuring it would lock the frame at whatever height it already has.
        var card = document.querySelector('.card');
        var height = body.scrollHeight;
        if (card) {
            var rect = card.getBoundingClientRect();
            // Down to the card's bottom edge from the top of the page, not the card's own height:
            // a top margin on its first line collapses through the card and pushes the whole box
            // down, so a frame of rect.height would cut that much off the last line.
            height = Math.max(rect.height, rect.bottom + (window.pageYOffset || 0));
            var end = sentinel();
            if (end) {
                var trailing = rect.bottom - end.getBoundingClientRect().top;
                if (trailing > MAX_TRAILING_SPACE) height -= trailing - MAX_TRAILING_SPACE;
            }
            height = Math.ceil(height);
        }
        if (Math.abs(height - lastHeight) <= 1) return;
        lastHeight = height;
        if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(String(height));
    }
    report();
    window.addEventListener('load', report);
    document.addEventListener('${MATHJAX_TYPESET_EVENT}', report);
    // A revealed hint changes the card's height, so re-measure after the reveal runs.
    document.addEventListener('click', function(){ setTimeout(report, 0); });
    window.addEventListener('resize', report);
    if (window.ResizeObserver) new ResizeObserver(report).observe(document.body);
    var images = document.images;
    for (var index = 0; index < images.length; index++) {
        images[index].addEventListener('load', report);
        images[index].addEventListener('error', report);
    }
    setTimeout(report, 150);
    setTimeout(report, 600);
})();
${HINT_BINDER}
true;`;

/**
 * Reports where the answer starts, so the reviewer can scroll to it the way Anki does: its
 * reviewer brings the element with `id=answer` to the top of the view once the side's images
 * have loaded, which is why the reveal waits for them here too. The stock templates put that id
 * on the `<hr>` between the question and the answer; a template without one is not scrolled.
 * Typeset formulas change the height above it too, so a side with math waits for MathJax first.
 * https://docs.ankiweb.net/templates/styling.html#fading-and-scrolling
 */
export const ANSWER_ANCHOR_REPORTER = `(window.${MATHJAX_TYPESET_PROMISE} || Promise.resolve()).then(function(){
    function post(){
        var anchor = document.getElementById('answer');
        if (!anchor || !window.ReactNativeWebView) return;
        var top = anchor.getBoundingClientRect().top + (window.pageYOffset || 0);
        window.ReactNativeWebView.postMessage('ANSWER:' + Math.max(0, Math.round(top)));
    }
    var pending = Array.prototype.filter.call(document.images, function(image){ return !image.complete; });
    if (pending.length === 0) { post(); return; }
    var remaining = pending.length;
    function settle(){ remaining -= 1; if (remaining === 0) post(); }
    pending.forEach(function(image){
        image.addEventListener('load', settle);
        image.addEventListener('error', settle);
    });
});`;

/** The same report for a browser, whose card frame runs no scripts: the page reads the document. */
export function whenAnswerAnchorSettles(doc: Document, report: (offsetY: number) => void): void {
    const post = () => {
        const anchor = doc.getElementById('answer');
        if (anchor) report(Math.max(0, Math.round(anchor.getBoundingClientRect().top + (doc.defaultView?.pageYOffset ?? 0))));
    };
    const pending = Array.from(doc.images).filter((image) => !image.complete);
    let remaining = pending.length;
    if (remaining === 0) { post(); return; }
    const settle = () => { remaining -= 1; if (remaining === 0) post(); };
    for (const image of pending) {
        image.addEventListener('load', settle, { once: true });
        image.addEventListener('error', settle, { once: true });
    }
}
