import {
    deriveAccentTokens,
    ensureContrast,
    hexToHsl,
    hslToHex,
    mixHex,
    normalizeHex,
    withAlpha,
} from './themeColorMath';

/**
 * Theme personalization catalog and runtime palette resolver.
 *
 * Supports five theme styles — all adapted for both Light and Dark modes:
 * 1. `default`  — TusAnkiM's stock teal & neutral light / true-black night palette.
 * 2. `palette`  — 24 curated multi-color palettes sourced from Color Hunt and iconic community themes.
 * 3. `solid`    — 12 single-color monochromatic themes.
 * 4. `custom`   — Any user-chosen single color or 2-color gradient from the 2D gradient + side hue picker.
 * 5. `animated` — 10 animated ambient themes with distinct motion motifs and Reduce Motion support.
 */

export type ThemeStyleKind = 'default' | 'palette' | 'solid' | 'custom' | 'animated';

export type PaletteCategory = 'all' | 'color-hunt' | 'dark' | 'pastel-nature' | 'community';
export type PaletteCategoryTag = Exclude<PaletteCategory, 'all'>;

export interface ThemePersonalization {
    kind: ThemeStyleKind;
    paletteId?: string;
    solidId?: string;
    customHex?: string;
    customSecondaryHex?: string;
    animatedId?: string;
}

export const DEFAULT_CUSTOM_HEX = '#00ADB5';

export const DEFAULT_THEME_PERSONALIZATION: ThemePersonalization = {
    kind: 'default',
};

export interface ThemeToneRecipe {
    /** Primary interactive accent seed. */
    accent: string;
    /** Atmospheric tint mixed gently into page/input/border surfaces. */
    surfaceTint: string;
    /** Optional secondary highlight tint used in borders/cards/accents. */
    secondaryTint?: string;
    /** How strongly surfaces adopt the palette tint (0 = neutral, 1 = strong). */
    surfaceStrength?: number;
    /** Explicit deep dark base for rich dark-mode themes (mixed gently over true dark). */
    darkBase?: string;
}

export interface CuratedPalette {
    id: string;
    nameTr: string;
    nameEn: string;
    source: string;
    categories: readonly PaletteCategoryTag[];
    /** Authentic 4-color swatch strip displayed in the picker (Color Hunt order). */
    swatches: readonly [string, string, string, string];
    light: ThemeToneRecipe;
    dark: ThemeToneRecipe;
}

export interface SolidThemePreset {
    id: string;
    nameTr: string;
    nameEn: string;
    hex: string;
}

export type AnimatedThemeEffect =
    | 'aurora'
    | 'ocean'
    | 'sunset'
    | 'starlight'
    | 'sakura'
    | 'forest'
    | 'ember'
    | 'nebula'
    | 'prism'
    | 'snowfall';

export interface AnimatedThemePreset {
    id: string;
    effect: AnimatedThemeEffect;
    nameTr: string;
    nameEn: string;
    subtitleTr: string;
    subtitleEn: string;
    swatches: readonly [string, string, string, string];
    light: ThemeToneRecipe;
    dark: ThemeToneRecipe;
    /** Ambient motion layer colors for Light and Dark modes (3 harmonized tones). */
    motionLight: readonly [string, string, string];
    motionDark: readonly [string, string, string];
}

/**
 * 24 popular palettes curated from Color Hunt's all-time most-liked collections and beloved
 * community color systems (Nord, Catppuccin, Rosé Pine, Dracula, Tokyo Night, Gruvbox, Solarized).
 */
