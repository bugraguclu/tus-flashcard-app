/**
 * The app's page on the App Store. Apple assigns the ID when the app record is created in App
 * Store Connect (App Information › Apple ID, digits only); a build names it with
 * EXPO_PUBLIC_APP_STORE_ID. Without it there is no page to open and Settings hides its row.
 */

/** An App Store ID, or null for anything else (an empty or mistyped setting). */
export function appStoreId(value: string | undefined): string | null {
    const id = value?.trim() ?? '';
    return /^\d{6,12}$/.test(id) ? id : null;
}

/**
 * Where a learner writes a review: Apple's address for a button, which must not call the system
 * rating prompt. Only the App Store app on an iPhone opens the review form, so it is null elsewhere.
 * https://developer.apple.com/documentation/storekit/requesting-app-store-reviews
 */
export function writeReviewUrl(platform: string): string | null {
    // Expo inlines EXPO_PUBLIC_ variables only when read with this exact member expression.
    const id = appStoreId(process.env.EXPO_PUBLIC_APP_STORE_ID);
    return platform === 'ios' && id ? `https://apps.apple.com/app/id${id}?action=write-review` : null;
}
