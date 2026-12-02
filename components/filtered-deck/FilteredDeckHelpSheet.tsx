import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Spacing, useThemeColors, type ColorScheme } from '../../constants/theme';
import { useHelpHandoff } from '../../hooks/useHelpHandoff';
import { CONTEXTUAL_HELP_TARGETS } from '../../lib/helpSearch';
import { Text } from '../AppText';
import { useI18n } from '../../hooks/useI18n';
import { SheetScrollView } from '../SwipeDismissSheet';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Feedback';
import { AppSheet } from '../ui/Sheet';
import { Type } from '../ui/tokens';

/** The filtered deck form's ? help, a bottom sheet over the form whose steps scroll. */
export default function FilteredDeckHelpSheet({ visible, onClose, onNavigate }: {
    visible: boolean;
    onClose: () => void;
    onNavigate?: (href: string) => void;
}) {
    const { l } = useI18n();
    const colors = useThemeColors();
    const helpLink = useHelpHandoff(visible, onClose, CONTEXTUAL_HELP_TARGETS.filteredDeck, onNavigate);
    const styles = useMemo(() => createStyles(colors), [colors]);
    return (
        <AppSheet
            visible={visible}
            onDismiss={helpLink.onDismiss}
            onClose={onClose}
            title={l('Filtrelenmiş deste nasıl çalışır?', 'How does a filtered deck work?')}
        >
            <SheetScrollView style={styles.scroll} contentContainerStyle={styles.content}>
                <Text style={styles.lead}>
                    {l(
                        'Filtrelenmiş deste, normal günlük sınırların dışında, seçilen kartlarla geçici bir çalışma oturumu oluşturmaktadır.',
                        'A filtered deck creates a temporary study session with specific cards outside the normal daily limits.',
                    )}
                </Text>
                <HelpStep
                    number="1"
                    title={l('Kartların seçimi', 'Choose the cards')}
                    body={l(
                        'Arama alanında Kartlarım ile aynı sorgu dili kullanılmaktadır; deste, etiket ve kart durumu aynı sorguda birlikte yazılabilmektedir. Örnek: deck:"TUS Kartları" is:due -is:suspended',
                        'Search uses the same query language as Browse. You can combine deck, tag, and card-state terms. Example: deck:"TUS Kartları" is:due -is:suspended',
                    )}
                    styles={styles}
                />
                <HelpStep
                    number="2"
                    title={l('Limit ve sıra', 'Set the limit and order')}
                    body={l(
                        'Limit, desteye alınacak en yüksek kart sayısıdır. Seçim sırası hem hangi kartların limite gireceğini hem de kartların çalışma sırasını belirlemektedir.',
                        'The limit is the maximum number of cards gathered. The selected order controls both which cards fit the limit and their study order.',
                    )}
                    styles={styles}
                />
                <HelpStep
                    number="3"
                    title={l('İsteğe bağlı ikinci filtre', 'Optionally add a second filter')}
                    body={l(
                        'İkinci filtre, ayrı arama, limit ve sıralamaya sahip iki kart grubunu tek destede birleştirmektedir; örneğin vadesi gelmiş kartlar az sayıda yeni kartla birlikte çalışılabilmektedir.',
                        'Combine two groups with separate searches, limits, and orders; for example, due cards plus a small number of new cards.',
                    )}
                    styles={styles}
                />
                <HelpStep
                    number="4"
                    title={l('Zamanlama', 'Choose scheduling behavior')}
                    body={l(
                        '“Kartları yeniden zamanla” açıkken verilen yanıtlar kartın zamanlamasını güncellemektedir. Kapalıyken deste önizleme modunda çalışmakta ve kartlar önceki zamanlamalarıyla ana destelerine dönmektedir.',
                        'With rescheduling on, your answers update each card’s schedule. With it off, the deck acts as a preview and cards return home with their prior schedule.',
                    )}
                    styles={styles}
                />
                <Notice tone="info" title={l('Dikkat edilecek noktalar', 'Good to know')}>
                    {l(
                        'Askıya alınmış, gömülmüş veya başka bir filtrelenmiş destede bulunan kartlar desteye alınamamaktadır. Kartlar silinmemekte ve ana desteleriyle bağlantılarını korumaktadır. Deste yeniden oluşturulduğunda kartlar aynı ayarlarla yeniden toplanmaktadır.',
                        'Suspended, buried, or already-filtered cards cannot be gathered. Cards are never deleted and keep their home-deck link. Rebuild the deck to gather cards again with the same settings.',
                    )}
                </Notice>
            </SheetScrollView>
            <Button variant="plain" label={l('Daha fazla bilgi', 'Learn more')} onPress={helpLink.open} />
        </AppSheet>
    );
}

type HelpStyles = ReturnType<typeof createStyles>;

function HelpStep({ number, title, body, styles }: { number: string; title: string; body: string; styles: HelpStyles }) {
    return (
        <View style={styles.step}>
            <View style={styles.number}><Text style={styles.numberText}>{`${number}.`}</Text></View>
            <View style={styles.stepCopy}>
                <Text style={styles.stepTitle}>{title}</Text>
                <Text style={styles.stepBody}>{body}</Text>
            </View>
        </View>
    );
}

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
        scroll: { flexShrink: 1 },
        content: { gap: Spacing.lg, paddingBottom: Spacing.lg },
        lead: { ...Type.caption, lineHeight: 20, color: colors.textSecondary },
        step: { flexDirection: 'row', gap: Spacing.md },
        // The step number as a plain "1." in the margin, not a tinted disc.
        number: { width: 28, alignItems: 'flex-start' },
        numberText: { ...Type.caption, color: colors.textMuted, fontWeight: '600' },
        stepCopy: { flex: 1, gap: 3 },
        stepTitle: { ...Type.caption, fontWeight: '600', color: colors.textPrimary },
        stepBody: { ...Type.caption, lineHeight: 20, color: colors.textSecondary },
    });
}
