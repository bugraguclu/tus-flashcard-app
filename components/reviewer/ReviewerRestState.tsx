import type { ImperativeRouter } from 'expo-router';
import { View } from 'react-native';
import { PRESS_OPACITY } from '../../constants/motion';
import type { ColorScheme } from '../../constants/theme';
import { BKA_CATALOG_PACK, getBkaCatalogTier } from '../../lib/bkaCatalog';
import { BKA_MANIFEST } from '../../lib/bkaManifest';
import { isCatalogPurchaseSimulationEnabled } from '../../lib/catalogPurchases';
import { getDeckByName } from '../../lib/deckManager';
import { formatCount, type SupportedLocale } from '../../lib/i18n';
import { getDeckDisplayName } from '../../lib/models';
import { reviewerRestKind } from '../../lib/reviewerRest';
import { findSubject } from '../../lib/subjects';
import { Text } from '../AppText';
import GearGlyph from '../GearGlyph';
import Mascot from '../Mascot';
import PressableScale from '../PressableScale';
import { HourglassGlyph } from '../UiGlyphs';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/Feedback';
import type { ReviewerStyles } from './reviewerScreenStyles';
import type { CardPayload } from './useCardPayload';
import type { ReviewerGestures } from './useReviewerGestures';
import type { ReviewerNavigation } from './useReviewerNavigation';
import type { ReviewerSession } from './useReviewerSession';

interface ReviewerRestStateProps {
    session: ReviewerSession;
    navigate: ReviewerNavigation;
    cardPayload: CardPayload;
    gestures: ReviewerGestures;
    selectedDeckName: string | null;
    styles: ReviewerStyles;
    l: (turkish: string, english: string) => string;
    locale: SupportedLocale;
    colors: ColorScheme;
    router: ImperativeRouter;
    reviewerDeckTitle: string;
    selectedTopic: string | null;
    selectedSubject: string | null;
}

/**
 * What the study screen shows with no card in front: waiting for a learning card, an empty deck or
 * filtered deck, or done for today, with what to do next.
 */
