import { Circle, Ellipse, Path } from 'react-native-svg';
import { IconFrame, iconStroke, outline, type IconProps } from './IconFrame';

/** A target: the branch score the learner aims at. */
export function TargetGlyph({ color, size = 20, strokeWidth }: IconProps) {
    const paint = outline(color, strokeWidth ?? iconStroke(size));
    return (
        <IconFrame size={size}>
            <Circle cx={12} cy={12} r={8} {...paint} />
            <Circle cx={12} cy={12} r={3.5} {...paint} />
        </IconFrame>
    );
}

/** A pulse line: the last mock-exam score. */
export function PulseGlyph({ color, size = 20, strokeWidth }: IconProps) {
    return (
        <IconFrame size={size}>
            <Path d="M3.5 12.5h4l2-5 4 10 2-5h5" {...outline(color, strokeWidth ?? iconStroke(size))} />
        </IconFrame>
    );
}

/** A paw print: the study buddy. A small solid mark, like the play and dot glyphs. */
export function PawGlyph({ color, size = 20 }: IconProps) {
    return (
        <IconFrame size={size}>
            <Ellipse cx={12} cy={16} rx={4.6} ry={3.8} fill={color} />
            <Circle cx={6} cy={11} r={2} fill={color} />
            <Circle cx={9.7} cy={7} r={2} fill={color} />
            <Circle cx={14.3} cy={7} r={2} fill={color} />
            <Circle cx={18} cy={11} r={2} fill={color} />
        </IconFrame>
    );
}
