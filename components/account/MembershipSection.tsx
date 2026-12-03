import React from 'react';
import { useRouter } from 'expo-router';
import { Section } from '../ui/Card';
import { ListRow } from '../ui/Rows';
import { useI18n } from '../../hooks/useI18n';
import { useMembership } from '../../hooks/useMembership';

/**
 * The profile's membership: the plan's name, how long it has left, and a way to the TUS cards
 * screen, where Gold and the cards are offered.
 */
export default function MembershipSection() {
    const router = useRouter();
    const { l } = useI18n();
    const membership = useMembership();
    if (!membership) return null;

    return (
        <Section label={l('Üyelik', 'Membership')}>
            <ListRow
                title={membership.name}
                summary={membership.detail}
                onPress={() => router.push('/catalog' as never)}
                accessibilityLabel={l(`Üyelik: ${membership.spoken}`, `Membership: ${membership.spoken}`)}
                accessibilityHint={l('TUS Kartları ve planları açar', 'Opens the TUS cards and plans')}
            />
        </Section>
    );
}