export const CURATED_PALETTES: readonly CuratedPalette[] = [
    {
        id: 'ch-cyber-teal',
        nameTr: 'Siber Turkuaz',
        nameEn: 'Cyber Teal',
        source: 'Color Hunt',
        categories: ['color-hunt', 'dark'],
        swatches: ['#222831', '#393E46', '#00ADB5', '#EEEEEE'],
        light: { accent: '#00959C', surfaceTint: '#393E46', secondaryTint: '#00ADB5', surfaceStrength: 0.48 },
        dark: { accent: '#00ADB5', surfaceTint: '#393E46', secondaryTint: '#00ADB5', darkBase: '#181D24', surfaceStrength: 0.72 },
    },
    {
        id: 'ch-nordic-navy',
        nameTr: 'Kuzey Laciverti',
        nameEn: 'Nordic Navy',
        source: 'Color Hunt',
        categories: ['color-hunt', 'dark'],
        swatches: ['#F9F7F7', '#DBE2EF', '#3F72AF', '#112D4E'],
        light: { accent: '#3F72AF', surfaceTint: '#DBE2EF', secondaryTint: '#112D4E', surfaceStrength: 0.78 },
        dark: { accent: '#5D93D1', surfaceTint: '#3F72AF', secondaryTint: '#DBE2EF', darkBase: '#0E1928', surfaceStrength: 0.76 },
    },
    {
        id: 'ch-vibrant-pop',
        nameTr: 'Canlı Klasik',
        nameEn: 'Vibrant Pop',
        source: 'Color Hunt',
        categories: ['color-hunt'],
        swatches: ['#4D96FF', '#6BCB77', '#FFD93D', '#FF6B6B'],
        light: { accent: '#3678E5', surfaceTint: '#4D96FF', secondaryTint: '#6BCB77', surfaceStrength: 0.42 },
        dark: { accent: '#5DA2FF', surfaceTint: '#4D96FF', secondaryTint: '#6BCB77', darkBase: '#101824', surfaceStrength: 0.72 },
    },
    {
        id: 'ch-deep-emerald',
        nameTr: 'Derin Zümrüt',
        nameEn: 'Ocean & Emerald',
        source: 'Color Hunt',
        categories: ['color-hunt', 'dark'],
        swatches: ['#187498', '#36AE7C', '#F9D923', '#EB5353'],
        light: { accent: '#187498', surfaceTint: '#36AE7C', secondaryTint: '#187498', surfaceStrength: 0.44 },
        dark: { accent: '#36AE7C', surfaceTint: '#187498', secondaryTint: '#36AE7C', darkBase: '#0E1C22', surfaceStrength: 0.76 },
    },
    {
        id: 'ch-soft-sage',
        nameTr: 'Yumuşak Adaçayı',
        nameEn: 'Soft Sage',
        source: 'Color Hunt',
        categories: ['color-hunt', 'pastel-nature'],
        swatches: ['#73A9AD', '#90C8AC', '#C4DFAA', '#F5F0BB'],
        light: { accent: '#4B8286', surfaceTint: '#C4DFAA', secondaryTint: '#90C8AC', surfaceStrength: 0.68 },
        dark: { accent: '#8CC4C8', surfaceTint: '#73A9AD', secondaryTint: '#90C8AC', darkBase: '#131E1E', surfaceStrength: 0.74 },
    },
    {
        id: 'ch-mint-coral',
        nameTr: 'Nane & Mercan',
        nameEn: 'Mint & Coral',
        source: 'Color Hunt',
        categories: ['color-hunt', 'pastel-nature'],
        swatches: ['#95E1D3', '#D6F7AD', '#FCE38A', '#F38181'],
        light: { accent: '#C95454', surfaceTint: '#95E1D3', secondaryTint: '#F38181', surfaceStrength: 0.56 },
        dark: { accent: '#F38181', surfaceTint: '#95E1D3', secondaryTint: '#FCE38A', darkBase: '#1A161A', surfaceStrength: 0.72 },
    },
    {
        id: 'ch-retro-spring',
        nameTr: 'Retro Bahar',
        nameEn: 'Retro Spring',
        source: 'Color Hunt',
        categories: ['color-hunt', 'pastel-nature'],
        swatches: ['#70A1D7', '#A1DE93', '#F7F48B', '#F47C7C'],
        light: { accent: '#487CB6', surfaceTint: '#70A1D7', secondaryTint: '#A1DE93', surfaceStrength: 0.48 },
        dark: { accent: '#79ACE4', surfaceTint: '#70A1D7', secondaryTint: '#A1DE93', darkBase: '#121924', surfaceStrength: 0.74 },
    },
    {
        id: 'ch-sage-forest',
        nameTr: 'Orman & Sedir',
        nameEn: 'Sage & Cedar',
        source: 'Color Hunt',
        categories: ['color-hunt', 'pastel-nature'],
        swatches: ['#DCD7C9', '#A27B5C', '#3F4F44', '#2C3930'],
        light: { accent: '#3F4F44', surfaceTint: '#DCD7C9', secondaryTint: '#A27B5C', surfaceStrength: 0.72 },
        dark: { accent: '#C69D7B', surfaceTint: '#3F4F44', secondaryTint: '#DCD7C9', darkBase: '#151D18', surfaceStrength: 0.76 },
    },
    {
        id: 'ch-velvet-rose',
        nameTr: 'Kadife Gül',
        nameEn: 'Velvet Rose',
        source: 'Color Hunt',
        categories: ['color-hunt', 'pastel-nature'],
        swatches: ['#8E7AB5', '#B784B7', '#E493B3', '#EEA5A6'],
        light: { accent: '#8E7AB5', surfaceTint: '#E493B3', secondaryTint: '#B784B7', surfaceStrength: 0.52 },
        dark: { accent: '#D09CE2', surfaceTint: '#8E7AB5', secondaryTint: '#E493B3', darkBase: '#1A1424', surfaceStrength: 0.74 },
    },
    {
        id: 'ch-terracotta',
        nameTr: 'Toprak & Kehribar',
        nameEn: 'Warm Terracotta',
        source: 'Color Hunt',
        categories: ['color-hunt', 'pastel-nature'],
        swatches: ['#6B3E26', '#B5552B', '#E2725B', '#E9C46A'],
        light: { accent: '#B5552B', surfaceTint: '#E9C46A', secondaryTint: '#E2725B', surfaceStrength: 0.56 },
        dark: { accent: '#E8836B', surfaceTint: '#6B3E26', secondaryTint: '#E9C46A', darkBase: '#1C130E', surfaceStrength: 0.72 },
    },
    {
        id: 'ch-ocean-breeze',
        nameTr: 'Okyanus Esintisi',
        nameEn: 'Ocean Breeze',
        source: 'Color Hunt',
        categories: ['color-hunt', 'pastel-nature'],
        swatches: ['#1B365D', '#005A9C', '#60C1E5', '#A0E0EF'],
        light: { accent: '#005A9C', surfaceTint: '#A0E0EF', secondaryTint: '#60C1E5', surfaceStrength: 0.62 },
        dark: { accent: '#60C1E5', surfaceTint: '#1B365D', secondaryTint: '#A0E0EF', darkBase: '#0C1726', surfaceStrength: 0.78 },
    },
    {
        id: 'ch-matcha-linen',
        nameTr: 'Matcha & Keten',
        nameEn: 'Matcha Linen',
        source: 'Color Hunt',
        categories: ['color-hunt', 'pastel-nature'],
        swatches: ['#F5F0E6', '#C8B48A', '#7F8C6A', '#1E3B2F'],
        light: { accent: '#4C6B4B', surfaceTint: '#E5DCC5', secondaryTint: '#7F8C6A', surfaceStrength: 0.74 },
        dark: { accent: '#9AB88C', surfaceTint: '#1E3B2F', secondaryTint: '#C8B48A', darkBase: '#121C16', surfaceStrength: 0.74 },
    },
    {
        id: 'ch-sunset-coral',
        nameTr: 'Mercan Günbatımı',
        nameEn: 'Sunset Coral',
        source: 'Color Hunt',
        categories: ['color-hunt', 'dark'],
        swatches: ['#355070', '#6C5B7B', '#C06C84', '#F67280'],
        light: { accent: '#C05470', surfaceTint: '#F67280', secondaryTint: '#6C5B7B', surfaceStrength: 0.42 },
        dark: { accent: '#F67280', surfaceTint: '#6C5B7B', secondaryTint: '#C06C84', darkBase: '#191422', surfaceStrength: 0.75 },
    },
    {
        id: 'ch-retro-plum',
        nameTr: 'Retro Mürdüm',
        nameEn: 'Retro Plum',
        source: 'Color Hunt',
        categories: ['color-hunt', 'dark'],
        swatches: ['#430A5D', '#5F374B', '#8C6A5D', '#EEE4B1'],
        light: { accent: '#5F374B', surfaceTint: '#EEE4B1', secondaryTint: '#8C6A5D', surfaceStrength: 0.64 },
        dark: { accent: '#D896B5', surfaceTint: '#5F374B', secondaryTint: '#EEE4B1', darkBase: '#19101C', surfaceStrength: 0.74 },
    },
    {
        id: 'ch-pastel-peach',
        nameTr: 'Pastel Şeftali',
        nameEn: 'Pastel Peach',
        source: 'Color Hunt',
        categories: ['color-hunt', 'pastel-nature'],
        swatches: ['#194350', '#9DBEB8', '#FFC2B4', '#FF8882'],
        light: { accent: '#194350', surfaceTint: '#FFC2B4', secondaryTint: '#9DBEB8', surfaceStrength: 0.56 },
        dark: { accent: '#FF9A94', surfaceTint: '#194350', secondaryTint: '#9DBEB8', darkBase: '#111D22', surfaceStrength: 0.74 },
    },
    {
        id: 'ch-midnight-slate',
        nameTr: 'Gece Kayrak',
        nameEn: 'Midnight Slate',
        source: 'Color Hunt',
        categories: ['color-hunt', 'dark'],
        swatches: ['#222831', '#31363F', '#76ABAE', '#EEEEEE'],
        light: { accent: '#487D80', surfaceTint: '#76ABAE', secondaryTint: '#31363F', surfaceStrength: 0.52 },
        dark: { accent: '#76ABAE', surfaceTint: '#31363F', secondaryTint: '#76ABAE', darkBase: '#161A20', surfaceStrength: 0.76 },
    },
    {
        id: 'ch-electric-violet',
        nameTr: 'Elektrik Mor',
        nameEn: 'Electric Violet',
        source: 'Color Hunt',
        categories: ['color-hunt', 'dark'],
        swatches: ['#2B244D', '#705EFF', '#B26CFF', '#FF6082'],
        light: { accent: '#5B46F0', surfaceTint: '#B26CFF', secondaryTint: '#705EFF', surfaceStrength: 0.45 },
        dark: { accent: '#9B8CFF', surfaceTint: '#705EFF', secondaryTint: '#FF6082', darkBase: '#141126', surfaceStrength: 0.78 },
    },
    {
        id: 'nord-arctic',
        nameTr: 'Nord Arktik',
        nameEn: 'Nord Arctic',
        source: 'Nord',
        categories: ['community', 'dark'],
        swatches: ['#2E3440', '#4C566A', '#5E81AC', '#88C0D0'],
        light: { accent: '#4C719C', surfaceTint: '#D8DEE9', secondaryTint: '#88C0D0', surfaceStrength: 0.76 },
        dark: { accent: '#88C0D0', surfaceTint: '#434C5E', secondaryTint: '#5E81AC', darkBase: '#1C2029', surfaceStrength: 0.8 },
    },
    {
        id: 'catppuccin-mocha',
        nameTr: 'Catppuccin Mocha',
        nameEn: 'Catppuccin Mocha',
        source: 'Catppuccin',
        categories: ['community', 'dark'],
        swatches: ['#1E1E2E', '#313244', '#89B4FA', '#CBA6F7'],
        light: { accent: '#6C5CE7', surfaceTint: '#DCE0F5', secondaryTint: '#89B4FA', surfaceStrength: 0.68 },
        dark: { accent: '#B49BF8', surfaceTint: '#313244', secondaryTint: '#89B4FA', darkBase: '#161622', surfaceStrength: 0.8 },
    },
    {
        id: 'rose-pine',
        nameTr: 'Rosé Pine',
        nameEn: 'Rosé Pine',
        source: 'Rosé Pine',
        categories: ['community', 'dark'],
        swatches: ['#191724', '#26233A', '#EB6F92', '#9CCFD8'],
        light: { accent: '#B44B6E', surfaceTint: '#F2E9E1', secondaryTint: '#EB6F92', surfaceStrength: 0.72 },
        dark: { accent: '#EB6F92', surfaceTint: '#26233A', secondaryTint: '#9CCFD8', darkBase: '#151320', surfaceStrength: 0.8 },
    },
    {
        id: 'dracula-classic',
        nameTr: 'Dracula',
        nameEn: 'Dracula',
        source: 'Dracula',
        categories: ['community', 'dark'],
        swatches: ['#282A36', '#44475A', '#BD93F9', '#FF79C6'],
        light: { accent: '#7B52C7', surfaceTint: '#E4DDF7', secondaryTint: '#FF79C6', surfaceStrength: 0.62 },
        dark: { accent: '#BD93F9', surfaceTint: '#44475A', secondaryTint: '#FF79C6', darkBase: '#1B1C26', surfaceStrength: 0.8 },
    },
    {
        id: 'tokyo-night',
        nameTr: 'Tokyo Night',
        nameEn: 'Tokyo Night',
        source: 'Tokyo Night',
        categories: ['community', 'dark'],
        swatches: ['#1A1B26', '#24283B', '#7AA2F7', '#BB9AF7'],
        light: { accent: '#3D59A1', surfaceTint: '#D5D6DB', secondaryTint: '#7AA2F7', surfaceStrength: 0.7 },
        dark: { accent: '#7AA2F7', surfaceTint: '#24283B', secondaryTint: '#BB9AF7', darkBase: '#151620', surfaceStrength: 0.82 },
    },
    {
        id: 'gruvbox-warm',
        nameTr: 'Gruvbox Sıcak',
        nameEn: 'Gruvbox Warm',
        source: 'Gruvbox',
        categories: ['community', 'dark'],
        swatches: ['#282828', '#3C3836', '#D79921', '#FE8019'],
        light: { accent: '#B57614', surfaceTint: '#F2E5BC', secondaryTint: '#D79921', surfaceStrength: 0.76 },
        dark: { accent: '#FABD2F', surfaceTint: '#3C3836', secondaryTint: '#FE8019', darkBase: '#1D1B1A', surfaceStrength: 0.8 },
    },
    {
        id: 'solarized-teal',
        nameTr: 'Solarized',
        nameEn: 'Solarized',
        source: 'Solarized',
        categories: ['community', 'dark'],
        swatches: ['#002B36', '#073642', '#2AA198', '#B58900'],
        light: { accent: '#2AA198', surfaceTint: '#EEE8D5', secondaryTint: '#93A1A1', surfaceStrength: 0.82 },
        dark: { accent: '#2AA198', surfaceTint: '#073642', secondaryTint: '#B58900', darkBase: '#00222B', surfaceStrength: 0.84 },
    },
];

