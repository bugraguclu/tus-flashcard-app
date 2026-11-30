import { createContext, useContext } from 'react';

/**
 * Set by a dialog's action row. A plain (text-only) button there draws no box, so the empty top
 * and bottom of its 44-point hit area would read as a gap between the content and the buttons
 * (and under them); inside this row it lets that hit area overlap the spacing around it instead.
 * Kept out of `Dialog.tsx` because `Button.tsx` reads it and the dialog imports the button.
 */
const DialogActionRowContext = createContext(false);

export const DialogActionRowProvider = DialogActionRowContext.Provider;

export function useInDialogActionRow(): boolean {
    return useContext(DialogActionRowContext);
}
