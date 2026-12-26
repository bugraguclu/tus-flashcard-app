// Transparent reviewer whiteboard with a compact mobile toolbar and undoable ink history.

import React, {
    createContext,
    forwardRef,
    useCallback,
    useContext,
    useEffect,
    useImperativeHandle,
    useMemo,
    useReducer,
    useRef,
    useState,
} from 'react';
import {
    ActivityIndicator,
    View,
    StyleSheet,
    PanResponder,
    Platform,
    type PanResponderInstance,
    type StyleProp,
    type ViewStyle,
} from 'react-native';
import { Text } from './AppText';
import Svg, { Path } from 'react-native-svg';
import * as Sharing from 'expo-sharing';
import { Spacing, FontSize, useThemeColors, type ColorScheme } from '../constants/theme';
import { alert, confirm } from '../lib/confirm';
import { shareOrDownloadFileWeb } from '../lib/files';
import { useI18n } from '../hooks/useI18n';
import {
    EMPTY_WHITEBOARD_HISTORY,
    strokeHitByEraser,
    whiteboardHistoryReducer,
    whiteboardInkShift,
    type WhiteboardHistory,
    type WhiteboardPoint,
    type WhiteboardStroke,
} from '../lib/whiteboardGeometry';
import {
    WHITEBOARD_IMAGE_MIME_TYPE,
    whiteboardImageFileName,
    whiteboardSaveNotice,
    whiteboardSaveSize,
    type WhiteboardHandOff,
} from '../lib/whiteboardExport';
import type { WhiteboardCardSnapshot } from '../lib/whiteboardSession';
import {
    rasterizeStrokesToPng,
    renderStrokePaths,
    shareWhiteboardImage,
    useWhiteboardPageCapture,
} from './whiteboardSave';
import { EraserGlyph, PenGlyph } from './drawing/drawingGlyphs';
import { ToolButton } from './ui/Bars';
import { CheckIcon, CloseIcon, RedoIcon, UndoIcon } from './ui/icons';
import { Radius, Shadow } from './ui/tokens';

export interface WhiteboardHandle {
    /** Reset ink and history immediately (used when advancing to another card). */
    clear: () => void;
    /** Ask before clearing the current drawing; the operation remains undoable. */
    requestClear: () => void;
    undo: () => void;
    redo: () => void;
    save: () => Promise<void>;
    hasContent: () => boolean;
    getSnapshot: () => WhiteboardCardSnapshot;
    restoreSnapshot: (snapshot: WhiteboardCardSnapshot) => void;
}

export interface WhiteboardProviderProps {
    children?: React.ReactNode;
    /** When false, ink remains visible while all touches pass through to the reviewer. */
    active: boolean;
    /**
     * Whether new strokes may be drawn. Ink and the toolbar stay put when this is false, so the
     * learner can still undo, clear or save, but the surface underneath stays tappable — the
     * reviewer uses it for the "all done" screen, whose buttons sit inside the drawable area.
     */
    canDraw?: boolean;
    /**
     * Pen colour to start from, restored per deck and per theme. Undefined keeps the first palette
     * entry, which is what a deck with no stored preference gets.
     */
    penColor?: string;
    /** Fires when the learner picks a colour, so the caller can store it against the deck. */
    onPenColorChange?: (color: string) => void;
    /** Best-effort stylus-only input. Native PanResponder does not expose pointer type reliably. */
    stylusOnly: boolean;
    onContentChange?: (hasContent: boolean) => void;
    onToolbarHeightChange?: (height: number) => void;
    /** Close drawing mode without discarding the ink. */
    onDone?: () => void;
}

export interface WhiteboardCanvasProps {
    style?: StyleProp<ViewStyle>;
}

export interface WhiteboardToolbarProps {
    toolbarTopOffset?: number;
    style?: StyleProp<ViewStyle>;
}