/** 12 clean single-color ("Tek Renk") themes that adapt smoothly across Light and Dark modes. */
export const SOLID_THEMES: readonly SolidThemePreset[] = [
    { id: 'solid-emerald', nameTr: 'Zümrüt', nameEn: 'Emerald', hex: '#0F9D76' },
    { id: 'solid-sapphire', nameTr: 'Safir', nameEn: 'Sapphire', hex: '#2563EB' },
    { id: 'solid-indigo', nameTr: 'İndigo', nameEn: 'Indigo', hex: '#4F46E5' },
    { id: 'solid-violet', nameTr: 'Menekşe', nameEn: 'Violet', hex: '#7C3AED' },
    { id: 'solid-rose', nameTr: 'Gül', nameEn: 'Rose', hex: '#E11D48' },
    { id: 'solid-coral', nameTr: 'Mercan', nameEn: 'Coral', hex: '#EA580C' },
    { id: 'solid-amber', nameTr: 'Kehribar', nameEn: 'Amber', hex: '#D97706' },
    { id: 'solid-sage', nameTr: 'Adaçayı', nameEn: 'Sage', hex: '#4D7C5D' },
    { id: 'solid-cyan', nameTr: 'Turkuaz', nameEn: 'Cyan', hex: '#0891B2' },
    { id: 'solid-crimson', nameTr: 'Bordo', nameEn: 'Crimson', hex: '#9F1239' },
    { id: 'solid-orchid', nameTr: 'Orkide', nameEn: 'Orchid', hex: '#9333EA' },
    { id: 'solid-graphite', nameTr: 'Grafit', nameEn: 'Graphite', hex: '#475569' },
];

