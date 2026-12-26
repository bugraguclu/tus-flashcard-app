import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * `modules/deck-shortcuts/ios/TextLastLine.m` gives React Native's text drawing one pixel of room,
 * without which enlarged text can lose its last line on iPhone. It replaces a method by name and
 * passes its C++ arguments on unseen, so a React Native upgrade that changes the method, or fixes
 * the rounding, has to be noticed here.
 */
const root = process.cwd();
const manager = path.join(
    root,
    'node_modules/react-native/ReactCommon/react/renderer/textlayoutmanager/platform/ios/react/renderer/textlayoutmanager',
);
const read = (...parts: string[]) => fs.readFileSync(path.join(...parts), 'utf8');

describe('the last line of enlarged text on iPhone', () => {
    it('replaces the drawing method React Native still has', () => {
        const declaration = read(manager, 'RCTTextLayoutManager.h').replace(/\s+/g, ' ');
        expect(declaration).toContain(
            '- (void)drawAttributedString:(facebook::react::AttributedString)attributedString '
            + 'paragraphAttributes:(facebook::react::ParagraphAttributes)paragraphAttributes '
            + 'frame:(CGRect)frame '
            + 'drawHighlightPath:(void (^_Nullable)(UIBezierPath *highlightPath))block;',
        );
        expect(read(root, 'modules/deck-shortcuts/ios/TextLastLine.m'))
            .toContain('drawAttributedString:paragraphAttributes:frame:drawHighlightPath:');
        expect(read(root, 'modules/deck-shortcuts/ios/DeckShortcuts.podspec')).toContain('**/*.{swift,m}');
    });

    it('is still needed: the text is laid out again in the rounded frame', () => {
        const source = read(manager, 'RCTTextLayoutManager.mm').replace(/\s+/g, ' ');
        expect(source).toContain('paragraphAttributes:paragraphAttributes size:frame.size]');
    });
});