const STROKE_COLORS = ['#e0393e', '#2f7fd6', '#2ea043', '#e8a33d', '#8e44ad', '#111111'];
/** Spoken names for the swatches, in STROKE_COLORS order: VoiceOver reads a name, not a hex code. */
const STROKE_COLOR_NAMES: readonly (readonly [string, string])[] = [
    ['kırmızı', 'red'], ['mavi', 'blue'], ['yeşil', 'green'], ['turuncu', 'orange'], ['mor', 'purple'], ['siyah', 'black'],
];
/** The pen a deck with no stored preference draws with, in either theme. */
export const DEFAULT_WHITEBOARD_PEN_COLOR = STROKE_COLORS[0];
const STROKE_WIDTHS = [2.5, 5, 9];
const MIN_POINT_DISTANCE_SQUARED = 2.25;
const MAX_POINTS_PER_STROKE = 6000;

type DrawingTool = 'pen' | 'eraser';

function isStylusEvent(event: any): boolean {
    const pointerType = event?.nativeEvent?.pointerType;
    if (typeof pointerType === 'string') return pointerType === 'pen';
    return true;
}

interface WhiteboardContextValue {
    board: WhiteboardHistory;
    livePath: string;
    tool: DrawingTool;
    setTool: (tool: DrawingTool) => void;
    color: string;
    pickColor: (color: string) => void;
    strokeWidth: number;
    cycleStrokeWidth: () => void;
    paletteOpen: boolean;
    setPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
    saving: boolean;
    active: boolean;
    canDraw: boolean;
    size: { width: number; height: number };
    setSize: (size: { width: number; height: number }) => void;
    canvasRef: React.RefObject<View | null>;
    panResponder: PanResponderInstance;
    undo: () => void;
    redo: () => void;
    requestClear: () => void;
    reset: () => void;
    save: () => Promise<void>;
    onDone?: () => void;
    onToolbarHeightChange?: (height: number) => void;
}

const WhiteboardContext = createContext<WhiteboardContextValue | null>(null);

export function useWhiteboard(): WhiteboardContextValue {
    const context = useContext(WhiteboardContext);
    if (!context) {
        throw new Error('useWhiteboard must be used within a WhiteboardProvider');
    }
    return context;
}

