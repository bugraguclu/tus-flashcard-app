/** The host elements a button can render as under the React Native mocks: a plain control is a
 * `TouchableOpacity`, one with a face of its own is a `PressableScale` (a `Pressable` inside). */
const PRESSABLE_HOSTS = new Set<unknown>(['TouchableOpacity', 'Pressable', 'PressableScale']);

export function isPressableHost(node: { type: unknown }): boolean {
    return PRESSABLE_HOSTS.has(node.type);
}
