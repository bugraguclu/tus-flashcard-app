import { Platform } from 'react-native';
import { Text as SvgText, type TextProps } from 'react-native-svg';

/** The system stack React Native's own Text uses on web; SVG text there falls back to a serif face. */
const FONT_FAMILY = Platform.select({
    web: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    default: undefined,
});

/** A chart's axis text, in the same typeface as the rest of the app. */
export default function ChartText(props: TextProps) {
    return <SvgText fontFamily={FONT_FAMILY} {...props} />;
}
