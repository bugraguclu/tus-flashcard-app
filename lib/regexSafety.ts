// Which patterns a backtracking regex engine could take forever on.
//
// Anki's regex engine runs in linear time; JavaScript's backtracks, and every search tests each
// card synchronously on the JS thread. `(a+)+$`, `(a|a)*$` or `(a?){26}` can take exponential time
// on one field of 30 characters and freeze the app, or a filtered deck's rebuild on every queue
// build. Such a pattern is refused as invalid search syntax instead. The check leans towards
// refusing: a repeated group whose alternatives can start the same way may be harmless, but it
// cannot be told apart cheaply. Pinned by lib/searchSafety.test.ts.

interface Quantified { min: number; max: number }
type Atom = Quantified & (
    /** One character: a literal, an escape, a class or `.`. */
    | { kind: 'char'; source: string }
    /** A group or a lookaround. */
    | { kind: 'group'; branches: Atom[][]; zeroWidth: boolean }
    | { kind: 'anchor' }
    | { kind: 'backreference' }
);

/** A repeat with this much freedom behaves like an unbounded one. */
const UNBOUNDED = 50;
/** Repeating a group this often is enough for ambiguous alternatives to freeze. */
const MANY = 10;
const MAX_DEPTH = 100;

function refuse(): never { throw new SyntaxError('Nested unbounded repetition is not supported'); }

/** Read a pattern the engine has already accepted, so only its shape matters here. */
function parsePattern(source: string): Atom[][] {
    let index = 0;

    const quantifier = (): Quantified => {
        const simple = { '*': [0, Infinity], '+': [1, Infinity], '?': [0, 1] }[source[index]];
        let range: number[] | undefined = simple;
        if (simple) index += 1;
        else if (source[index] === '{') {
            const counted = /^\{(\d+)(,(\d*))?\}/.exec(source.slice(index, index + 64));
            if (counted) {
                index += counted[0].length;
                const min = Number(counted[1]);
                range = [min, counted[2] === undefined ? min : counted[3] ? Number(counted[3]) : Infinity];
            }
        }
        if (!range) return { min: 1, max: 1 };
        if (source[index] === '?') index += 1;
        return { min: range[0], max: range[1] };
    };

    const escape = (): Atom => {
        const start = index;
        const letter = source[index + 1] ?? '';
        const rest = source.slice(index, index + 128);
        const long = /^\\(?:[pP]\{[^}]*\}|u\{[^}]*\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|k<[^>]*>|c[a-zA-Z])/.exec(rest);
        index += long ? long[0].length : 1 + String.fromCodePoint(source.codePointAt(index + 1) ?? 32).length;
        if ('bBAz'.includes(letter)) return { kind: 'anchor', ...quantifier() };
        if (letter === 'k' || /[1-9]/.test(letter)) return { kind: 'backreference', ...quantifier() };
        const text = source.slice(start, index);
        return { kind: 'char', source: text, ...quantifier() };
    };

    const characterClass = (): Atom => {
        const start = index;
        index += 1;
        while (index < source.length && source[index] !== ']') index += source[index] === '\\' ? 2 : 1;
        index += 1;
        const text = source.slice(start, index);
        return { kind: 'char', source: text, ...quantifier() };
    };

    const alternatives = (depth: number): Atom[][] => {
        if (depth > MAX_DEPTH) refuse();
        const branches: Atom[][] = [[]];
        while (index < source.length && source[index] !== ')') {
            const branch = branches[branches.length - 1];
            const char = source[index];
            if (char === '|') { branches.push([]); index += 1; }
            else if (char === '\\') branch.push(escape());
            else if (char === '[') branch.push(characterClass());
            else if (char === '^' || char === '$') { index += 1; branch.push({ kind: 'anchor', min: 1, max: 1 }); }
            else if (char === '(') {
                const opening = /^\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?/.exec(source.slice(index, index + 128))![0];
                index += opening.length;
                const inner = alternatives(depth + 1);
                index += 1;
                branch.push({ kind: 'group', branches: inner, zeroWidth: /[=!]$/.test(opening), ...quantifier() });
            } else {
                const literal = String.fromCodePoint(source.codePointAt(index)!);
                index += literal.length;
                branch.push({ kind: 'char', source: literal, ...quantifier() });
            }
        }
        return branches;
    };
    return alternatives(0);
}

const SAMPLE_CHARACTERS = [
    '\t', '\n', '\r', '\u00a0', ...Array.from({ length: 95 }, (_, offset) => String.fromCharCode(32 + offset)), ...'çğıöşüÇĞİÖŞÜâîû–’•αβµ中é',
];