export function ReviewerRestState({
    session, navigate, cardPayload, gestures, selectedDeckName, styles, l, locale, colors, router,
    reviewerDeckTitle, selectedTopic, selectedSubject,
}: ReviewerRestStateProps) {
    const {
        setCatalogUnlockVisible, nextDeck, emptyStateDeck, setCustomStudyOpen, buriedInDeck,
        nextLearningDue, countdown, upcomingCardsCount, queueStats, sessionStats, totalDeckCards,
        heldBackReviewCount, targetDeckId,
    } = session;
    const { handlePickDeck, handleRebuildFilteredDeck, handleUnburyDeck, handleReturnToDecks } = navigate;
    const { handleStudyAhead } = cardPayload;
    const { handleAddNote } = gestures;

    const catalogTier = getBkaCatalogTier();
    const isTrialCatalogScope = catalogTier === 'trial'
        && Boolean(selectedDeckName && getDeckByName(selectedDeckName)?.catalogPack === BKA_CATALOG_PACK);
    // A new learner's first deck is empty, and the free pack is the quickest way to cards: it
    // installs over this screen and opens on the pack (CatalogUnlockSheet's onUnlocked).
    // Two short centred lines: the whole sentence wrapped on a phone and left "ekle" alone.
    const emptyDeckCatalogOffer = isCatalogPurchaseSimulationEnabled() && catalogTier !== 'full' && catalogTier !== 'gold' ? (
        <View style={styles.catalogOffer}>
            <Button
                variant="secondary"
                style={styles.emptyActionWidth}
                label={l('Hazır TUS kartlarını ekle', 'Add ready-made TUS cards')}
                onPress={() => setCatalogUnlockVisible(true)}
                accessibilityLabel={l(
                    `Hazır ${formatCount(BKA_MANIFEST.totals.cards, 'tr')} TUS kartını ücretsiz ekle`,
                    `Add ${formatCount(BKA_MANIFEST.totals.cards, 'en')} ready-made TUS cards for free`,
                )}
            />
            <Text style={styles.catalogOfferHint}>
                {l(
                    `${formatCount(BKA_MANIFEST.totals.cards, 'tr')} kart · ücretsiz`,
                    `${formatCount(BKA_MANIFEST.totals.cards, 'en')} cards · free`,
                )}
            </Text>
        </View>
    ) : null;
    const trialPurchaseAction = isTrialCatalogScope ? (
        <PressableScale
            style={styles.catalogPurchaseBtn}
            activeOpacity={PRESS_OPACITY.face}
            onPress={() => setCatalogUnlockVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={l('TUS Kartları tam paketini ücretsiz aç', 'Unlock the full TUS Cards package for free')}
        >
            <Text style={styles.catalogPurchaseBtnText}>{l('Tam paketi ücretsiz aç', 'Unlock the Full Pack for Free')}</Text>
            <Text style={styles.catalogPurchaseBtnHint}>
                {l(
                    `Ödeme olmadan ${formatCount(BKA_MANIFEST.totals.cards, locale)} kartın tamamına eriş`,
                    `Access all ${formatCount(BKA_MANIFEST.totals.cards, locale)} cards without payment`,
                )}
            </Text>
        </PressableScale>
    ) : null;

    // Anki shows these around its congrats page (CongratsPage.svelte and the overview's bottom
    // bar in qt/aqt/overview.py): Custom Study for a regular deck, Rebuild for a filtered one, and
    // Unbury when the deck has buried cards. The page is the same while a learning card is still
    // to come, so the waiting state shows them as well as the finished one. A filtered deck gathers its cards by search and
    // usually holds none itself, so the empty-deck state (Add Card) skips it and a filtered deck
    // that runs dry ends on the finished state with Rebuild.
    // It changes the reviewer's scope in place, as the header's deck selector does.
    const nextDeckAction = nextDeck ? (
        <Button
            style={styles.primaryActionBtn}
            label={l(`Sıradaki: ${getDeckDisplayName(nextDeck.name)}`, `Next: ${getDeckDisplayName(nextDeck.name)}`)}
            onPress={() => handlePickDeck(nextDeck.name)}
            accessibilityLabel={l(
                `Sıradaki desteyi çalış: ${getDeckDisplayName(nextDeck.name)}, ${nextDeck.waiting} kart`,
                `Study the next deck: ${getDeckDisplayName(nextDeck.name)}, ${nextDeck.waiting} ${nextDeck.waiting === 1 ? 'card' : 'cards'}`,
            )}
        />
    ) : null;
    const finishedDeckActions = emptyStateDeck ? (
        <>
            {emptyStateDeck.isFiltered ? (
                <Button
                    variant="secondary"
                    style={styles.secondaryActionBtn}
                    label={l('Yeniden oluştur', 'Rebuild')}
                    onPress={handleRebuildFilteredDeck}
                    accessibilityLabel={l('Filtreli desteyi yeniden oluştur', 'Rebuild the filtered deck')}
                />
            ) : (
                <Button
                    variant="secondary"
                    style={styles.secondaryActionBtn}
                    label={l('Özel çalışma', 'Custom Study')}
                    onPress={() => setCustomStudyOpen(true)}
                    accessibilityLabel={l('Özel çalışma oturumu oluştur', 'Create a custom study session')}
                />
            )}
            {buriedInDeck > 0 ? (
                <Button
                    variant="secondary"
                    style={styles.secondaryActionBtn}
                    label={l(
                        `${buriedInDeck} gömülü kartı şimdi aç`,
                        `Unbury ${buriedInDeck} ${buriedInDeck === 1 ? 'card' : 'cards'} now`,
                    )}
                    onPress={() => { void handleUnburyDeck(); }}
                />
            ) : null}
        </>
    ) : null;

    const restKind = reviewerRestKind({ nextLearningDue, deck: emptyStateDeck, totalDeckCards, deckName: selectedDeckName });

    return (
        restKind === 'waiting' ? (
        <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
                <HourglassGlyph color={colors.accent} size={28} />
            </View>
            <Text style={styles.emptyTitle}>{l('Şimdilik hepsi bu kadar', 'That’s All for Now')}</Text>
            <Text style={styles.countdownText}>{countdown}</Text>
            <Text style={styles.emptyDesc}>
                {l('Şu anda hazır olan tüm kartları tamamladın. ', 'You’ve completed every card currently available. ')}
                {l(
                    `${upcomingCardsCount > 0 ? upcomingCardsCount : (queueStats.learningCount > 0 ? queueStats.learningCount : 1)} kart süre dolunca gösterilecek.`,
                    `${upcomingCardsCount > 0 ? upcomingCardsCount : (queueStats.learningCount > 0 ? queueStats.learningCount : 1)} ${(upcomingCardsCount || queueStats.learningCount) === 1 ? 'card' : 'cards'} will appear when time is up.`,
                )}
                {l(' İstersen beklemeden devam edebilirsin.', ' You can also continue without waiting.')}
            </Text>
            <Button
                style={styles.primaryActionBtn}
                label={l('Beklemeden çalış', 'Study Now')}
                onPress={handleStudyAhead}
                accessibilityLabel={l('Bekleme süresini atla ve hemen çalış', 'Skip the wait and study now')}
                accessibilityHint={l('Zamanlayıcıyı beklemeden öğrenme kartlarını şimdi çalışır', 'Studies queued learning cards now without waiting for the timer')}
            />
            {/* Anki's congrats page keeps these while a learning card is waiting too. */}
            {finishedDeckActions}
            <Button
                variant="secondary"
                style={styles.secondaryActionBtn}
                icon={<GearGlyph color={colors.textSecondary} size={16} />}
                label={l('Bekleme ayarları', 'Learn-ahead settings')}
                onPress={() => router.push('/settings')}
                accessibilityLabel={l('Ayarları aç', 'Open settings')}
            />
            {trialPurchaseAction}
            <Text style={styles.emptySub}>
                {l('Bugün tüm destelerde', 'You gave')} <Text style={{ fontWeight: '600' }}>{sessionStats.reviewed}</Text> {l('cevap verdin.', sessionStats.reviewed === 1 ? 'answer today across all decks.' : 'answers today across all decks.')}
            </Text>
        </View>
                    ) : restKind === 'filteredEmpty' ? (
        <EmptyState
            title={l('Filtreli deste boş', 'This Filtered Deck Is Empty')}
            body={l(
                'Kartlar ait oldukları destelere döndü. Deste, kayıtlı filtre kurallarıyla yeniden oluşturulabilir.',
                'Its cards are back in their home decks. Rebuild it to gather cards again with its saved filter rules.',
            )}
            action={(
                <View style={styles.emptyActions}>
                    <Button
                        style={styles.emptyActionWidth}
                        label={l('Yeniden oluştur', 'Rebuild')}
                        onPress={handleRebuildFilteredDeck}
                        accessibilityLabel={l('Filtreli desteyi yeniden oluştur', 'Rebuild the filtered deck')}
                    />
                    <Button
                        variant="secondary"
                        style={styles.emptyActionWidth}
                        label={l('Destelere dön', 'Back to Decks')}
                        onPress={handleReturnToDecks}
                        accessibilityLabel={l('Destelere dön', 'Back to decks')}
                    />
                </View>
            )}
        />
                    ) : restKind === 'missingDeck' ? (
        // A shortcut or a link outlives the deck it names.
        <EmptyState
            title={l('Deste bulunamadı', 'Deck not found')}
            body={l(
                `“${reviewerDeckTitle}” silinmiş ya da adı değiştirilmiş olabilir.`,
                `“${reviewerDeckTitle}” may have been deleted or renamed.`,
            )}
            action={(
                <View style={styles.emptyActions}>
                    <Button
                        style={styles.emptyActionWidth}
                        label={l('Destelere dön', 'Back to Decks')}
                        onPress={handleReturnToDecks}
                        accessibilityLabel={l('Destelere dön', 'Back to decks')}
                    />
                </View>
            )}
        />
                    ) : restKind === 'emptyDeck' ? (
        <EmptyState
            title={l('Bu Deste Henüz Boş', 'This Deck is Empty')}
            body={selectedDeckName
                ? l(
                    `“${reviewerDeckTitle}” destesinde henüz kart bulunmuyor. Yeni kart ekleyerek çalışmaya başlayabilirsin.`,
                    `There are no cards in “${reviewerDeckTitle}” yet. Add cards to start studying.`,
                )
                : l('Bu kapsamda henüz kart bulunmuyor.', 'There are no cards in this scope yet.')}
            action={(
                <View style={styles.emptyActions}>
                    <Button
                        style={styles.emptyActionWidth}
                        label={l('Kart Ekle', 'Add Card')}
                        onPress={handleAddNote}
                        accessibilityLabel={l('Yeni kart ekle', 'Add new card')}
                    />
                    {emptyDeckCatalogOffer}
                    <Button
                        variant="secondary"
                        style={styles.emptyActionWidth}
                        label={l('Destelere dön', 'Back to Decks')}
                        onPress={handleReturnToDecks}
                        accessibilityLabel={l('Destelere dön', 'Back to decks')}
                    />
                    {trialPurchaseAction}
                </View>
            )}
        />
                    ) : (
        <View style={styles.emptyState}>
            <Mascot pose="approve" style={styles.emptyMascot} />
            <Text style={styles.emptyTitle}>{l('Bugünlük bitti', 'All Done for Today')}</Text>
            {countdown && upcomingCardsCount > 0 ? (
                <Text style={styles.countdownText}>{countdown}</Text>
            ) : null}
            <Text style={styles.emptyDesc}>
                {selectedDeckName
                    ? l(
                        `“${reviewerDeckTitle}” destesi için bugünlük tüm kartlar tamamlandı.`,
                        `All cards in “${reviewerDeckTitle}” are complete for today.`,
                    )
                    : selectedTopic
                        ? l(
                            `“${selectedTopic}” konusu için bugünlük tüm kartlar tamamlandı.`,
                            `All cards in the “${selectedTopic}” topic are complete for today.`,
                        )
                        : selectedSubject
                            ? l(
                                `“${findSubject(selectedSubject)?.name ?? selectedSubject}” dersi için bugünlük tüm kartlar tamamlandı.`,
                                `All cards in the “${findSubject(selectedSubject)?.name ?? selectedSubject}” subject are complete for today.`,
                            )
                            : l('Tüm dersler için bugünlük tüm kartlar tamamlandı.', 'All cards across all subjects are complete for today.')}
            </Text>
            {heldBackReviewCount > 0 ? (
                <Text style={styles.emptyInfo}>
                    {l(
                        `Günlük tekrar limiti doldu — ${heldBackReviewCount} tekrar kartı süre dolunca gösterilecek. Devam etmek istersen limiti Deste Seçenekleri’nden artırabilirsin.`,
                        `Today's review limit was reached — ${heldBackReviewCount} review cards will appear when time is up. To continue, increase the limit in Deck Options.`,
                    )}
                </Text>
            ) : upcomingCardsCount > 0 ? (
                <Text style={styles.emptyInfo}>
                    {l(
                        `${upcomingCardsCount} kart süre dolunca gösterilecek.`,
                        `${upcomingCardsCount} ${upcomingCardsCount === 1 ? 'card' : 'cards'} will appear when time is up.`,
                    )}
                </Text>
            ) : null}
            {nextDeckAction}
            {heldBackReviewCount > 0 && (
                <Button
                    variant="secondary"
                    style={styles.secondaryActionBtn}
                    icon={<GearGlyph color={colors.textSecondary} size={16} />}
                    label={l('Tekrar limitini artır', 'Increase Review Limit')}
                    onPress={() => router.push(`/deck-options?deckId=${targetDeckId}&focus=reviewLimit&scope=deck` as any)}
                    accessibilityLabel={l('Deste seçeneklerinden tekrar limitini artır', 'Increase review limit in deck options')}
                />
            )}
            {finishedDeckActions}
            <Button
                variant="secondary"
                style={styles.secondaryActionBtn}
                label={l('Destelere dön', 'Back to Decks')}
                onPress={handleReturnToDecks}
                accessibilityLabel={l('Destelere dön', 'Back to decks')}
            />
            <Text style={styles.emptySub}>
                {l('Bugün tüm destelerde', 'You gave')} <Text style={{ fontWeight: '600' }}>{sessionStats.reviewed}</Text> {l('cevap verdin.', sessionStats.reviewed === 1 ? 'answer today across all decks.' : 'answers today across all decks.')}
            </Text>
            {trialPurchaseAction}
        </View>
        )
    );
}
