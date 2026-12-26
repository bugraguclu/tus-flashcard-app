import { useModalHandoff } from '../../hooks/useModalHandoff';
import { MenuDialog, MenuItem } from '../ui/Menu';

export interface SessionMenuItem {
    key: string;
    label: string;
    hint?: string;
    destructive?: boolean;
    onPress: () => void;
}

interface SessionActionsMenuProps {
    visible: boolean;
    title: string;
    items: SessionMenuItem[];
    onClose: () => void;
}

/** The centred action list a session's ••• button opens, on the Kronometre and in the calendar. */
export default function SessionActionsMenu({ visible, title, items, onClose }: SessionActionsMenuProps) {
    // Every item closes the menu and opens something else (the editor sheet, an alert, a
    // screen), which then appears at once instead of after the menu's fade (see useModalHandoff).
    const handoff = useModalHandoff(visible);

    return (
        <MenuDialog visible={visible} title={title} onClose={onClose} closeAtOnce={handoff.closeAtOnce}>
            {items.map((item) => (
                <MenuItem
                    key={item.key}
                    label={item.label}
                    hint={item.hint}
                    destructive={item.destructive}
                    onPress={() => handoff.handOff(item.onPress)}
                />
            ))}
        </MenuDialog>
    );
}
