/**
 * What an error may say once it is written to the error log (lib/errorLog.ts).
 *
 * An exception message can quote anything: JSON.parse repeats the text it choked on, SQLite repeats
 * the word near a syntax error, and some of the app's own errors name a deck. Looking for "private"
 * parts and removing them would miss the next message nobody thought of, so this works the other way
 * round: a word is kept only if it is on the fixed technical list below, and everything else becomes
 * "…". Such a list cannot spell a card, a search, a name or a password. What is lost is made up for
 * by the stack, whose frames are code: they name the place, not the data.
 */

export const MAX_MESSAGE_LENGTH = 300;
export const MAX_STACK_FRAMES = 12;

/** A longer message is cut before it is read, so a megabyte of quoted text costs nothing. */
const MAX_INPUT_LENGTH = 2_000;
const MAX_STACK_INPUT_LENGTH = 20_000;

/** Stands for one or more words that were left out. */
export const HIDDEN = '…';

const TECHNICAL_WORDS = new Set((
    // Grammar that error sentences are built from.
    'a an and any are as at be been before after but by can cannot could did do does for from has have if in '
    + 'inside into is it its more must no non not of on one only or out outside than that the then there this to '
    + 'too was were when while will with within without would you your called more fewer than during '
    + 'isn t s doesn don didn couldn wasn aren '
    // What went wrong.
    + 'abort aborted access allowed already argument arguments attempt attempted available bad blocked broken busy '
    + 'cancelled canceled changed check closed conflict constraint corrupt corrupted corruption crashed denied '
    + 'depth destroyed detached different disabled disk duplicate empty end ended eof error errors evaluating '
    + 'exceeded exception exhausted exist existing exists expected expired fail failed failure fatal finalized '
    + 'finalizing forbidden found full handled ignored illegal incompatible incomplete inconsistent initialized '
    + 'initialised input internal interrupted invalid invariant io large last leaked length limit limits locked '
    + 'long lost malformed match maximum mismatch missing near negative never null nil obsolete occurred offline '
    + 'open opened out overflow parse parsing pending permission permissions prepare prepared preparing quota range '
    + 'reached read reading readonly recursion refused rejected rejection released requested required resolve '
    + 'resolved retry returned running schema short size sourced stale started such state still stopped supported '
    + 'suspended syntax tag timed timeout token undefined unavailable uncaught unclosed unexpected unhandled '
    + 'uninitialized unique unknown unmounted unreachable unreadable unrecognized unresolved unsupported unterminated '
    + 'update used using valid violation wrong writable write writing written '
    // JavaScript, React and React Native.
    + 'animated api app array arraybuffer async asset await base64 bigint boolean boundary buffer bundle byte bytes '
    + 'cache call callback canvas child children class code column component components console const constructor '
    + 'context convert create created data date delete deleted dispatch document dom effect element elements event fetch fetching both '
    + 'export file files filter find foreach frame function functions get global handler height hermes hook hooks '
    + 'host id index instance integer iterable iterator js json key keys layout library line link listener load '
    + 'loaded loading log main map media memory message method minified mime mode modal module modules name native '
    + 'navigation navigator nested network node number object objects operation option options order params parent '
    + 'path pathname pop position process promise properties props property prototype proxy push query react reduce ref '
    + 'reference register registered release remove render rendered rendering request require resource response '
    + 'result root route router rows runtime screen script segments select selector server set setter slice sort '
    + 'source split splice stack start status stream string style super switch symbol target text then thread '
    + 'time timer trim try type types uri url uuid value values variable version view views visit wasm web '
    + 'webassembly webview width window worker zero '
    // SQLite, storage, files and media.
    + 'alter begin blob busy commit database databases db foreign from fts fts4 fts5 image index insert into join '
    + 'journal migration pragma primary rollback row rowid rowids savepoint sql sqlite statement statements storage '
    + 'table tables temp transaction trigger unicase vacuum virtual where zip zstd audio backup directory download '
    + 'upload package player recorder recording share sound '
    // The collection's own table and column names, and the app's parts.
    + 'account cards card catalog col collection config configs deck decks device docs due factor fields flags flds '
    + 'fsrs graves guid interval ivl lapses manifest mid mod mtimes nid note notes notetypes odid odue plan plans '
    + 'queue reps review revlog scheduler scheduling sched session sessions settings sfld sign startup stopwatch '
    + 'study sync template templates usn '
    // The Turkish words the app's own errors are written with.
    + 'açılamadı başarısız başlatılamadı beklenenden bulunamadı büyük çok çıktı farklı geçersiz hata hatalı '
    + 'kaydedilemedi listesi medya okunamadı oluşturulamadı silinemedi veri veritabanı verisi yazılamadı'
).split(/\s+/));