/** Refuse a pattern that could backtrack without end. `translate` puts one atom in JavaScript's terms. */
export function rejectRunawayPattern(source: string, translate: (atom: string) => string, flags: string): void {
    const known = new Map<string, ReadonlySet<string>>();
    const atomFlags = flags.replace('g', '');
    const matchesOf = (atom: string): ReadonlySet<string> => {
        let matches = known.get(atom);
        if (!matches) {
            const regex = new RegExp(`^(?:${translate(atom)})$`, atomFlags);
            const literals = [...atom.toLowerCase(), ...atom.toUpperCase()];
            matches = new Set([...SAMPLE_CHARACTERS, ...literals].filter((character) => regex.test(character)));
            known.set(atom, matches);
        }
        return matches;
    };
    const overlap = (left: string, right: string) => {
        if (left === right) return true;
        const matches = matchesOf(right);
        for (const character of matchesOf(left)) if (matches.has(character)) return true;
        return false;
    };

    const consumes = (atom: Atom) => atom.kind !== 'anchor' && !(atom.kind === 'group' && atom.zeroWidth);
    const nullable = (atom: Atom): boolean => atom.min === 0 || !consumes(atom)
        || (atom.kind === 'group' && atom.branches.some((branch) => branch.every(nullable)));
    /** What a branch can start with, or null when that is not one plain character. */
    const firstOf = (branch: Atom[]): string[] | null => {
        const first = branch.find(consumes);
        if (!first || first.min === 0 || first.kind === 'backreference' || first.kind === 'anchor') return null;
        if (first.kind === 'char') return [first.source];
        const inner = first.branches.map(firstOf);
        return inner.some((part) => part === null) ? null : inner.flatMap((part) => part!);
    };
    /** Two alternatives that can read the same text, or one the start of the other. */
    const ambiguous = (left: Atom[], right: Atom[]): boolean => {
        const a = left.filter(consumes);
        const b = right.filter(consumes);
        for (let position = 0; position < Math.min(a.length, b.length); position++) {
            const one = a[position];
            const other = b[position];
            const firstOne = firstOf([one]);
            const firstOther = firstOf([other]);
            if (!firstOne || !firstOther) return true;
            if (!firstOne.some((x) => firstOther.some((y) => overlap(x, y)))) return false;
            const plain = (atom: Atom) => atom.kind === 'char' && atom.min === 1 && atom.max === 1;
            if (!plain(one) || !plain(other)) return true;
        }
        return true;
    };

    /** `(\w\w?)+`: an optional piece of a repeated group whose text the next piece could take instead. */
    const spillsOver = (part: Atom[], branches: Atom[][]): boolean => part.some((atom, index) => {
        if (atom.min === atom.max || !consumes(atom)) return false;
        const starts = firstOf([{ ...atom, min: 1 }]);
        if (!starts) return true;
        const following = part.slice(index + 1).filter(consumes);
        const fixed = following.findIndex((next) => !nullable(next));
        const next = (fixed < 0 ? following : following.slice(0, fixed + 1)).map((piece) => firstOf([{ ...piece, min: 1 }]));
        if (fixed < 0) next.push(...branches.map((branch) => {
            const first = branch.find(consumes);
            return first ? firstOf([{ ...first, min: 1 }]) : null;
        }));
        return next.some((list) => !list || list.some((x) => starts.some((y) => overlap(x, y))));
    });

    /** Checks a list of alternatives; true when something in it repeats without bound. */
    const visit = (branches: Atom[][]): boolean => {
        let unbounded = false;
        for (const branch of branches) {
            // `a*a*a*b`: each neighbour that can take the same characters multiplies the work.
            let run: string[] = [];
            for (const atom of branch) {
                const loose = atom.max - atom.min >= UNBOUNDED;
                if (loose) unbounded = true;
                if (atom.kind === 'char' && loose) {
                    run = run.length && overlap(run[run.length - 1], atom.source) ? [...run, atom.source] : [atom.source];
                    if (run.length >= 3) refuse();
                } else if (atom.min > 0) run = [];
                if (atom.kind !== 'group') continue;
                const inner = visit(atom.branches);
                if (inner && loose) refuse();
                if (inner) unbounded = true;
                if (atom.max < MANY || atom.zeroWidth) continue;
                if (atom.max !== Infinity && atom.branches.some((part) => part.length > 0 && part.every(nullable))) refuse();
                if (atom.branches.length > 200) refuse();
                for (const part of atom.branches) if (spillsOver(part, atom.branches)) refuse();
                atom.branches.forEach((part, index) => {
                    for (const other of atom.branches.slice(index + 1)) if (ambiguous(part, other)) refuse();
                });
            }
        }
        return unbounded;
    };
    visit(parsePattern(source));
}
