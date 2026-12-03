import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '../ui/Button';
import { Section, SectionFootnote } from '../ui/Card';
import { Notice } from '../ui/Feedback';
import { ListRow, ValueRow } from '../ui/Rows';
import { Spacing } from '../../constants/theme';
import { useCatalogStatus } from '../../contexts/AppContext';
import { useGoldTrial } from '../../contexts/GoldTrialContext';
import { useI18n } from '../../hooks/useI18n';
import { accountErrorMessage } from '../../lib/accountMessages';
import { isAccountRequestError } from '../../lib/accountApi';
import { formatGoldRemaining, inviteRemainingLabel } from '../../lib/goldFormat';
import { goldClock } from '../../lib/goldTrial';
import { pendingGrants } from '../../lib/trialContract';

/**
 * The learner's Gold in one card of short rows (docs/DENEME_VE_DAVET.md): time left on the cards
 * and on Gold, the weeks earned by invitations (each "Ekle" adds 7 days and 6 card hours), and one
 * main button. Hidden in a build without accounts or after a purchase; a signed-out learner gets
 * the free-trial button, which creates an account and then opens the cards.
 */
export default function GoldStatusSection({ showInviteLink = false }: { showInviteLink?: boolean }) {
    const router = useRouter();
    const { l } = useI18n();
    const gold = useGoldTrial();
    const { catalogAccess, goldCache } = useCatalogStatus();
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    if (!gold.available || catalogAccess.access === 'purchased') return null;

    if (!gold.signedIn) {
        return (
            <View style={styles.trial}>
                <Button
                    variant="secondary"
                    label={l('6 saat ücretsiz dene', 'Try 6 hours free')}
                    accessibilityLabel={l('TUS Kartlarını 6 saat ücretsiz dene', 'Try the TUS cards free for 6 hours')}
                    onPress={() => router.push('/sign-in?offer=gold' as never)}
                />
                <SectionFootnote>{l('Hesap açman yeterli.', 'All it takes is an account.')}</SectionFootnote>
            </View>
        );
    }

    const status = gold.status;
    if (!status) return null;
    const running = catalogAccess.access === 'gold' ? catalogAccess.gold : null;
    const now = goldCache ? goldClock(goldCache, Date.now()).now : Date.now();
    const queued = pendingGrants(status.grants);

    const run = async (key: string, work: () => Promise<void>) => {
        setBusy(key);
        setError(null);
        try {
            await work();
        } catch (caught) {
            setError(isAccountRequestError(caught)
                ? accountErrorMessage(caught.code, l, caught.retryAfter)
                : l('İşlem tamamlanamadı. Yeniden dene.', 'That didn’t work. Try again.'));
        } finally {
            setBusy(null);
        }
    };

    const left = (ms: number) => {
        const time = formatGoldRemaining(ms, l);
        return l(`${time} kaldı`, `${time} left`);
    };
    const usedUp = l('Erişim hakkınızı kullandınız', 'You have used your access');
    const cardsValue = !running
        ? usedUp
        : running.cardsOpen
            ? left(running.cardMinutesLeft * 60_000)
            : running.canOpenCards
                ? l(`${running.cardHoursToOpen} sa hazır`, `${running.cardHoursToOpen} h ready`)
                : usedUp;
    const goldValue = running?.goldEndsAt ? left(running.goldEndsAt - now) : usedUp;
    const next = queued[0];

    return (
        <View style={styles.wrap}>
            <Section label={l('Gold', 'Gold')}>
                <ValueRow label={l('Kartlar', 'Cards')} value={cardsValue} />
                <ValueRow label={l('Gold', 'Gold')} value={goldValue} />
                {next ? (
                    <ListRow
                        title={queued.length > 1
                            ? l(`${queued.length} deneme paketi kazandın`, `You earned ${queued.length} trial packs`)
                            : l('Deneme paketi kazandın', 'You earned a trial pack')}
                        summary={l('1 hafta Gold abonelik ve 6 saat kartlara erişim', '1 week of Gold and 6 hours of card access')}
                        accessory={(
                            <Button
                                variant="secondary"
                                size="compact"
                                label={l('Kullan', 'Use')}
                                accessibilityLabel={l('Deneme paketini kullan: 1 hafta Gold ve 6 saat kart erişimi', 'Use the trial pack: 1 week of Gold and 6 hours of cards')}
                                onPress={() => { void run(next.id, () => gold.startGrant(next.id)); }}
                                busy={busy === next.id}
                                disabled={Boolean(busy)}
                            />
                        )}
                    />
                ) : null}
                {showInviteLink ? (
                    <ListRow
                        title={l('Arkadaşlarını davet et', 'Invite your friends')}
                        value={inviteRemainingLabel(status.invite.remaining, l)}
                        onPress={() => router.push('/invite' as never)}
                    />
                ) : null}
            </Section>
            {running?.canOpenCards ? (
                <Button
                    label={l(`Kartları aç · ${running.cardHoursToOpen} sa`, `Open the cards · ${running.cardHoursToOpen} h`)}
                    accessibilityLabel={l(`TUS Kartlarını ${running.cardHoursToOpen} saatliğine aç`, `Open the TUS cards for ${running.cardHoursToOpen} hours`)}
                    onPress={() => { void run('cards', gold.openCards); }}
                    busy={busy === 'cards'}
                    disabled={Boolean(busy)}
                />
            ) : null}
            {error ? <Notice tone="danger">{error}</Notice> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { gap: Spacing.md },
    trial: { gap: Spacing.xs },
});