export const WhiteboardProvider = forwardRef<WhiteboardHandle, WhiteboardProviderProps>(
    function WhiteboardProvider(
        {
            children,
            active,
            canDraw = true,
            penColor,
            onPenColorChange,
            stylusOnly,
            onContentChange,
            onToolbarHeightChange,
            onDone,
        },
        ref,
    ) {
        const { t, l } = useI18n();
        const canvasRef = useRef<View>(null);
        const [board, dispatch] = useReducer(whiteboardHistoryReducer, EMPTY_WHITEBOARD_HISTORY);
        const [livePath, setLivePath] = useState('');
        const [tool, setTool] = useState<DrawingTool>('pen');
        const [color, setColor] = useState(penColor ?? STROKE_COLORS[0]);
        const [strokeWidth, setStrokeWidth] = useState(STROKE_WIDTHS[1]);
        const [paletteOpen, setPaletteOpen] = useState(false);
        const [saving, setSaving] = useState(false);
        const [size, setSizeState] = useState({ width: 0, height: 0 });
        // The canvas width the ink on the board belongs to; 0 before the first layout.
        const inkWidthRef = useRef(0);
        const setSize = useCallback((next: { width: number; height: number }) => {
            setSizeState(next);
            if (next.width <= 0) return;
            const dx = whiteboardInkShift(inkWidthRef.current, next.width);
            if (dx !== 0) dispatch({ type: 'shift', dx });
            inkWidthRef.current = next.width;
        }, []);

        const boardRef = useRef(board);
        boardRef.current = board;
        const toolRef = useRef(tool);
        toolRef.current = tool;
        const colorRef = useRef(color);
        colorRef.current = color;
        const widthRef = useRef(strokeWidth);
        widthRef.current = strokeWidth;
        const stylusOnlyRef = useRef(stylusOnly);
        stylusOnlyRef.current = stylusOnly;
        const activeRef = useRef(active);
        activeRef.current = active;
        const canDrawRef = useRef(canDraw);
        canDrawRef.current = canDraw;

        useEffect(() => {
            if (penColor) setColor(penColor);
        }, [penColor]);

        const pickColor = useCallback((next: string) => {
            setColor(next);
            onPenColorChange?.(next);
        }, [onPenColorChange]);

        const pointsRef = useRef<WhiteboardPoint[]>([]);
        const livePathRef = useRef('');

        useEffect(() => {
            onContentChange?.(board.strokes.length > 0);
        }, [board.strokes.length, onContentChange]);

        useEffect(() => {
            if (!active) {
                setPaletteOpen(false);
                onToolbarHeightChange?.(0);
            }
        }, [active, onToolbarHeightChange]);

        const commitTrail = useCallback((trail: WhiteboardPoint[]) => {
            if (trail.length === 0) return;
            const current = boardRef.current.strokes;
            if (toolRef.current === 'eraser') {
                const radius = Math.max(14, widthRef.current * 3.5);
                const remaining = current.filter((stroke) => !strokeHitByEraser(stroke, trail, radius));
                if (remaining.length !== current.length) dispatch({ type: 'commit', strokes: remaining });
                return;
            }
            dispatch({
                type: 'commit',
                strokes: [...current, { points: trail, color: colorRef.current, width: widthRef.current }],
            });
        }, []);

        const finishGesture = useCallback((commit: boolean) => {
            const trail = pointsRef.current;
            if (commit) commitTrail(trail);
            pointsRef.current = [];
            livePathRef.current = '';
            setLivePath('');
        }, [commitTrail]);

        const savedPage = useWhiteboardPageCapture(canvasRef);

        const panResponder = useMemo(() => PanResponder.create({
            onStartShouldSetPanResponder: (event) => activeRef.current && canDrawRef.current
                && (!stylusOnlyRef.current || isStylusEvent(event)),
            onMoveShouldSetPanResponder: (event) => activeRef.current && canDrawRef.current
                && (!stylusOnlyRef.current || isStylusEvent(event)),
            onStartShouldSetPanResponderCapture: (event) => activeRef.current && canDrawRef.current
                && (!stylusOnlyRef.current || isStylusEvent(event)),
            onMoveShouldSetPanResponderCapture: (event) => activeRef.current && canDrawRef.current
                && (!stylusOnlyRef.current || isStylusEvent(event)),
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: (event) => {
                const point = { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY };
                pointsRef.current = [point];
                livePathRef.current = `M${point.x.toFixed(1)},${point.y.toFixed(1)}`;
                setLivePath(livePathRef.current);
            },
            onPanResponderMove: (event) => {
                if (pointsRef.current.length >= MAX_POINTS_PER_STROKE) return;
                const point = { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY };
                const last = pointsRef.current.at(-1);
                if (last) {
                    const dx = point.x - last.x;
                    const dy = point.y - last.y;
                    if (dx * dx + dy * dy < MIN_POINT_DISTANCE_SQUARED) return;
                }
                pointsRef.current.push(point);
                livePathRef.current += ` L${point.x.toFixed(1)},${point.y.toFixed(1)}`;
                setLivePath(livePathRef.current);
            },
            onPanResponderRelease: () => finishGesture(true),
            onPanResponderTerminate: () => finishGesture(false),
        }), [finishGesture]);

        const reset = useCallback(() => {
            dispatch({ type: 'reset' });
            pointsRef.current = [];
            livePathRef.current = '';
            setLivePath('');
        }, []);

        const undo = useCallback(() => dispatch({ type: 'undo' }), []);
        const redo = useCallback(() => dispatch({ type: 'redo' }), []);

        const requestClear = useCallback(() => {
            if (boardRef.current.strokes.length === 0) return;
            confirm(
                l('Yazı tahtası temizlensin mi?', 'Clear the whiteboard?'),
                l('Çizim kaldırılacak. İstersen işlemi geri alabilirsin.', 'The drawing will be removed. You can still undo it.'),
                () => dispatch({ type: 'commit', strokes: [] }),
                { destructive: true, confirmLabel: l('Temizle', 'Clear') },
            );
        }, [l]);

        const save = useCallback(async () => {
            const strokes = boardRef.current.strokes;
            if (strokes.length === 0) {
                alert(l('Kaydedilecek bir şey yok', 'Nothing to save'), l('Önce yazı tahtasına bir şeyler çiz.', 'Draw something on the whiteboard first.'));
                return;
            }
            if (saving) return;
            setSaving(true);
            try {
                const fileName = whiteboardImageFileName(new Date());
                const saveSize = whiteboardSaveSize(size);
                let handOff: WhiteboardHandOff;
                if (Platform.OS === 'web') {
                    const bytes = await rasterizeStrokesToPng(strokes, saveSize);
                    handOff = await shareOrDownloadFileWeb(fileName, bytes, WHITEBOARD_IMAGE_MIME_TYPE);
                } else if (await Sharing.isAvailableAsync()) {
                    handOff = await shareWhiteboardImage(await savedPage.capture(strokes, saveSize), fileName);
                } else {
                    handOff = 'unavailable';
                }
                const notice = whiteboardSaveNotice(handOff, fileName, l);
                if (notice) alert(notice.title, notice.message);
            } catch (error) {
                console.warn('[Whiteboard] save failed:', error);
                alert(t('common.error'), l('Yazı tahtası kaydedilemedi.', 'Could not save the whiteboard.'));
            } finally {
                setSaving(false);
            }
        }, [saving, size, savedPage.capture, l, t]);

        const cycleStrokeWidth = useCallback(() => {
            setStrokeWidth((current) => {
                const currentIndex = STROKE_WIDTHS.indexOf(current);
                return STROKE_WIDTHS[(currentIndex + 1) % STROKE_WIDTHS.length];
            });
        }, []);

        const getSnapshot = useCallback((): WhiteboardCardSnapshot => {
            return {
                strokes: [...boardRef.current.strokes],
                past: [...boardRef.current.past],
                future: [...boardRef.current.future],
                ...(inkWidthRef.current > 0 ? { canvasWidth: inkWidthRef.current } : {}),
            };
        }, []);

        const restoreSnapshot = useCallback((snapshot: WhiteboardCardSnapshot) => {
            dispatch({ type: 'restore', snapshot });
            if (inkWidthRef.current > 0) {
                const dx = whiteboardInkShift(snapshot.canvasWidth, inkWidthRef.current);
                if (dx !== 0) dispatch({ type: 'shift', dx });
            } else {
                // Restored before the first layout, which then moves the ink into place.
                inkWidthRef.current = snapshot.canvasWidth ?? 0;
            }
            pointsRef.current = [];
            livePathRef.current = '';
            setLivePath('');
        }, []);

        useImperativeHandle(ref, () => ({
            clear: reset,
            requestClear,
            undo,
            redo,
            save,
            hasContent: () => boardRef.current.strokes.length > 0,
            getSnapshot,
            restoreSnapshot,
        }), [reset, requestClear, undo, redo, save, getSnapshot, restoreSnapshot]);

        const contextValue = useMemo<WhiteboardContextValue>(() => ({
            board,
            livePath,
            tool,
            setTool,
            color,
            pickColor,
            strokeWidth,
            cycleStrokeWidth,
            paletteOpen,
            setPaletteOpen,
            saving,
            active,
            canDraw,
            size,
            setSize,
            canvasRef,
            panResponder,
            undo,
            redo,
            requestClear,
            reset,
            save,
            onDone,
            onToolbarHeightChange,
        }), [
            board,
            livePath,
            tool,
            color,
            pickColor,
            strokeWidth,
            cycleStrokeWidth,
            paletteOpen,
            saving,
            active,
            canDraw,
            size,
            panResponder,
            undo,
            redo,
            requestClear,
            reset,
            save,
            onDone,
            onToolbarHeightChange,
        ]);

        return (
            <WhiteboardContext.Provider value={contextValue}>
                {children}
                {savedPage.element}
            </WhiteboardContext.Provider>
        );
    },
);