/** 10 bespoke animated ambient themes — each with its own motion motif, Light & Dark palettes. */
export const ANIMATED_THEMES: readonly AnimatedThemePreset[] = [
    {
        id: 'anim-aurora',
        effect: 'aurora',
        nameTr: 'Kuzey Işıkları',
        nameEn: 'Aurora Borealis',
        subtitleTr: 'Akan ışık perdeleri',
        subtitleEn: 'Flowing northern light ribbons',
        swatches: ['#0D1B2A', '#14B8A6', '#38BDF8', '#A855F7'],
        light: { accent: '#0F8E82', surfaceTint: '#CCFBF1', secondaryTint: '#38BDF8', surfaceStrength: 0.6 },
        dark: { accent: '#2DD4BF', surfaceTint: '#14B8A6', secondaryTint: '#A855F7', darkBase: '#09151E', surfaceStrength: 0.8 },
        motionLight: ['#14B8A6', '#38BDF8', '#A855F7'],
        motionDark: ['#2DD4BF', '#38BDF8', '#C084FC'],
    },
    {
        id: 'anim-ocean',
        effect: 'ocean',
        nameTr: 'Okyanus Dalgaları',
        nameEn: 'Ocean Tide',
        subtitleTr: 'Sakin kıyı dalgaları',
        subtitleEn: 'Gentle coastal waves',
        swatches: ['#0A2540', '#0284C7', '#38BDF8', '#99F6E4'],
        light: { accent: '#0273AD', surfaceTint: '#DDF3FC', secondaryTint: '#0284C7', surfaceStrength: 0.65 },
        dark: { accent: '#38BDF8', surfaceTint: '#0284C7', secondaryTint: '#5EEAD4', darkBase: '#081829', surfaceStrength: 0.8 },
        motionLight: ['#0284C7', '#38BDF8', '#2DD4BF'],
        motionDark: ['#0EA5E9', '#38BDF8', '#5EEAD4'],
    },
    {
        id: 'anim-sunset',
        effect: 'sunset',
        nameTr: 'Altın Gün Batımı',
        nameEn: 'Golden Sunset',
        subtitleTr: 'Sıcak ufuk parıltısı',
        subtitleEn: 'Warm horizon glow',
        swatches: ['#4A1942', '#D946EF', '#F97316', '#FCD34D'],
        light: { accent: '#D4551A', surfaceTint: '#FFEBD6', secondaryTint: '#F97316', surfaceStrength: 0.62 },
        dark: { accent: '#FB923C', surfaceTint: '#C2410C', secondaryTint: '#F472B6', darkBase: '#1C1018', surfaceStrength: 0.78 },
        motionLight: ['#F97316', '#EC4899', '#F59E0B'],
        motionDark: ['#FB923C', '#E879F9', '#FBBF24'],
    },
    {
        id: 'anim-starlight',
        effect: 'starlight',
        nameTr: 'Yıldız Gecesi',
        nameEn: 'Starlight Night',
        subtitleTr: 'Parıldayan takımyıldızlar',
        subtitleEn: 'Twinkling night constellations',
        swatches: ['#0B1026', '#312E81', '#6366F1', '#E0E7FF'],
        light: { accent: '#4F46E5', surfaceTint: '#E0E7FF', secondaryTint: '#6366F1', surfaceStrength: 0.64 },
        dark: { accent: '#818CF8', surfaceTint: '#312E81', secondaryTint: '#C7D2FE', darkBase: '#0B0E20', surfaceStrength: 0.82 },
        motionLight: ['#4338CA', '#4F46E5', '#2563EB'],
        motionDark: ['#818CF8', '#E0E7FF', '#60A5FA'],
    },
    {
        id: 'anim-sakura',
        effect: 'sakura',
        nameTr: 'Kiraz Çiçeği',
        nameEn: 'Sakura Breeze',
        subtitleTr: 'Süzülen bahar yaprakları',
        subtitleEn: 'Drifting spring petals',
        swatches: ['#4A1D35', '#EC4899', '#F9A8D4', '#FFF1F2'],
        light: { accent: '#C8377B', surfaceTint: '#FCE4EE', secondaryTint: '#F472B6', surfaceStrength: 0.66 },
        dark: { accent: '#F472B6', surfaceTint: '#831843', secondaryTint: '#FBCFE8', darkBase: '#1C1018', surfaceStrength: 0.76 },
        motionLight: ['#EC4899', '#F472B6', '#FDA4AF'],
        motionDark: ['#F472B6', '#F9A8D4', '#FB7185'],
    },
    {
        id: 'anim-forest',
        effect: 'forest',
        nameTr: 'Ateşböcekleri',
        nameEn: 'Forest Fireflies',
        subtitleTr: 'Süzülen orman ışıkları',
        subtitleEn: 'Floating woodland fireflies',
        swatches: ['#132A13', '#2D6A4F', '#74C69D', '#D8F3DC'],
        light: { accent: '#2D6A4F', surfaceTint: '#D8F3DC', secondaryTint: '#52B788', surfaceStrength: 0.65 },
        dark: { accent: '#74C69D', surfaceTint: '#2D6A4F', secondaryTint: '#B7E4C7', darkBase: '#0C1A12', surfaceStrength: 0.78 },
        motionLight: ['#2D6A4F', '#52B788', '#84CC16'],
        motionDark: ['#74C69D', '#A3E635', '#34D399'],
    },
    {
        id: 'anim-ember',
        effect: 'ember',
        nameTr: 'Şömine Kıvılcımı',
        nameEn: 'Warm Ember',
        subtitleTr: 'Yükselen sıcak kıvılcımlar',
        subtitleEn: 'Rising hearth sparks',
        swatches: ['#2B140E', '#C2410C', '#FB923C', '#FDE68A'],
        light: { accent: '#B83D0D', surfaceTint: '#FDE8D4', secondaryTint: '#EA580C', surfaceStrength: 0.62 },
        dark: { accent: '#FB923C', surfaceTint: '#7C2D12', secondaryTint: '#FDE68A', darkBase: '#1B0E0A', surfaceStrength: 0.78 },
        motionLight: ['#EA580C', '#F59E0B', '#DC2626'],
        motionDark: ['#FB923C', '#FBBF24', '#F87171'],
    },
    {
        id: 'anim-nebula',
        effect: 'nebula',
        nameTr: 'Kozmik Bulutsu',
        nameEn: 'Cosmic Nebula',
        subtitleTr: 'Yörüngede dönen uzay bulutları',
        subtitleEn: 'Orbiting cosmic clouds',
        swatches: ['#160F29', '#7C3AED', '#EC4899', '#38BDF8'],
        light: { accent: '#6D28D9', surfaceTint: '#EDE9FE', secondaryTint: '#EC4899', surfaceStrength: 0.62 },
        dark: { accent: '#A78BFA', surfaceTint: '#5B21B6', secondaryTint: '#38BDF8', darkBase: '#110B21', surfaceStrength: 0.82 },
        motionLight: ['#7C3AED', '#EC4899', '#0EA5E9'],
        motionDark: ['#A78BFA', '#F472B6', '#38BDF8'],
    },
    {
        id: 'anim-prism',
        effect: 'prism',
        nameTr: 'Prizma Işığı',
        nameEn: 'Prism Shimmer',
        subtitleTr: 'Süzülen gökkuşağı kırılması',
        subtitleEn: 'Iridescent refracted light',
        swatches: ['#1E293B', '#6366F1', '#14B8A6', '#F472B6'],
        light: { accent: '#4F46E5', surfaceTint: '#E2E8F0', secondaryTint: '#14B8A6', surfaceStrength: 0.56 },
        dark: { accent: '#38BDF8', surfaceTint: '#334155', secondaryTint: '#F472B6', darkBase: '#101724', surfaceStrength: 0.76 },
        motionLight: ['#6366F1', '#14B8A6', '#EC4899'],
        motionDark: ['#818CF8', '#2DD4BF', '#F472B6'],
    },
    {
        id: 'anim-snowfall',
        effect: 'snowfall',
        nameTr: 'Kış Kristali',
        nameEn: 'Arctic Frost',
        subtitleTr: 'Yavaşça yağan kar kristalleri',
        subtitleEn: 'Quiet drifting frost crystals',
        swatches: ['#0F2942', '#0284C7', '#7DD3FC', '#E0F2FE'],
        light: { accent: '#0369A1', surfaceTint: '#E0F2FE', secondaryTint: '#7DD3FC', surfaceStrength: 0.68 },
        dark: { accent: '#7DD3FC', surfaceTint: '#0C4A6E', secondaryTint: '#BAE6FD', darkBase: '#0A1926', surfaceStrength: 0.8 },
        motionLight: ['#0369A1', '#0284C7', '#38BDF8'],
        motionDark: ['#7DD3FC', '#BAE6FD', '#E0F2FE'],
    },
];

