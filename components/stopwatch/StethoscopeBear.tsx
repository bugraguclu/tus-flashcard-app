import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { DECORATIVE_SVG_PROPS } from '../decorativeSvgProps';

const FUR = '#b5814f';
const FUR_LIGHT = '#ecd2ad';
const INK = '#3d2b1f';
const PINK = '#f2a7b5';
const TUBE = '#46525c';
const METAL = '#cfd7dc';

// Outlines are traced by hand rather than drawn as true circles, and each is gone over a second
// time a hair off the first, so the bear reads as a pen sketch rather than as clip art.
const HEAD = 'M28.5 37C27.8 25 37.5 16.6 50.4 17.2C63 17.6 72.6 25.8 71.8 36.6C71.2 47.5 61.6 55.3 49.6 55C37.8 54.6 29 47.6 28.5 37Z';
const BODY = 'M29.5 78C29 63 38 54 50.5 54.5C63 55 71.2 64.5 70.6 79.5C70 94 61.5 103 49.6 102.6C37.4 102.2 30 92.5 29.5 78Z';
const LEFT_EAR = 'M25.4 22.6C25 17.4 29.6 13.6 34.2 14.4C38.6 15.2 40.8 19.8 39.2 24.2C37.4 28.6 31.4 29.4 28 27C26.4 25.8 25.6 24.4 25.4 22.6Z';
const RIGHT_EAR = 'M74.6 22.4C75.2 17.2 70.6 13.4 66 14.2C61.4 15 59.2 19.6 60.8 24C62.6 28.4 68.6 29.4 72 27C73.6 25.8 74.4 24.2 74.6 22.4Z';
const LEFT_ARM = 'M33 61.5C25 65.5 21.4 77.6 23.8 85.6C25.4 90.2 31 89.6 32.2 85C33.6 78.4 34.6 70.6 37 65.2Z';
const RIGHT_ARM = 'M67.4 61.8C75.4 64.8 78.8 73.6 75 80.8C72.8 85.2 67.4 84.6 66.4 80.2C65.8 74.4 66 68.4 63.8 64.4Z';
const LEFT_FOOT = 'M33.4 97.6C31 105.6 35.6 111.2 42.8 110.6C49.2 110 49.4 102.4 46.4 97Z';
const RIGHT_FOOT = 'M66.6 97.6C69 105.6 64.4 111.2 57.2 110.6C50.8 110 50.6 102.4 53.6 97Z';

function Sketch({ d, fill, width = 1.8 }: { d: string; fill: string; width?: number }) {
    return (
        <G>
            <Path d={d} fill={fill} />
            <Path d={d} fill="none" stroke={INK} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
            <Path d={d} fill="none" stroke={INK} strokeWidth={width * 0.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.35} transform="translate(0.7 -0.6)" />
        </G>
    );
}

/**
 * A bear standing with a stethoscope round its neck, drawn as if by hand, for the Kronometre's
 * days without study ("Hiç çalışmanız yok!"). Its own colours and ink outline keep it readable on
 * a light background as well as on a dark one.
 */
export default function StethoscopeBear({ width = 60 }: { width?: number }) {
    return (
        <Svg width={width} height={width * 1.2} viewBox="0 0 100 120" {...DECORATIVE_SVG_PROPS}>
            <Ellipse cx={50} cy={113} rx={24} ry={3.4} fill={INK} opacity={0.14} />

            <Sketch d={LEFT_FOOT} fill={FUR} />
            <Sketch d={RIGHT_FOOT} fill={FUR} />
            <Ellipse cx={40.6} cy={106.4} rx={3.8} ry={2.4} fill={FUR_LIGHT} />
            <Ellipse cx={59.4} cy={106.4} rx={3.8} ry={2.4} fill={FUR_LIGHT} />

            <Sketch d={BODY} fill={FUR} />
            <Path d="M38.4 83C38 72.6 43.4 66.4 50.2 66.6C57.2 66.8 62 73 61.6 83.2C61.2 92.6 56 97.6 49.8 97.4C43.2 97.2 38.8 92 38.4 83Z" fill={FUR_LIGHT} />
            <Path d="M45 89.6q2.6 1.4 5 .2M50.6 92q2.4 1 4.6-.4" fill="none" stroke={INK} strokeWidth={0.9} strokeLinecap="round" opacity={0.4} />

            <Sketch d={LEFT_ARM} fill={FUR} />

            {/* The stethoscope: its loop hangs round the neck, its tube runs to the paw. */}
            <Path d="M35.6 51.4C34 63.4 42.6 71.6 50 71.8C57.6 72 66.2 63.6 64.4 51.4" fill="none" stroke={TUBE} strokeWidth={2.6} strokeLinecap="round" />
            <Path d="M50 71.8C49.6 78.6 54.6 83.4 61.4 82.4" fill="none" stroke={TUBE} strokeWidth={2.4} strokeLinecap="round" />

            <Sketch d={LEFT_EAR} fill={FUR} />
            <Sketch d={RIGHT_EAR} fill={FUR} />
            <Circle cx={32.4} cy={21.6} r={3.6} fill={FUR_LIGHT} />
            <Circle cx={67.6} cy={21.4} r={3.6} fill={FUR_LIGHT} />
            <Sketch d={HEAD} fill={FUR} />

            <Path d="M40.2 45.2C40 39.6 44.6 36.4 50.2 36.6C55.8 36.8 60.2 40 59.8 45.4C59.4 50.6 55.2 53 49.8 52.8C44.4 52.6 40.4 50.4 40.2 45.2Z" fill={FUR_LIGHT} stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
            <Path d="M46.6 41.4C47.4 39.8 52.6 39.6 53.6 41.2C54.4 42.6 51.8 45 50.2 45.1C48.6 45.1 45.8 42.8 46.6 41.4Z" fill={INK} />
            <Path d="M50.1 45.2v2.2M46.6 47.6q3.4 3 6.9 0" fill="none" stroke={INK} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx={41.6} cy={32.8} r={2.3} fill={INK} />
            <Circle cx={58.4} cy={32.6} r={2.3} fill={INK} />
            <Circle cx={42.3} cy={32} r={0.7} fill={FUR_LIGHT} />
            <Circle cx={59.1} cy={31.8} r={0.7} fill={FUR_LIGHT} />
            <Path d="M37.8 28.4q3.6-2.4 7 -.6M55.2 27.8q3.4-1.8 7 .6" fill="none" stroke={INK} strokeWidth={1.1} strokeLinecap="round" opacity={0.7} />
            <Ellipse cx={36} cy={41.6} rx={3.6} ry={2.4} fill={PINK} opacity={0.7} />
            <Ellipse cx={64} cy={41.4} rx={3.6} ry={2.4} fill={PINK} opacity={0.7} />

            {/* Ear tips at the ends of the loop, and the chest piece in the raised paw. */}
            <Circle cx={35.6} cy={51.2} r={1.9} fill={METAL} stroke={INK} strokeWidth={0.9} />
            <Circle cx={64.4} cy={51.2} r={1.9} fill={METAL} stroke={INK} strokeWidth={0.9} />
            <Circle cx={64.6} cy={82.6} r={5} fill={METAL} stroke={INK} strokeWidth={1.4} />
            <Circle cx={64.6} cy={82.6} r={2.4} fill="none" stroke={TUBE} strokeWidth={1} />
            <Path d="M62.6 80.4q1.2-1 2.6-.9" fill="none" stroke={FUR_LIGHT} strokeWidth={0.9} strokeLinecap="round" />
            <Sketch d={RIGHT_ARM} fill={FUR} />
        </Svg>
    );
}
