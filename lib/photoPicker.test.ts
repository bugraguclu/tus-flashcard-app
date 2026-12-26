// Choosing a picture never asks for the photo library: iOS runs its picker outside the app.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const picker = vi.hoisted(() => ({
    requestMediaLibraryPermissionsAsync: vi.fn(async () => ({ granted: false })),
    requestCameraPermissionsAsync: vi.fn(async () => ({ granted: false })),
    launchImageLibraryAsync: vi.fn(async () => ({
        canceled: false, assets: [{ uri: 'file:///kalp.jpg', fileName: 'kalp.jpg', width: 40, height: 30 }],
    })),
    launchCameraAsync: vi.fn(),
}));
const promptPermissionSettings = vi.hoisted(() => vi.fn(async () => {}));

vi.mock('expo-image-picker', () => picker);
vi.mock('react-native', () => ({ Image: {}, Platform: { OS: 'ios' } }));
vi.mock('./permissions', () => ({ promptPermissionSettings }));
vi.mock('./mediaStore', () => ({
    getMediaBaseUrl: () => null, getWebMediaUrl: async () => null, saveMediaFromUri: async (name: string) => name,
}));

import { pickDrawingPicture } from '../components/drawing/pickDrawingPicture';
import { pickOcclusionImage } from '../components/image-occlusion/occlusionMedia';

const l = (tr: string) => tr;

describe('picking a picture', () => {
    beforeEach(() => vi.clearAllMocks());

    it('opens the library without asking for access to it', async () => {
        await expect(pickOcclusionImage('library', l)).resolves.toMatchObject({ width: 40, height: 30 });
        await expect(pickDrawingPicture()).resolves.toMatchObject({ fileName: 'kalp.jpg' });
        expect(picker.requestMediaLibraryPermissionsAsync).not.toHaveBeenCalled();
        expect(promptPermissionSettings).not.toHaveBeenCalled();
    });

    it('still asks for the camera, and explains a refusal', async () => {
        await expect(pickOcclusionImage('camera', l)).resolves.toBeNull();
        expect(picker.launchCameraAsync).not.toHaveBeenCalled();
        expect(promptPermissionSettings).toHaveBeenCalledOnce();
    });
});