const PALETTE_BY_ID = new Map(CURATED_PALETTES.map((p) => [p.id, p]));
const SOLID_BY_ID = new Map(SOLID_THEMES.map((s) => [s.id, s]));
const ANIMATED_BY_ID = new Map(ANIMATED_THEMES.map((a) => [a.id, a]));

export function filterCuratedPalettes(category: PaletteCategory): readonly CuratedPalette[] {
    if (category === 'all') return CURATED_PALETTES;
    return CURATED_PALETTES.filter((palette) => palette.categories.includes(category));
}

export function findCuratedPalette(id?: string): CuratedPalette | undefined {
    return id ? PALETTE_BY_ID.get(id) : undefined;
}

export function findSolidTheme(id?: string): SolidThemePreset | undefined {
    return id ? SOLID_BY_ID.get(id) : undefined;
}

export function findAnimatedTheme(id?: string): AnimatedThemePreset | undefined {
    return id ? ANIMATED_BY_ID.get(id) : undefined;
}

export function getActiveAnimatedTheme(personalization?: ThemePersonalization): AnimatedThemePreset | null {
    if (!personalization || personalization.kind !== 'animated') return null;
    return findAnimatedTheme(personalization.animatedId) ?? null;
}

/** Validates and normalizes persisted or untrusted theme personalization input. */
export function normalizeThemePersonalization(raw: unknown): ThemePersonalization {
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_THEME_PERSONALIZATION };
    const candidate = raw as Partial<ThemePersonalization>;
    switch (candidate.kind) {
        case 'palette': {
            const palette = findCuratedPalette(candidate.paletteId);
            return palette ? { kind: 'palette', paletteId: palette.id } : { ...DEFAULT_THEME_PERSONALIZATION };
        }
        case 'solid': {
            const solid = findSolidTheme(candidate.solidId);
            return solid ? { kind: 'solid', solidId: solid.id } : { ...DEFAULT_THEME_PERSONALIZATION };
        }
        case 'custom': {
            const hex = normalizeHex(candidate.customHex) ?? DEFAULT_CUSTOM_HEX;
            const secondary = normalizeHex(candidate.customSecondaryHex);
            return secondary
                ? { kind: 'custom', customHex: hex, customSecondaryHex: secondary }
                : { kind: 'custom', customHex: hex };
        }
        case 'animated': {
            const animated = findAnimatedTheme(candidate.animatedId);
            return animated ? { kind: 'animated', animatedId: animated.id } : { ...DEFAULT_THEME_PERSONALIZATION };
        }
        default:
            return { ...DEFAULT_THEME_PERSONALIZATION };
    }
}

