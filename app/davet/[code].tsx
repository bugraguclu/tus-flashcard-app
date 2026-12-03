import { Redirect, useLocalSearchParams } from 'expo-router';
import { normalizeInviteCode } from '../../lib/trialContract';

/**
 * A shared invitation, `tusankim://davet/<code>` (or `/uygulama/davet/<code>` on the web): opens
 * Settings' invite screen with the code filled in. The learner still confirms it there.
 */
export default function InviteLinkRoute() {
    const { code } = useLocalSearchParams<{ code?: string }>();
    const normalized = normalizeInviteCode(typeof code === 'string' ? code : '');
    return <Redirect href={{ pathname: '/invite', params: normalized ? { code: normalized } : {} } as never} />;
}