/** `cardId`, `cards_fts`, `ERR_FILE_READ`: kept only when every part of the name is on the list. */
function isTechnicalWord(word: string): boolean {
    if (TECHNICAL_WORDS.has(word.toLowerCase())) return true;
    const parts = word
        .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
        .replace(/([A-Z])([A-Z][a-z])/g, '$1_$2')
        .split(/[_$]+/)
        .filter(Boolean);
    return parts.length > 1 && parts.every((part) => TECHNICAL_WORDS.has(part.toLowerCase()) || part.toLowerCase() === 'err');
}

/** The pieces a message is read as, in the order they are tried. */
const PIECES = new RegExp([
    String.raw`(?<url>[a-z][a-z0-9+.-]*:\/\/[^\s"'<>)]+)`,
    String.raw`(?<email>[^\s@"'<>()]+@[^\s@"'<>()]+)`,
    String.raw`(?<path>(?<![\p{L}\p{N}])(?:~|[a-z]:)?[\/\\][^\s"'<>)]+)`,
    String.raw`(?<quoted>"[^"]*"|“[^”]*”|«[^»]*»|(?<![\p{L}\p{N}])'[^']*'|‘[^’]*’|\x60[^\x60]*\x60)`,
    String.raw`(?<number>\p{N}(?:[\p{N}\s.()\-]*\p{N})?(?![\p{L}\p{M}\p{N}_]))`,
    String.raw`(?<word>[\p{L}\p{M}\p{N}_$]+)`,
    String.raw`(?<other>[^])`,
].join('|'), 'giu');

/** A phone number or an id is longer than this; a line, a size or an error number is not. */
const MAX_NUMBER_DIGITS = 6;

