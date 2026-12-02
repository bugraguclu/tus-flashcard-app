import { StyleSheet, View } from 'react-native';
import { useHelpHandoff } from '../../hooks/useHelpHandoff';
import { CONTEXTUAL_HELP_TARGETS } from '../../lib/helpSearch';
import { Text } from '../AppText';
import { Spacing, useThemeColors, FontSize } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { SheetScrollView } from '../SwipeDismissSheet';
import { Button } from '../ui/Button';
import { AppSheet } from '../ui/Sheet';

/** Keep chart definitions available without repeating paragraphs throughout the page. */
export default function StatsHelpSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
    const colors = useThemeColors();
    const helpLink = useHelpHandoff(visible, onClose, CONTEXTUAL_HELP_TARGETS.stats);
    const { l } = useI18n();
    const sections = [
        [l('Deste ve dönem', 'Deck and period'), l(
            'Deste ve zaman aralığı ekranın üst kısmından seçilmektedir; seçilen desteye alt desteleri de dahil edilmektedir. Bugün, kart sayıları ve deste satırları seçilen dönemden etkilenmemektedir. Çalışma serisi ise dönemden ve seçilen desteden bağımsız olarak bütün koleksiyonu göstermektedir.',
            'Choose a deck and period at the top; a deck includes its subdecks. Today, the study streak, card counts and the deck rows do not depend on the period. The study streak always covers the whole collection.',
        )],
        [l('Gelecek vadeler', 'Future Due'), l(
            'Bu grafik, yeni kart öğrenilmediği ve hiçbir kartın unutulmadığı varsayımıyla beklenen tekrarları seçilen dönem kadar ileriye doğru göstermektedir. Gecikenlerle seçeneği vadesi geçmiş kartları da göstermektedir. Genç kartların aralığı 21 günden kısa, olgun kartlarınki 21 gün veya daha uzundur. Günlük yük, her gün ortalama kaç tekrar geleceğinin tahminidir.',
            'Expected reviews assuming no new cards are learned and none are forgotten; looks as far ahead as the selected period. With backlog also shows overdue cards. Young cards have intervals under 21 days, mature cards 21 days or more. Daily load estimates how many reviews come up per day.',
        )],
        [l('Tekrarlar', 'Reviews'), l(
            'Bu grafik, verilen cevapları veya cevaplara harcanan süreyi kart türüne göre göstermektedir; her sütun bir günü, haftayı, ayı veya yılı temsil etmektedir. Filtreli, filtrelenmiş destelerde ve özel çalışmada vadesinden önce tekrarlanan ya da önizlenen kartlara verilen cevaplardır. Günlük ortalama bütün günlere, Çalışılan günlerde değeri ise yalnızca çalışma yapılan günlere bölünerek hesaplanmaktadır.',
            'Shows the answers you gave, or the time spent on them, by card type, one bar per day, week, month or year. Filtered means answers in filtered decks and Custom Study to cards that were not yet due or were previewed. Daily average divides by every day; On days studied by the days you studied only.',
        )],
        [l('Saatlik dağılım', 'Hourly Breakdown'), l(
            'Bu grafik, cevap sayısını ve Tekrar dışındaki cevapların oranını saatlere göre göstermektedir. Oran çizgisi %0’dan değil, en düşük saatin biraz altından başlamaktadır. Bir saatin en başarılı saat sayılması için o saatte en az 10 cevap verilmiş olması ve bu sayının bütün cevapların en az %3’üne ulaşması gerekmektedir. Filtreli cevaplar hesaba katılmamaktadır.',
            'Answers by hour and the share that were not Again. The rate line starts just below the lowest hour, not at 0%. An hour needs at least 10 answers, and at least 3% of all answers, to be the strongest hour. Filtered answers are left out.',
        )],
        [l('Gerçek Hatırlama', 'True Retention'), l(
            'Bu tablo, bellek sınamalarının kaçının başarıyla geçildiğini göstermektedir: Tekrar yanıtı kaldı, Zor, İyi ve Kolay yanıtları geçti olarak sayılmaktadır. Genç, cevaplandığı andaki aralığı 21 günden kısa olan kartları; Olgun ise bu aralığı 21 gün veya daha uzun olan kartları kapsamaktadır. Yeni kartların ilk öğrenme adımları ve elle yapılan ertelemeler sayılmamaktadır. Bugün, dün ve son 7, 30 ve 365 gün çalışma günü sınırına göre hesaplanmakta ve seçilen dönemden etkilenmemektedir. Veri bulunmayan hücrede — işareti gösterilmektedir.',
            'Shows how many memory tests passed: Again counts as failed, Hard/Good/Easy as passed. Young cards had an interval under 21 days when answered; Mature cards 21 days or more. First learning steps of new cards and manual rescheduling are not counted. Today, yesterday and the last 7, 30 and 365 days follow the study-day rollover and ignore the period above. An empty cell shows —.',
        )],
        [l('Tekrar aralıkları', 'Review Intervals'), l(
            'Bu grafik, tekrar kartlarının şu anki aralıklarını göstermektedir. Seçilen dönemden uzun aralıklar grafikte gösterilmemekte, bu kartların sayısı grafiğin altına yazılmaktadır. Ortalama aralık ve En uzun aralık değerleri ise bütün tekrar kartları üzerinden hesaplanmaktadır.',
            'The current intervals of your review cards. The chart leaves out intervals longer than the period and gives their count beneath it; Average interval and Longest interval count every review card.',
        )],
        [l('Grafikleri kullanma', 'Using charts'), l(
            'Bir sütuna dokunulduğunda o sütunun ayrıntısı açılmakta, yeniden dokunulduğunda kapanmaktadır. Parmak yana kaydırılarak sütundan sütuna geçilebilmektedir. Eklenenler grafiğinde ise bir sütuna dokunulduğunda o günlerde eklenen kartlar Kartlarım’da açılmakta, ayrıntılar parmak sütunların üzerinde kaydırılarak görülmektedir.',
            'Tap a bar for details and again to dismiss, or slide sideways to move from bar to bar. On Added, tapping a bar opens the cards added then in the Card Browser; slide across it for details.',
        )],
    ];
    return (
        <AppSheet
            visible={visible}
            onDismiss={helpLink.onDismiss}
            onClose={onClose}
            title={l('İstatistikler hakkında', 'About statistics')}
        >
            <SheetScrollView style={styles.scroll} contentContainerStyle={styles.content}>
                {sections.map(([title, body]) => (
                    <View key={title} style={styles.section}>
                        <Text style={[styles.heading, { color: colors.textPrimary }]} accessibilityRole="header">{title}</Text>
                        <Text style={[styles.body, { color: colors.textPrimary }]}>{body}</Text>
                    </View>
                ))}
            </SheetScrollView>
            <Button variant="plain" label={l('Daha fazla bilgi', 'Learn more')} onPress={helpLink.open} />
        </AppSheet>
    );
}

const styles = StyleSheet.create({
    scroll: { flexShrink: 1 },
    content: { paddingTop: Spacing.xs, paddingBottom: Spacing.lg, gap: Spacing.xl },
    section: { gap: Spacing.s6 },
    heading: { fontSize: FontSize.md, fontWeight: '600' },
    body: { fontSize: FontSize.md, lineHeight: 22 },
});
