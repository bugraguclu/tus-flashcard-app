/** How Kart Planı writes numbers, durations and dates. */
type Translate = (tr: string, en: string) => string;

const MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** The locative ending each month name takes: "13 Mart’ta", "3 Ekim’de". */
const LOCATIVE_TR = ['ta', 'ta', 'ta', 'da', 'ta', 'da', 'da', 'ta', 'de', 'de', 'da', 'ta'];

/** 9575 → "9.575" in Turkish, "9,575" in English; one decimal is kept when there is one. */
export function cardPlanInt(value: number, locale: string): string {
    const [whole, fraction] = String(Math.abs(value)).split('.');
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, locale === 'tr' ? '.' : ',');
    return `${value < 0 ? '-' : ''}${grouped}${fraction ? `${locale === 'tr' ? ',' : '.'}${fraction}` : ''}`;
}

/** 174 → "2 sa 54 dk". */
export function cardPlanDuration(minutes: number, l: Translate): string {
    const total = Math.max(0, Math.round(minutes));
    const hours = Math.floor(total / 60);
    const rest = total % 60;
    if (hours === 0) return l(`${rest} dk`, `${rest} min`);
    return rest === 0 ? l(`${hours} sa`, `${hours} h`) : l(`${hours} sa ${rest} dk`, `${hours} h ${rest} min`);
}

/** "2027-03-12" → "12 Mart 2027". */
export function cardPlanDate(ymd: string, locale: string): string {
    const [year, month, day] = ymd.split('-').map(Number);
    return locale === 'tr' ? `${day} ${MONTHS_TR[month - 1]} ${year}` : `${MONTHS_EN[month - 1]} ${day}, ${year}`;
}

/** "2027-03-12" → "12 Mart’ta" / "on March 12". */
export function cardPlanOnDate(ymd: string, locale: string): string {
    const [, month, day] = ymd.split('-').map(Number);
    return locale === 'tr' ? `${day} ${MONTHS_TR[month - 1]}’${LOCATIVE_TR[month - 1]}` : `on ${MONTHS_EN[month - 1]} ${day}`;
}

/** 0.9 → "0,90". */
export function cardPlanRetention(value: number, locale: string): string {
    return value.toFixed(2).replace('.', locale === 'tr' ? ',' : '.');
}
