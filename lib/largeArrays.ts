// Collection-sized lists, handled without spreading them into a call.
//
// `Math.min(...list)` and `list.push(...other)` hand every item over as its own argument, and an
// engine runs out of stack somewhere past 60,000 of them: a big import or a big backlog then ends
// in "Maximum call stack size exceeded". Use these wherever a list grows with the collection.

/** The smallest number, or null for an empty list. */
export function smallestOf(values: readonly number[]): number | null {
    let smallest: number | null = null;
    for (const value of values) if (smallest === null || value < smallest) smallest = value;
    return smallest;
}

/** The largest number, or null for an empty list. */
export function largestOf(values: readonly number[]): number | null {
    let largest: number | null = null;
    for (const value of values) if (largest === null || value > largest) largest = value;
    return largest;
}

/** Add every item of `items` to the end of `target`. */
export function appendAll<T>(target: T[], items: Iterable<T>): void {
    for (const item of items) target.push(item);
}
