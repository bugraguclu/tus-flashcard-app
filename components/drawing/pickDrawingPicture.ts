import * as ImagePicker from 'expo-image-picker';

/**
 * One picture from the library, or null when the user backed out. iOS runs its picker outside the
 * app and hands over only what was picked, so it needs no access to the library.
 */
export async function pickDrawingPicture(): Promise<ImagePicker.ImagePickerAsset | null> {
    const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
        selectionLimit: 1,
    });
    if (result.canceled || !result.assets?.length) return null;
    return result.assets[0];
}