/** Minimal token surface that `applyThemePersonalization` adapts on top of LightColors / DarkColors. */
export interface ThemeTokenSurface {
    bgPrimary: string;
    bgSecondary: string;
    bgCard: string;
    bgSidebar: string;
    bgInput: string;
    border: string;
    borderLight: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    textFaint: string;
    accent: string;
    accentLight: string;
    accentHover: string;
    onAccent: string;
    reviewerCard: string;
    reviewerCardBorder: string;
    clozeText: string;
    clozeTint: string;
    segmentSelected: string;
    rowPressed: string;
}

function recipeFor(personalization: ThemePersonalization, isDark: boolean): ThemeToneRecipe | null {
    switch (personalization.kind) {
        case 'palette': {
            const palette = findCuratedPalette(personalization.paletteId);
            if (!palette) return null;
            return isDark ? palette.dark : palette.light;
        }
        case 'solid': {
            const solid = findSolidTheme(personalization.solidId);
            if (!solid) return null;
            const hsl = hexToHsl(solid.hex);
            return isDark
                ? {
                    accent: solid.hex,
                    surfaceTint: solid.hex,
                    darkBase: hslToHex(hsl.h, Math.min(hsl.s, 0.45), 0.08),
                    surfaceStrength: 0.65,
                }
                : {
                    accent: solid.hex,
                    surfaceTint: solid.hex,
                    surfaceStrength: 0.42,
                };
        }
        case 'custom': {
            const hex = normalizeHex(personalization.customHex) ?? DEFAULT_CUSTOM_HEX;
            const secondary = normalizeHex(personalization.customSecondaryHex);
            const surfaceSeed = secondary ? mixHex(hex, secondary, 0.5) : hex;
            const hsl = hexToHsl(surfaceSeed);
            return isDark
                ? {
                    accent: hex,
                    surfaceTint: surfaceSeed,
                    secondaryTint: secondary ?? hex,
                    darkBase: hslToHex(hsl.h, Math.min(hsl.s, 0.48), 0.085),
                    surfaceStrength: secondary ? 0.72 : 0.68,
                }
                : {
                    accent: hex,
                    surfaceTint: surfaceSeed,
                    secondaryTint: secondary ?? hex,
                    surfaceStrength: secondary ? 0.5 : 0.45,
                };
        }
        case 'animated': {
            const anim = findAnimatedTheme(personalization.animatedId);
            if (!anim) return null;
            return isDark ? anim.dark : anim.light;
        }
        default:
            return null;
    }
}

