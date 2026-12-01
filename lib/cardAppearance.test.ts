import { describe, expect, it } from 'vitest';
import {
    authoredCanvas,
    catalogCardCss,
    documentCss,
    legacyTusCardCss,
    parseCssColor,
    relativeLuminance,
    reviewerCanvasCss,
} from './cardAppearance';

const STOCK_CSS = '.card { font-family: arial; font-size: 20px; text-align: center; color: black; background-color: white; }';
const ANKING_CSS = `/* BACKGROUND COLOR */ .card { background-color: #D1CFCE; }
.nightMode.card, .night_mode .card { background-color: #272828!important; }`;
const LEGACY_TUS_CSS = '.card { font-family: -apple-system, sans-serif; color: #2c3e36; background-color: #f4faf7; padding: 20px; }';

describe('parseCssColor', () => {
    it('reads hex, functional and named colours', () => {
        expect(parseCssColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
        expect(parseCssColor('#D1CFCE')).toEqual({ r: 209, g: 207, b: 206, a: 1 });
        expect(parseCssColor('rgba(0, 0, 0, 0.5)')).toEqual({ r: 0, g: 0, b: 0, a: 0.5 });
        expect(parseCssColor('rgb(100% 100% 100%)')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
        expect(parseCssColor('White')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    });

    it('converts hsl to its rgb channels', () => {
        const color = parseCssColor('hsl(0, 0%, 100%)');
        expect(color && Math.round(color.r)).toBe(255);
        expect(color && Math.round(color.b)).toBe(255);
    });

    it('refuses what it cannot judge', () => {
        expect(parseCssColor('var(--bg)')).toBeNull();
        expect(parseCssColor('rebeccapurple')).toBeNull();
        expect(parseCssColor('#12')).toBeNull();
    });
});

describe('relativeLuminance', () => {
    it('spans white to black', () => {
        expect(relativeLuminance({ r: 255, g: 255, b: 255, a: 1 })).toBeCloseTo(1);
        expect(relativeLuminance({ r: 0, g: 0, b: 0, a: 1 })).toBeCloseTo(0);
    });

    it('composites a translucent paint over a white page', () => {
        expect(relativeLuminance({ r: 0, g: 0, b: 0, a: 0 })).toBeCloseTo(1);
        expect(relativeLuminance({ r: 0, g: 0, b: 0, a: 0.05 })).toBeGreaterThan(0.8);
    });
});

describe('authoredCanvas', () => {
    it('reads the stock white page and the legacy near-white page as light', () => {
        expect(authoredCanvas(STOCK_CSS)).toBe('light');
        expect(authoredCanvas(LEGACY_TUS_CSS)).toBe('light');
        expect(authoredCanvas('body { background: #fdf6e3 no-repeat; }')).toBe('light');
        expect(authoredCanvas(':root { background-color: ivory }')).toBe('light');
    });

    it('keeps a darker or patterned page as the author wrote it', () => {
        expect(authoredCanvas(ANKING_CSS)).toBe('custom');
        expect(authoredCanvas('.card { background: #1e1e1e; color: #eee; }')).toBe('custom');
        expect(authoredCanvas('.card { background: white url("paper.png"); }')).toBe('custom');
        expect(authoredCanvas('.card { background-color: white; background-image: url(paper.png); }')).toBe('custom');
        expect(authoredCanvas('.mobile .card { background-color: var(--page); }')).toBe('custom');
    });

    it('ignores night-mode rules, element styling and comments', () => {
        expect(authoredCanvas('.nightMode.card { background: #000; } .card { background: white; }')).toBe('light');
        expect(authoredCanvas('.cloze { background: #000; } .card img { background: black; }')).toBe('none');
        expect(authoredCanvas('/* .card { background: black; } */ .card { color: black; }')).toBe('none');
        expect(authoredCanvas('.card:hover { background: black; }')).toBe('none');
    });

    it('treats transparent and keyword-only shorthands as painting nothing', () => {
        expect(authoredCanvas('.card { background: transparent; }')).toBe('none');
        expect(authoredCanvas('body { background: none; } .card { background: no-repeat; }')).toBe('none');
    });

    it('reads rules nested in @media blocks with their own selector', () => {
        expect(authoredCanvas('@media (max-width: 600px) { .card { background: black; } }')).toBe('custom');
    });
});

describe('documentCss', () => {
    it('collects every style block in order', () => {
        expect(documentCss('<style>a{}</style><div>x</div><style media="all">b{}</style>')).toBe('a{}\nb{}');
    });
});

describe('reviewerCanvasCss', () => {
    it('hands a stock white page to the reviewer in light mode', () => {
        const css = reviewerCanvasCss({ authoredCss: STOCK_CSS, nightMode: false });
        expect(css).toContain('color-scheme:light');
        expect(css).toContain('html,body{background-color:transparent!important;}');
        expect(css).toContain('.card.card,#qa{background-color:transparent!important;}');
    });

    it('keeps a custom page in light mode', () => {
        expect(reviewerCanvasCss({ authoredCss: ANKING_CSS, nightMode: false }))
            .toBe(':root{color-scheme:light;}');
    });

    it('leaves the night page to Anki’s rule, which is emitted before the note type’s CSS', () => {
        const css = reviewerCanvasCss({ authoredCss: STOCK_CSS, nightMode: true });
        expect(css).toBe(':root{color-scheme:dark;}html,body{background-color:transparent!important;}');
        // Not `.card.card`: a note type's `.nightMode.card` (0,2,0) must be able to repaint the page.
        expect(css).not.toContain('.card.card');
    });

    it('always gives a catalog page to the reviewer', () => {
        const light = reviewerCanvasCss({ authoredCss: ANKING_CSS, catalogPack: 'bka-tus', nightMode: false });
        expect(light).toContain('html,body{background:transparent!important;}');
        expect(light).toContain('.card.card,#qa{background:transparent!important;}');

        const night = reviewerCanvasCss({ authoredCss: STOCK_CSS, catalogPack: 'bka-tus', nightMode: true });
        expect(night).toContain('.card.card,#qa{background:transparent!important;}');
        expect(night).not.toContain('div.nightMode');
    });
});

describe('catalogCardCss', () => {
    const palette = { textColor: '#2c3e36', clozeColor: '#1d5fa6' };

    it('gives catalog cards the theme colours in light and night mode alike', () => {
        for (const nightMode of [false, true]) {
            expect(catalogCardCss({ ...palette, nightMode }))
                .toBe('.card.card{color:#2c3e36;}.card.card .cloze{color:#1d5fa6;}');
        }
    });

    it('outranks the catalog template’s own colours, night rules included', () => {
        // The template's strongest colour rules are `.card.nightMode` and `.nightMode .cloze`
        // (two classes); these come later with at least as many.
        const css = catalogCardCss(palette);
        expect(css).toContain('.card.card{');
        expect(css).toContain('.card.card .cloze{');
        expect(css).not.toContain('!important');
    });

    it('hides nothing: the catalog template has no chrome to drop', () => {
        expect(catalogCardCss(palette)).not.toContain('display:none');
    });
});

describe('legacyTusCardCss', () => {
    const palette = { secondaryText: '#bac7c0', mutedText: '#87948e' };

    it('leaves the light palette the note type was written in alone', () => {
        expect(legacyTusCardCss({ ...palette, nightMode: false })).toBe('');
    });

    it('moves the answer and source lines to the dark palette at night', () => {
        expect(legacyTusCardCss({ ...palette, nightMode: true }))
            .toBe('.nightMode .answer{color:#bac7c0;}.nightMode .source{color:#87948e;}');
    });
});