export function WhiteboardCanvas({ style }: WhiteboardCanvasProps) {
    const {
        board,
        livePath,
        tool,
        color,
        strokeWidth,
        size,
        setSize,
        canvasRef,
        panResponder,
        active,
        canDraw,
    } = useWhiteboard();

    // The eraser's trail is ink on the card, like the strokes it rubs out, so it keeps its own grey.
    const liveColor = tool === 'eraser' ? 'rgba(110,125,118,0.38)' : color;
    const liveWidth = tool === 'eraser' ? Math.max(28, strokeWidth * 7) : strokeWidth;

    return (
        <View
            ref={canvasRef}
            collapsable={false}
            style={[style, { pointerEvents: active && canDraw ? 'auto' : 'none' }]}
            onLayout={(event) => setSize({
                width: event.nativeEvent.layout.width,
                height: event.nativeEvent.layout.height,
            })}
            {...panResponder.panHandlers}
        >
            <Svg width={size.width || '100%'} height={size.height || '100%'} style={StyleSheet.absoluteFill}>
                {renderStrokePaths(board.strokes)}
                {livePath !== '' && (
                    <Path
                        d={livePath}
                        stroke={liveColor}
                        strokeWidth={liveWidth}
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray={tool === 'eraser' ? '4 5' : undefined}
                    />
                )}
            </Svg>
        </View>
    );
}

