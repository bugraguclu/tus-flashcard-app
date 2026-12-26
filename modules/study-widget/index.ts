import { requireOptionalNativeModule } from 'expo';

/**
 * The app's side of the iPhone widget and the Kronometre's Live Activity. The native module is
 * missing in Expo Go, on the web and in a build made before it existed; every function then does
 * nothing.
 */

/** What the Live Activity shows; mirrors `StudyActivityAttributes.ContentState` in Swift. */
export interface StudyActivityContent {
    onBreak: boolean;
    title: string;
    status: string;
    /** The system counts up from here, with no work from the app. */
    timerStartMs: number;
    /** Finished study time shown beside a running break; null while studying. */
    detail: string | null;
    /** When the block or break ends; null when it has no length. */
    endMs: number | null;
    endLabel: string;
    /** Takes the place of the end time once it has passed. */
    dueLabel: string;
    /** When iOS redraws the activity by itself. */
    staleMs: number;
    /** Shown from `staleMs` on when there is no end time: the stopwatch looks forgotten. */
    staleLabel: string;
    spoken: string;
}

export interface LiveStudyActivity {
    id: string;
    sessionKey: string;
}

export interface StudyActivityState {
    /** Live Activities are allowed for the app in iOS Settings. */
    enabled: boolean;
    live: LiveStudyActivity[];
    /** Ended by iOS after its longest running time, with the card still on the lock screen. */
    ended: LiveStudyActivity[];
    /** The phase an activity was last started for, kept across launches. */
    lastStartedPhaseKey: string | null;
}

interface StudyWidgetNativeModule {
    publishSnapshotAsync(json: string): Promise<boolean>;
    activityStateAsync(): Promise<StudyActivityState>;
    startActivityAsync(sessionKey: string, phaseKey: string, content: StudyActivityContent): Promise<string>;
    updateActivityAsync(id: string, content: StudyActivityContent): Promise<void>;
    endActivityAsync(id: string): Promise<void>;
}

const nativeModule = requireOptionalNativeModule<StudyWidgetNativeModule>('StudyWidget');

export function studyWidgetSupported(): boolean {
    return nativeModule !== null;
}

/** Hand the widget its snapshot; false when it already had this one or has no place to keep it. */
export async function publishStudyWidgetSnapshot(json: string): Promise<boolean> {
    return nativeModule ? nativeModule.publishSnapshotAsync(json) : false;
}

/** The Live Activity calls, or null where there are none. */
export function studyActivities(): Pick<
    StudyWidgetNativeModule,
    'activityStateAsync' | 'startActivityAsync' | 'updateActivityAsync' | 'endActivityAsync'
> | null {
    return nativeModule;
}
