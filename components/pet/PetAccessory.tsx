import React from 'react';
import Svg, { Path } from 'react-native-svg';
import type { PetAccessory as PetAccessoryId, PetAnimal, PetVersion } from '../../lib/pets';
import { accessoryArt, ART_CANVAS, ART_PIXEL } from './accessoryArt';
import { PET_FACE } from './petAssets';
import { PET_WEAR_POINTS } from './petWearPoints';

const P = ART_PIXEL;

/** Per animal, version and accessory: one path per colour, drawn once. */
const drawn = new Map<string, [color: string, d: string][]>();

function paths(accessory: PetAccessoryId, animal: PetAnimal, version: PetVersion): [string, string][] {
    const key = `${animal}-${version}-${accessory}`;
    let result = drawn.get(key);
    if (!result) {
        const face = PET_FACE[animal]?.[version];
        const wear = PET_WEAR_POINTS[animal]?.[version];
        result = [];
        if (face && wear) {
            const byColor = new Map<string, string[]>();
            for (const [x, y, color] of accessoryArt(accessory, { ...face, ...wear })) {
                // Each cell a square a hair larger than the grid, so neighbours never show a seam.
                const list = byColor.get(color) ?? [];
                list.push(`M${x - P / 2} ${y - P / 2}h${P + 0.5}v${P + 0.5}h${-(P + 0.5)}z`);
                byColor.set(color, list);
            }
            result = [...byColor].map(([color, cells]) => [color, cells.join('')]);
        }
        drawn.set(key, result);
    }
    return result;
}

/** A medical accessory drawn in art pixels over a pet sprite of `size` points: a handful of paths. */
function PetAccessory({ accessory, animal, version, size }: {
    accessory: PetAccessoryId;
    animal: PetAnimal;
    version: PetVersion;
    size: number;
}) {
    return (
        <Svg
            width={size}
            height={size}
            viewBox={`0 0 ${ART_CANVAS} ${ART_CANVAS}`}
            style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
        >
            {paths(accessory, animal, version).map(([color, d]) => <Path key={color} d={d} fill={color} />)}
        </Svg>
    );
}

export default React.memo(PetAccessory);