/** The text of an exception with everything but technical words, short numbers and punctuation taken out. */
export function redactErrorText(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    const kept = raw.slice(0, MAX_INPUT_LENGTH).replace(PIECES, (...args) => {
        const groups = args[args.length - 1] as Record<string, string | undefined>;
        if (groups.url !== undefined) return /^file:/i.test(groups.url) ? '<path>' : '<url>';
        if (groups.email !== undefined) return '<email>';
        if (groups.path !== undefined) return '<path>';
        if (groups.quoted !== undefined) {
            const inner = groups.quoted.slice(1, -1);
            const technical = inner.length <= 60 && /^[\w$]+(?:\.[\w$]+)*$/.test(inner) && inner.split('.').every(isTechnicalWord);
            return technical ? `'${inner}'` : `'${HIDDEN}'`;
        }
        if (groups.number !== undefined) {
            return /^\d+(?:\.\d+)*$/.test(groups.number) && groups.number.replace(/\D/g, '').length <= MAX_NUMBER_DIGITS
                ? groups.number
                : '<number>';
        }
        if (groups.word !== undefined) return isTechnicalWord(groups.word) ? groups.word : HIDDEN;
        const other = groups.other ?? '';
        if (/\s/.test(other)) return ' ';
        return /[!-/:-@[-`{-~]/.test(other) ? other : '';
    });
    const text = kept
        .replace(/…(?:[\s,.;:()/\\'"-]*…)+/g, HIDDEN)
        .replace(/ {2,}/g, ' ')
        .trim();
    return text.length > MAX_MESSAGE_LENGTH ? `${text.slice(0, MAX_MESSAGE_LENGTH - 1)}${HIDDEN}` : text;
}

const CODE_FILE = /^[\w.$-]{1,100}\.(?:jsbundle|bundle|hbc|[cm]?[jt]sx?)$/;
const FUNCTION_NAME = /^(?:(?:new|async|get|set) )?[\w$.<>]{1,80}(?: \[as [\w$.]{1,60}\])?$/;

/** The file's own name: folders carry the account name, and an address carries its query. */
function codeFile(location: string): string | null {
    if (location === 'native') return location;
    const file = location.replace(/\/\/&.*$/, '').replace(/[?#].*$/, '').split(/[/\\]/).pop() ?? '';
    return CODE_FILE.test(file) ? file : null;
}

function stackFrame(line: string, components: boolean): string | null {
    const text = line.trim();
    if (!text || text.length > 1_000) return null;
    // Hermes and V8: "at name (file:line:col)", or without a name "at file:line:col".
    // Safari and Firefox: "name@file:line:col".
    const match = /^at (?:(.*?) )?\((?:address at )?(.+?)(?::(\d+))?(?::(\d+))?\)$/.exec(text)
        ?? /^at (?:async )?()(?:address at )?(.+?):(\d+)(?::(\d+))?$/.exec(text)
        ?? /^([^@]*)@(.+?):(\d+)(?::(\d+))?$/.exec(text);
    if (match) {
        const [, name = '', location, lineNumber, column] = match;
        const file = codeFile(location);
        if (!file || (!lineNumber && file !== 'native')) return null;
        const place = [file, lineNumber, column].filter(Boolean).join(':');
        return FUNCTION_NAME.test(name) ? `${name} (${place})` : place;
    }
    // React's component stack where it has no source position: "in Name (at …)" or "in Name". Never
    // read in an error's own stack, whose message may hold a line of card text that starts with "in".
    if (!components) return null;
    const component = /^in ([A-Z][\w$.]{0,79})(?: \(.*\))?$/.exec(text);
    return component ? component[1] : null;
}

function framesOf(raw: unknown, components: boolean): string[] {
    if (typeof raw !== 'string') return [];
    const frames: string[] = [];
    for (const line of raw.slice(0, MAX_STACK_INPUT_LENGTH).split('\n')) {
        const frame = stackFrame(line, components);
        if (frame) frames.push(frame);
        if (frames.length === MAX_STACK_FRAMES) break;
    }
    return frames;
}

/** The names in React's component stack, without folders or addresses. */
export function redactComponentStack(raw: unknown): string[] {
    return framesOf(raw, true);
}

/** The code frames of a thrown value, without the message that heads its stack. */
function errorFrames(value: unknown): string[] {
    const stack = property(value, 'stack');
    const message = property(value, 'message');
    if (typeof stack !== 'string' || typeof message !== 'string' || !message) return framesOf(stack, false);
    // Taken out whole: a message of several lines may hold one that looks like a frame.
    const at = stack.indexOf(message);
    return framesOf(at < 0 ? stack : stack.slice(at + message.length), false);
}

export interface ErrorDescription {
    name: string;
    message: string;
    stack: string[];
}

/** Reads a property of anything that was thrown; a getter or a proxy may itself throw. */
function property(value: unknown, key: string): unknown {
    try {
        return value !== null && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined;
    } catch {
        return undefined;
    }
}

function errorName(value: unknown): string {
    const name = property(value, 'name');
    return typeof name === 'string' && /^[A-Za-z]{0,60}(?:Error|Exception)$/.test(name) ? name : 'Error';
}

function ownMessage(value: unknown): string {
    const code = property(value, 'code');
    const shownCode = typeof code === 'string' && /^[A-Z][A-Z0-9_]{1,59}$/.test(code) ? `[${code}] ` : '';
    return shownCode + redactErrorText(typeof value === 'string' ? value : property(value, 'message'));
}

/** Everything the log may know about a thrown value, with one level of its cause. */
export function describeError(value: unknown): ErrorDescription {
    const cause = property(value, 'cause');
    const message = [
        ownMessage(value),
        cause !== undefined && cause !== null ? `(cause: ${errorName(cause)}: ${ownMessage(cause)})` : '',
    ].filter(Boolean).join(' ');
    const stack = errorFrames(value);
    return {
        name: errorName(value),
        message: message.slice(0, MAX_MESSAGE_LENGTH),
        stack: stack.length > 0 ? stack : errorFrames(cause),
    };
}