/**
 * Applies a theme personalization to base LightColors or DarkColors.
 *
 * Guarantees:
 * - Default theme returns `baseColors` unchanged (preserving exact stock & true-black tokens).
 * - Every derived theme meets WCAG AA/AAA text contrast and accessible button/accent contrast
 *   in BOTH Light and Dark modes, even for extreme custom user picks (`#000000`, `#FFFFFF`, `#FFFF00`).
 */
export function applyThemePersonalization<T extends ThemeTokenSurface>(
    baseColors: T,
    isDark: boolean,
    personalization?: ThemePersonalization,
): T {
    const normalized = normalizeThemePersonalization(personalization);
    if (normalized.kind === 'default') return baseColors;

    const recipe = recipeFor(normalized, isDark);
    if (!recipe) return baseColors;

    const strength = recipe.surfaceStrength ?? 0.55;
    const tint = normalizeHex(recipe.surfaceTint) ?? recipe.accent;
    const secondary = normalizeHex(recipe.secondaryTint ?? tint) ?? tint;

    if (isDark) {
        const deepBase = normalizeHex(recipe.darkBase) ?? mixHex('#080A0C', tint, 0.14 * strength);
        const bgPrimary = mixHex('#050608', deepBase, 0.72);
        const bgSecondary = mixHex(bgPrimary, tint, 0.08 * strength + 0.04);
        const bgCard = mixHex(mixHex('#121518', deepBase, 0.65), tint, 0.1 * strength);
        const bgSidebar = bgSecondary;
        const bgInput = mixHex(bgCard, secondary, 0.12 * strength + 0.05);
        const border = mixHex(bgCard, secondary, 0.24 * strength + 0.14);
        const borderLight = mixHex(bgCard, secondary, 0.15 * strength + 0.09);
        const reviewerCard = mixHex(bgPrimary, bgCard, 0.78);
        const reviewerCardBorder = borderLight;
        const segmentSelected = mixHex(bgInput, secondary, 0.22 * strength + 0.14);
        const rowPressed = mixHex(bgCard, secondary, 0.18 * strength + 0.07);

        const textPrimary = ensureContrast(mixHex('#F0F3F5', tint, 0.08), bgCard, 11.0);
        const textSecondary = ensureContrast(mixHex('#B6BFC4', tint, 0.12), bgCard, 5.5);
        const textMuted = ensureContrast(mixHex('#8A949A', tint, 0.12), bgCard, 3.6);
        const textFaint = mixHex(bgCard, textMuted, 0.58);

        const accentTokens = deriveAccentTokens(recipe.accent, bgCard, true);
        const clozeText = ensureContrast(accentTokens.accent, reviewerCard, 4.5);
        const clozeTint = withAlpha(clozeText, 0.16);

        return {
            ...baseColors,
            bgPrimary,
            bgSecondary,
            bgCard,
            bgSidebar,
            bgInput,
            border,
            borderLight,
            textPrimary,
            textSecondary,
            textMuted,
            textFaint,
            ...accentTokens,
            reviewerCard,
            reviewerCardBorder,
            clozeText,
            clozeTint,
            segmentSelected,
            rowPressed,
        };
    }

    // Light mode: calm, breathable tinted page with crisp near-white cards and rich accessible accent.
    const bgPrimary = mixHex('#F4F5F6', tint, 0.12 * strength + 0.04);
    const bgSecondary = mixHex('#F9FAFB', tint, 0.07 * strength + 0.02);
    const bgCard = mixHex('#FFFFFF', tint, 0.03 * strength);
    const bgSidebar = bgCard;
    const bgInput = mixHex('#F1F3F5', tint, 0.1 * strength + 0.03);
    const border = mixHex('#DCE1E5', secondary, 0.18 * strength + 0.05);
    const borderLight = mixHex('#E8ECEF', secondary, 0.12 * strength + 0.03);
    const reviewerCard = bgCard;
    const reviewerCardBorder = border;
    const segmentSelected = '#FFFFFF';
    const rowPressed = mixHex('#ECEFF1', tint, 0.14 * strength + 0.03);

    const textPrimary = ensureContrast(mixHex('#202529', tint, 0.1), bgCard, 11.0);
    const textSecondary = ensureContrast(mixHex('#545C61', tint, 0.1), bgCard, 5.5);
    const textMuted = ensureContrast(mixHex('#767F85', tint, 0.08), bgCard, 3.6);
    const textFaint = mixHex(bgCard, textMuted, 0.56);

    const accentTokens = deriveAccentTokens(recipe.accent, bgCard, false);
    const clozeText = ensureContrast(accentTokens.accent, reviewerCard, 4.5);
    const clozeTint = withAlpha(clozeText, 0.12);

    return {
        ...baseColors,
        bgPrimary,
        bgSecondary,
        bgCard,
        bgSidebar,
        bgInput,
        border,
        borderLight,
        textPrimary,
        textSecondary,
        textMuted,
        textFaint,
        ...accentTokens,
        reviewerCard,
        reviewerCardBorder,
        clozeText,
        clozeTint,
        segmentSelected,
        rowPressed,
    };
}

