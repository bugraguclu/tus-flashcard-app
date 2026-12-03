import React from 'react';
import { useRouter } from 'expo-router';
import { useGoldTrial } from '../../contexts/GoldTrialContext';
import { useI18n } from '../../hooks/useI18n';
import { inviteRemainingLabel } from '../../lib/goldFormat';
import { Card } from '../ui/Card';
import { ListRow } from '../ui/Rows';

/**
 * Settings' "Arkadaşını davet et" row, under the account row: how many invitations are left, and
 * the way into the invite screen. A signed-out learner goes to sign-in first; a build without an
 * account server shows nothing (docs/DENEME_VE_DAVET.md).
 */
export default function InviteSettingsRow() {
    const router = useRouter();
    const { l } = useI18n();
    const gold = useGoldTrial();
    if (!gold.available) return null;
    const remaining = gold.status?.invite.remaining;
    const summary = l('Arkadaşını davet et ve ikiniz de deneme paketi kazanın.', 'Invite a friend and you both get a trial pack.');
    const value = remaining === undefined ? undefined : inviteRemainingLabel(remaining, l);
    return (
        <Card>
            <ListRow
                title={l('Arkadaşlarını davet et', 'Invite your friends')}
                summary={summary}
                value={value}
                onPress={() => router.push((gold.signedIn ? '/invite' : '/sign-in') as never)}
            />
        </Card>
    );
}