export function WhiteboardToolbar({ toolbarTopOffset = 0, style }: WhiteboardToolbarProps) {
    const {
        board,
        tool,
        setTool,
        color,
        pickColor,
        strokeWidth,
        cycleStrokeWidth,
        paletteOpen,
        setPaletteOpen,
        saving,
        active,
        undo,
        redo,
        requestClear,
        onDone,
        onToolbarHeightChange,
    } = useWhiteboard();
    const { l } = useI18n();
    const colors = useThemeColors();
    const styles = useMemo(() => createStyles(colors), [colors]);

    if (!active) return null;

    const undoable = board.past.length > 0;
    const redoable = board.future.length > 0;
    const clearable = board.strokes.length > 0;

    return (
        <View style={[styles.toolbar, { top: toolbarTopOffset + Spacing.sm }, style]}>
            <View
                style={styles.toolbarPanel}
                onLayout={(event) => onToolbarHeightChange?.(event.nativeEvent.layout.height)}
            >
                <View style={styles.toolbarRow}>
                    <ToolButton
                        style={styles.tool}
                        selected={tool === 'pen'}
                        onPress={() => { setTool('pen'); setPaletteOpen(false); }}
                        accessibilityLabel={l('Kalem', 'Pen')}
                    >
                        <PenGlyph color={tool === 'pen' ? colors.accent : colors.textPrimary} size={22} />
                    </ToolButton>
                    <ToolButton
                        style={styles.tool}
                        selected={tool === 'eraser'}
                        onPress={() => { setTool('eraser'); setPaletteOpen(false); }}
                        accessibilityLabel={l('Silgi', 'Eraser')}
                    >
                        <EraserGlyph color={tool === 'eraser' ? colors.accent : colors.textPrimary} size={22} />
                    </ToolButton>

                    <ToolButton
                        style={styles.tool}
                        expanded={paletteOpen}
                        onPress={() => { setTool('pen'); setPaletteOpen((open) => !open); }}
                        accessibilityLabel={l('Renk paleti', 'Color palette')}
                    >
                        <View style={[styles.currentColor, { backgroundColor: color }]} />
                    </ToolButton>
                    <ToolButton
                        style={styles.tool}
                        onPress={cycleStrokeWidth}
                        accessibilityLabel={l('Çizgi kalınlığını değiştir', 'Change stroke width')}
                        accessibilityHint={l('İnce, orta ve kalın arasında geçiş yapar', 'Cycles through thin, medium, and thick')}
                    >
                        <View style={[styles.widthPreview, {
                            height: strokeWidth,
                            backgroundColor: tool === 'pen' ? color : colors.textSecondary,
                        }]} />
                    </ToolButton>

                    <View style={styles.divider} />
                    <ToolButton style={styles.tool} onPress={undo} disabled={!undoable} accessibilityLabel={l('Geri al', 'Undo')}>
                        <UndoIcon color={colors.textPrimary} size={22} />
                    </ToolButton>
                    <ToolButton style={styles.tool} onPress={redo} disabled={!redoable} accessibilityLabel={l('Yinele', 'Redo')}>
                        <RedoIcon color={colors.textPrimary} size={22} />
                    </ToolButton>
                    <ToolButton
                        style={styles.tool}
                        onPress={requestClear}
                        disabled={!clearable}
                        accessibilityLabel={l('Yazı tahtasını temizle', 'Clear whiteboard')}
                    >
                        <CloseIcon color={colors.danger} size={22} />
                    </ToolButton>
                    <ToolButton style={styles.tool} filled onPress={() => onDone?.()} disabled={saving} accessibilityLabel={l('Çizimi bitir', 'Finish drawing')}>
                        {saving
                            ? <ActivityIndicator size="small" color={colors.onAccent} />
                            : <CheckIcon color={colors.onAccent} size={22} />}
                    </ToolButton>
                </View>

                {paletteOpen && (
                    <View style={styles.palette} accessibilityRole="toolbar">
                        <Text style={styles.paletteLabel}>{l('Renk', 'Color')}</Text>
                        {STROKE_COLORS.map((swatchColor, index) => (
                            <ToolButton
                                key={swatchColor}
                                style={styles.tool}
                                selected={color === swatchColor}
                                onPress={() => { pickColor(swatchColor); setTool('pen'); }}
                                accessibilityLabel={l(`Kalem rengi: ${STROKE_COLOR_NAMES[index][0]}`, `Pen color: ${STROKE_COLOR_NAMES[index][1]}`)}
                            >
                                <View style={[styles.swatch, { backgroundColor: swatchColor }]} />
                            </ToolButton>
                        ))}
                    </View>
                )}
            </View>
        </View>
    );
}

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
        toolbar: {
            position: 'absolute',
            left: Spacing.sm,
            right: Spacing.sm,
            alignItems: 'center',
            zIndex: 100,
            pointerEvents: 'box-none',
        },
        toolbarPanel: {
            maxWidth: '100%',
            borderRadius: Radius.sheet,
            backgroundColor: colors.bgCard,
            borderWidth: 1,
            borderColor: colors.border,
            padding: Spacing.s6,
            ...Shadow.floating,
        },
        toolbarRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
        // Eight 44-point tools fill a phone's width: on a narrow one they give way evenly.
        tool: { flexShrink: 1 },
        currentColor: {
            width: 20,
            height: 20,
            borderRadius: Radius.pill,
            borderWidth: 2,
            borderColor: colors.bgCard,
            ...Shadow.card,
        },
        widthPreview: { width: 21, minHeight: 2.5, maxHeight: 9, borderRadius: Radius.pill },
        divider: { width: 1, height: 26, backgroundColor: colors.border, marginHorizontal: 1 },
        palette: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: Spacing.s6,
            marginTop: Spacing.s6,
            borderTopWidth: 1,
            borderTopColor: colors.borderLight,
        },
        paletteLabel: { color: colors.textMuted, fontSize: FontSize.xs, fontWeight: '600', marginHorizontal: 3 },
        swatch: { width: 22, height: 22, borderRadius: Radius.pill },
    });
}