/** Human-readable active theme title and category label for Settings UI. */
export function describeThemePersonalization(
    personalization: ThemePersonalization | undefined,
    l: (turkish: string, english: string) => string,
): { title: string; category: string; swatches: readonly string[] } {
    const normalized = normalizeThemePersonalization(personalization);
    switch (normalized.kind) {
        case 'palette': {
            const p = findCuratedPalette(normalized.paletteId);
            if (p) return { title: l(p.nameTr, p.nameEn), category: p.source, swatches: p.swatches };
            break;
        }
        case 'solid': {
            const s = findSolidTheme(normalized.solidId);
            if (s) {
                return {
                    title: l(s.nameTr, s.nameEn),
                    category: l('Tek renk', 'Solid'),
                    swatches: [s.hex, mixHex(s.hex, '#FFFFFF', 0.35), mixHex(s.hex, '#000000', 0.35)],
                };
            }
            break;
        }
        case 'custom': {
            const hex = normalized.customHex ?? DEFAULT_CUSTOM_HEX;
            const secondary = normalized.customSecondaryHex;
            if (secondary) {
                return {
                    title: `${hex} · ${secondary}`,
                    category: l('Özel gradyan', 'Custom gradient'),
                    swatches: [hex, mixHex(hex, secondary, 0.35), mixHex(hex, secondary, 0.7), secondary],
                };
            }
            return {
                title: hex,
                category: l('Özel renk', 'Custom color'),
                swatches: [hex, mixHex(hex, '#FFFFFF', 0.4), mixHex(hex, '#000000', 0.35)],
            };
        }
        case 'animated': {
            const a = findAnimatedTheme(normalized.animatedId);
            if (a) {
                return {
                    title: l(a.nameTr, a.nameEn),
                    category: l('Animasyonlu', 'Animated'),
                    swatches: a.swatches,
                };
            }
            break;
        }
        default:
            break;
    }
    return {
        title: l('Varsayılan', 'Default'),
        category: 'TusAnkiM',
        swatches: ['#14998A', '#F3F5F6', '#24292C', '#E8761A'],
    };
}
