import type { ColorScheme } from '../../constants/theme';
import { editorContentSecurityPolicy } from '../../lib/cardContentSecurity';
import { editorFieldFontFamily } from '../../lib/editorFieldStyle';
import type { EmbeddedWebViewScrollMode } from '../../lib/embeddedWebViewScroll';
import { prepareEditorContent } from '../../lib/richTextEditorContent';
import {
    RICH_TEXT_EDITOR_CONFIG_ID,
    RICH_TEXT_EDITOR_SCRIPT,
    richTextEditorConfigJson,
} from '../../lib/richTextEditorScript';

function safeJsValue(value: string): string {
    return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

export function createEditorNonce(): string {
    const bytes = new Uint8Array(16);
    globalThis.crypto?.getRandomValues?.(bytes);
    if (bytes.some(Boolean)) return Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('');
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}

/** The page one note field is edited in: its text, its look and the script that drives it. */
export function editorDocument(
    value: string,
    placeholder: string,
    colors: ColorScheme,
    fontSize: number,
    capitalizeSentences: boolean,
    minHeight: number,
    pasteClipboardImagesAsPng: boolean,
    nonce: string,
    scrollMode: EmbeddedWebViewScrollMode,
    editable: boolean = true,
    fontFamily?: string,
    rtl: boolean = false,
    /** Web only: the app page's origin, which the document's script answers to. */
    hostOrigin?: string,
    pictureOptionsLabel?: string,
): string {
    const policy = editorContentSecurityPolicy(nonce);
    const prepared = prepareEditorContent(value);
    const fieldFontFamily = editorFieldFontFamily(fontFamily);
    return `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<meta http-equiv="Content-Security-Policy" content="${policy}" />
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: ${colors.bgCard}; color: ${colors.textPrimary}; overflow: ${scrollMode === 'contained' ? 'auto' : 'hidden'}; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  #editor {
    min-height: ${Math.max(48, minHeight - 2)}px;
    padding: 8px 2px;
    outline: none;
    font-size: ${fontSize}px;
    ${fieldFontFamily ? `font-family: ${fieldFontFamily};` : ''}
    ${rtl ? 'text-align: right;' : ''}
    line-height: 1.45;
    overflow-wrap: anywhere;
    -webkit-user-select: text;
    user-select: text;
    -webkit-touch-callout: default;
  }
  #editor:empty::before { content: attr(data-placeholder); color: ${colors.textMuted}; pointer-events: none; }
  #editor img, #editor video { max-width: 100%; height: auto; }
  #editor audio { max-width: 100%; vertical-align: middle; }
  .tus-audio-wrap { display: inline-flex; align-items: center; gap: 8px; max-width: 100%; margin: 4px 0; vertical-align: middle; }
  .tus-audio-wrap audio { max-width: calc(100% - 68px); }
  .tus-audio-speed-btn { display: inline-flex; align-items: center; justify-content: center; padding: 3px 8px; font-size: 12px; font-weight: 600; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: ${colors.accent}; background: rgba(0, 0, 0, 0.06); border: 1px solid ${colors.border}; border-radius: 12px; cursor: pointer; user-select: none; -webkit-user-select: none; white-space: nowrap; line-height: 1.3; }
  .tus-audio-speed-btn:active { opacity: 0.7; }
  #editor img { -webkit-touch-callout: none; }
  #tus-picture-tools { position: absolute; display: none; border: 2px solid ${colors.accent}; border-radius: 4px; pointer-events: none; }
  #tus-picture-tools button { position: absolute; top: 4px; right: 4px; width: 36px; height: 36px; max-width: 100%; max-height: 100%; display: flex; align-items: center; justify-content: center; padding: 0; color: ${colors.textPrimary}; background: ${colors.bgCard}; border: 1px solid ${colors.border}; border-radius: 8px; cursor: pointer; pointer-events: auto; }
  #editor hr { border: 0; border-top: 1px solid ${colors.border}; margin: 10px 0; }
  #editor ul, #editor ol { padding-left: 24px; }
</style>
</head>
<body>
  <div id="editor" dir="${rtl ? 'rtl' : 'auto'}" contenteditable="${editable ? 'true' : 'false'}" autocapitalize="${capitalizeSentences ? 'sentences' : 'none'}" spellcheck="true" data-placeholder=${safeJsValue(placeholder)}></div>
  <script type="application/json" id="${RICH_TEXT_EDITOR_CONFIG_ID}">${richTextEditorConfigJson({
    html: prepared.html,
    preserved: prepared.preserved,
    minHeight,
    editable,
    pasteImagesAsPng: pasteClipboardImagesAsPng,
    pictureOptionsLabel,
    hostOrigin,
  })}</script>
  <script nonce="${nonce}">${RICH_TEXT_EDITOR_SCRIPT}</script>
</body>
</html>`;
}
