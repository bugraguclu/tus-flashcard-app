/**
 * `map[key]` for a key that comes from outside (a template, a stylesheet, a file name): only what the
 * map itself holds. A plain lookup of `constructor` or `toString` finds the object's own machinery,
 * which is neither missing nor a value the caller can use.
 */
export function ownValue<T>(map: Readonly<Record<string, T>>, key: string): T | undefined {
    return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined;
}
