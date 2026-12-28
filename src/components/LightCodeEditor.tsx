import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { TOKEN_LIGHT_CLASS, tokenizeCode } from '../utils/codeSyntaxHighlighter';

interface LightCodeEditorProps {
  ariaLabel: string;
  value: string;
  onChange: (nextValue: string) => void;
  rows?: number;
  accentTone?: 'cpp' | 'python';
  showSymbolBar?: boolean;
  errorLines?: number[];
  warningLines?: number[];
  jumpToLine?: { line: number; seq: number } | null;
}

const CPP_QUICK_SYMBOLS: Array<{ label: string; insert: string; title: string }> = [
  { label: ';', insert: ';', title: 'Semicolon' },
  { label: '{', insert: '{', title: 'Opening brace' },
  { label: '}', insert: '}', title: 'Closing brace' },
  { label: '(', insert: '(', title: 'Opening parenthesis' },
  { label: ')', insert: ')', title: 'Closing parenthesis' },
  { label: '=', insert: ' = ', title: 'Equals' },
  { label: '"', insert: '"', title: 'Double quote' },
  { label: '//', insert: '// ', title: 'Comment' },
  { label: 'Tab', insert: '  ', title: 'Indent 2 spaces' },
];

const PYTHON_QUICK_SYMBOLS: Array<{ label: string; insert: string; title: string }> = [
  { label: ':', insert: ':', title: 'Colon' },
  { label: '(', insert: '(', title: 'Opening parenthesis' },
  { label: ')', insert: ')', title: 'Closing parenthesis' },
  { label: '=', insert: ' = ', title: 'Equals' },
  { label: '"', insert: '"', title: 'Double quote' },
  { label: '#', insert: '# ', title: 'Comment' },
  { label: 'Tab', insert: '    ', title: 'Indent 4 spaces' },
];

