import { isBareMediaReference } from './mediaStore';

/**
 * How wide a picture in a note field is shown. The widths are shares of the card, so a picture
 * keeps its place in the layout on a phone and on a wide window; "original" writes no width and
 * the picture is only ever shrunk to fit.
 */
export const FIELD_PICTURE_SIZES = [
    { key: 'small', width: '30%', tr: 'Küçük', en: 'Small' },
    { key: 'medium', width: '50%', tr: 'Orta', en: 'Medium' },
    { key: 'large', width: '75%', tr: 'Büyük', en: 'Large' },
    { key: 'original', width: '', tr: 'Özgün', en: 'Original' },
] as const;

export type FieldPictureSizeKey = (typeof FIELD_PICTURE_SIZES)[number]['key'];

/** The size a width stands for; `other` for one these sizes did not write. */
export function fieldPictureSize(width: string): FieldPictureSizeKey | 'other' {
    return FIELD_PICTURE_SIZES.find((size) => size.width === width.trim())?.key ?? 'other';
}

/**
 * Whether the photo editor can take the picture: a stored file, and not one it would flatten
 * (an animated GIF would keep one frame, a drawing would lose its sharp lines).
 */
export function isEditablePicture(filename: string): boolean {
    return filename !== '' && isBareMediaReference(filename) && !/\.(?:gif|svg)$/i.test(filename);
}