export const LightCodeEditor: React.FC<LightCodeEditorProps> = ({
  ariaLabel,
  value,
  onChange,
  rows = 15,
  accentTone = 'cpp',
  showSymbolBar = true,
  errorLines,
  warningLines,
  jumpToLine,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const preRef = useRef<HTMLPreElement | null>(null);
  const highlightLayerRef = useRef<HTMLDivElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  const lines = useMemo(() => value.split(/\r?\n/), [value]);
  const tokens = useMemo(() => tokenizeCode(value, accentTone), [value, accentTone]);
  const symbols = accentTone === 'python' ? PYTHON_QUICK_SYMBOLS : CPP_QUICK_SYMBOLS;

  const errorLineSet = useMemo(() => new Set(errorLines || []), [errorLines]);
  const warningLineSet = useMemo(() => new Set(warningLines || []), [warningLines]);

  const syncScroll = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (highlightLayerRef.current) {
      highlightLayerRef.current.scrollTop = ta.scrollTop;
    }
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(syncScroll);
    return () => window.cancelAnimationFrame(frame);
  }, [value, syncScroll]);

  useEffect(() => {
    if (!jumpToLine || !textareaRef.current) return;
    const ta = textareaRef.current;
    const targetLine = Math.max(1, Math.min(lines.length, jumpToLine.line));
    const computed = window.getComputedStyle(ta);
    const lineHeight = Number.parseFloat(computed.lineHeight) || 21.125;
    const targetTop = Math.max(0, (targetLine - 1) * lineHeight - ta.clientHeight * 0.35);

    let charOffset = 0;
    for (let i = 0; i < targetLine - 1; i++) {
      charOffset += lines[i].length + 1;
    }

    ta.focus();
    ta.setSelectionRange(charOffset, charOffset + (lines[targetLine - 1]?.length ?? 0));
    ta.scrollTop = targetTop;
    syncScroll();
  }, [jumpToLine, lines, syncScroll]);

  const handleInsertSymbol = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(value + snippet);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? start;
    const next = value.slice(0, start) + snippet + value.slice(end);
    onChange(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const cursor = start + snippet.length;
      el.setSelectionRange(cursor, cursor);
      syncScroll();
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      handleInsertSymbol(accentTone === 'python' ? '    ' : '  ');
    }
  };

  const editorHeightClass = rows >= 16 ? 'h-80 sm:h-[400px]' : 'h-72 sm:h-[340px]';

  return (
    <div className="bg-white">
      {showSymbolBar && (
        <div
          className="bg-[#F8FAFC] border-b border-slate-200 px-3 py-1.5 flex items-center justify-between gap-2"
          aria-label="Quick coding symbols"
        >
          <div className="flex items-center gap-1.5 overflow-x-auto min-w-0">
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide shrink-0 mr-1">
              Keys
            </span>
            {symbols.map((sym) => (
              <button
                key={sym.label}
                type="button"
                title={sym.title}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleInsertSymbol(sym.insert)}
                className="px-2.5 py-1 text-xs font-mono font-bold text-[#1F2328] bg-white hover:bg-[#F0F9FF] hover:text-[#075985] border border-slate-300 rounded-md shadow-2xs transition-colors whitespace-nowrap shrink-0"
              >
                {sym.label}
              </button>
            ))}
          </div>

          <span className="hidden sm:inline text-[11px] font-medium text-slate-500 whitespace-nowrap shrink-0">
            {accentTone === 'python' ? 'MicroPython' : 'Arduino C++'}
          </span>
        </div>
      )}

      <div className={`relative flex items-stretch bg-white ${editorHeightClass}`}>
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-11 sm:w-12 h-full shrink-0 select-none bg-[#F8FAFC] border-r border-slate-200 py-3.5 text-right font-mono text-xs sm:text-[13px] leading-[1.625] tabular-nums text-slate-400 overflow-hidden"
        >
          {lines.map((_, idx) => {
            const lineNum = idx + 1;
            const isError = errorLineSet.has(lineNum);
            const isWarn = !isError && warningLineSet.has(lineNum);
            return (
              <div
                key={idx}
                className={
                  isError
                    ? 'bg-rose-100 text-rose-800 font-bold border-l-2 border-rose-600 pr-2'
                    : isWarn
                      ? 'bg-amber-50 text-amber-800 font-semibold border-l-2 border-amber-500 pr-2'
                      : 'pr-2'
                }
              >
                {lineNum}
              </div>
            );
          })}
        </div>

        <div className="relative flex-1 min-w-0 h-full overflow-hidden bg-white">
          {/* Problem-line background tint layer synced with editor scroll */}
          {(errorLineSet.size > 0 || warningLineSet.size > 0) && (
            <div
              ref={highlightLayerRef}
              aria-hidden="true"
              className="absolute inset-0 m-0 pt-3.5 pb-12 font-mono text-xs sm:text-[13px] leading-[1.625] overflow-hidden pointer-events-none select-none"
            >
              {lines.map((_, idx) => {
                const lineNum = idx + 1;
                const isError = errorLineSet.has(lineNum);
                const isWarn = !isError && warningLineSet.has(lineNum);
                return (
                  <div
                    key={idx}
                    className={
                      isError
                        ? 'bg-rose-50/95 border-l-2 border-rose-500 w-full'
                        : isWarn
                          ? 'bg-amber-50/70 border-l-2 border-amber-400 w-full'
                          : 'w-full'
                    }
                  >
                    {'\u00a0'}
                  </div>
                );
              })}
            </div>
          )}

          <pre
            ref={preRef}
            aria-hidden="true"
            className="relative z-[1] m-0 pt-3.5 pl-3.5 pr-12 pb-12 font-mono text-xs sm:text-[13px] leading-[1.625] font-normal whitespace-pre overflow-hidden pointer-events-none select-none [font-variant-ligatures:none] h-full"
          >
            {tokens.map((tok, idx) => (
              <span key={idx} className={TOKEN_LIGHT_CLASS[tok.kind]}>
                {tok.text}
              </span>
            ))}
            {value.endsWith('\n') ? ' ' : ''}
          </pre>

          <textarea
            ref={textareaRef}
            aria-label={ariaLabel}
            value={value}
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
            onChange={(e) => {
              onChange(e.target.value);
              window.requestAnimationFrame(syncScroll);
            }}
            spellCheck={false}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            className="absolute inset-0 z-10 w-full h-full p-3.5 bg-transparent text-transparent caret-[#075985] selection:bg-sky-200/60 font-mono text-xs sm:text-[13px] leading-[1.625] font-normal whitespace-pre overflow-auto focus:outline-none resize-none block [font-variant-ligatures:none]"
          />
        </div>
      </div>
    </div>
  );
};
