'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Icon, type IconName } from './Icon';

type Props = {
  id: string;
  name: string;
  initialHtml?: string;
  placeholder?: string;
  maxText: number;
  invalid?: boolean;
  describedBy?: string;
  labelledBy: string;
  onTextLengthChange?: (length: number) => void;
  onHtmlChange?: (html: string) => void;
};

type Command = { cmd: string; icon: IconName; label: string; shortcut?: string };

const INLINE: Command[] = [
  { cmd: 'bold', icon: 'bold', label: 'Tebal', shortcut: 'Ctrl+B' },
  { cmd: 'italic', icon: 'italic', label: 'Miring', shortcut: 'Ctrl+I' },
  { cmd: 'underline', icon: 'underline', label: 'Garis bawah', shortcut: 'Ctrl+U' },
  { cmd: 'strikeThrough', icon: 'strike', label: 'Coret' },
];

const LISTS: Command[] = [
  { cmd: 'insertUnorderedList', icon: 'list', label: 'Daftar berbutir' },
  { cmd: 'insertOrderedList', icon: 'listOrdered', label: 'Daftar bernomor' },
];

const BLOCKS = [
  { value: 'p', label: 'Paragraf' },
  { value: 'h2', label: 'Judul 2' },
  { value: 'h3', label: 'Judul 3' },
] as const;

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);
}

/**
 * A small rich-text editor built on contentEditable and the browser's editing commands, with a
 * DaisyUI toolbar. It writes HTML into a hidden field; the API rebuilds that HTML with a strict
 * allowlist, so the editor only has to produce sensible markup, not safe markup.
 */
export function RichTextEditor({ id, name, initialHtml = '', placeholder, maxText, invalid, describedBy, labelledBy, onTextLengthChange, onHtmlChange }: Props) {
  const editor = useRef<HTMLDivElement>(null);
  const linkDialog = useRef<HTMLDialogElement>(null);
  const savedRange = useRef<Range | null>(null);
  const [html, setHtml] = useState(initialHtml);
  const [textLength, setTextLength] = useState(0);
  const [active, setActive] = useState<Record<string, boolean>>({});
  const [block, setBlock] = useState('p');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);

  const reported = useRef(initialHtml);

  const sync = useCallback(() => {
    const element = editor.current;
    if (!element) return;
    // innerText is empty while the editor is hidden, e.g. inside a modal that is still opening.
    const text = element.checkVisibility({ visibilityProperty: true }) ? element.innerText : element.textContent;
    const length = (text ?? '').replace(/\s+/g, ' ').trim().length;
    setHtml(element.innerHTML);
    setTextLength(length);
    onTextLengthChange?.(length);
    // Only real changes, so mounting or blurring the editor does not count as an edit.
    if (element.innerHTML !== reported.current) {
      reported.current = element.innerHTML;
      onHtmlChange?.(element.innerHTML);
    }
  }, [onTextLengthChange, onHtmlChange]);

  // Set the initial content once; React must not own the editable DOM after that.
  useEffect(() => {
    if (editor.current) {
      editor.current.innerHTML = initialHtml;
      reported.current = editor.current.innerHTML;
      document.execCommand('defaultParagraphSeparator', false, 'p');
      sync();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial content only
  }, []);

  // Reflect the formatting at the caret in the toolbar.
  useEffect(() => {
    function onSelectionChange() {
      const selection = document.getSelection();
      if (!selection || !editor.current || !editor.current.contains(selection.anchorNode)) return;
      const state: Record<string, boolean> = {};
      for (const command of [...INLINE, ...LISTS]) state[command.cmd] = document.queryCommandState(command.cmd);
      const value = String(document.queryCommandValue('formatBlock') || 'p').toLowerCase().replace(/[<>]/g, '');
      state.blockquote = value === 'blockquote';
      state.pre = value === 'pre';
      setActive(state);
      setBlock(['h2', 'h3'].includes(value) ? value : 'p');
    }
    document.addEventListener('selectionchange', onSelectionChange);
    return () => document.removeEventListener('selectionchange', onSelectionChange);
  }, []);

  function run(cmd: string, value?: string) {
    editor.current?.focus();
    document.execCommand(cmd, false, value);
    sync();
  }

  function toggleBlock(tag: 'blockquote' | 'pre') {
    run('formatBlock', active[tag] ? 'p' : tag);
  }

  function inlineCode() {
    const selection = document.getSelection();
    const text = selection?.toString() ?? '';
    if (!text) return;
    run('insertHTML', `<code>${escapeHtml(text)}</code>`);
  }

  function openLinkDialog() {
    const selection = document.getSelection();
    savedRange.current = selection && selection.rangeCount > 0 && editor.current?.contains(selection.anchorNode) ? selection.getRangeAt(0).cloneRange() : null;
    setLinkUrl('https://');
    setLinkError(null);
    linkDialog.current?.showModal();
  }

  function applyLink() {
    const url = linkUrl.trim();
    if (!/^(https?:\/\/\S+|mailto:\S+)$/i.test(url)) {
      setLinkError('Gunakan alamat yang diawali https:// atau mailto:');
      return;
    }
    linkDialog.current?.close();
    editor.current?.focus();
    const selection = document.getSelection();
    if (savedRange.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRange.current);
    }
    if (selection && !selection.isCollapsed) {
      run('createLink', url);
    } else {
      run('insertHTML', `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`);
    }
  }

  // Pasted content arrives as plain text, so styles from other sites never get in.
  function onPaste(event: React.ClipboardEvent<HTMLDivElement>) {
    event.preventDefault();
    const text = event.clipboardData.getData('text/plain');
    document.execCommand('insertText', false, text);
    sync();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openLinkDialog();
    }
  }

  const button = (pressed: boolean) => `btn btn-ghost btn-sm btn-square ${pressed ? 'bg-primary/10 text-primary' : 'text-ink'}`;
  const over = textLength > maxText;
  const empty = textLength === 0;

  return (
    <div className={`overflow-hidden rounded-box border bg-base-100 transition-colors focus-within:border-primary focus-within:shadow-[0_0_0_4px_rgb(22_19_236/0.12)] ${invalid || over ? 'border-error' : 'border-base-300'}`}>
      <div role="toolbar" aria-label="Format teks" aria-controls={id} className="flex flex-wrap items-center gap-1 border-b border-base-300 bg-base-200/60 px-2 py-1.5">
        <select
          aria-label="Gaya paragraf"
          className="select select-sm w-32 border-transparent bg-transparent font-medium"
          value={block}
          onChange={(event) => run('formatBlock', event.target.value)}
        >
          {BLOCKS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <span className="mx-1 h-5 w-px bg-base-300" aria-hidden="true" />
        {INLINE.map((command) => (
          <button key={command.cmd} type="button" className={button(Boolean(active[command.cmd]))} aria-label={command.label} aria-pressed={Boolean(active[command.cmd])} title={command.shortcut ? `${command.label} (${command.shortcut})` : command.label} onMouseDown={(event) => event.preventDefault()} onClick={() => run(command.cmd)}>
            <Icon name={command.icon} />
          </button>
        ))}
        <span className="mx-1 h-5 w-px bg-base-300" aria-hidden="true" />
        {LISTS.map((command) => (
          <button key={command.cmd} type="button" className={button(Boolean(active[command.cmd]))} aria-label={command.label} aria-pressed={Boolean(active[command.cmd])} title={command.label} onMouseDown={(event) => event.preventDefault()} onClick={() => run(command.cmd)}>
            <Icon name={command.icon} />
          </button>
        ))}
        <button type="button" className={button(Boolean(active.blockquote))} aria-label="Kutipan" aria-pressed={Boolean(active.blockquote)} title="Kutipan" onMouseDown={(event) => event.preventDefault()} onClick={() => toggleBlock('blockquote')}>
          <Icon name="quote" />
        </button>
        <button type="button" className={button(Boolean(active.pre))} aria-label="Blok kode" aria-pressed={Boolean(active.pre)} title="Blok kode" onMouseDown={(event) => event.preventDefault()} onClick={() => toggleBlock('pre')}>
          <Icon name="code" />
        </button>
        <button type="button" className={button(false)} aria-label="Kode dalam teks" title="Kode dalam teks" onMouseDown={(event) => event.preventDefault()} onClick={inlineCode}>
          <span className="text-xs font-bold">{'</>'}</span>
        </button>
        <button type="button" className={button(false)} aria-label="Tautan" title="Tautan (Ctrl+K)" onMouseDown={(event) => event.preventDefault()} onClick={openLinkDialog}>
          <Icon name="link" />
        </button>
        <span className="mx-1 h-5 w-px bg-base-300" aria-hidden="true" />
        <button type="button" className={button(false)} aria-label="Hapus format" title="Hapus format" onMouseDown={(event) => event.preventDefault()} onClick={() => { run('removeFormat'); run('unlink'); }}>
          <Icon name="eraser" />
        </button>
        <span className="ml-auto flex gap-1">
          <button type="button" className={button(false)} aria-label="Urungkan" title="Urungkan (Ctrl+Z)" onMouseDown={(event) => event.preventDefault()} onClick={() => run('undo')}>
            <Icon name="undo" />
          </button>
          <button type="button" className={button(false)} aria-label="Ulangi" title="Ulangi (Ctrl+Shift+Z)" onMouseDown={(event) => event.preventDefault()} onClick={() => run('redo')}>
            <Icon name="redo" />
          </button>
        </span>
      </div>

      <div className="relative">
        {empty && placeholder && <p className="pointer-events-none absolute left-4 top-3 text-muted/80" aria-hidden="true">{placeholder}</p>}
        <div
          ref={editor}
          id={id}
          role="textbox"
          aria-multiline="true"
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          aria-invalid={invalid || over || undefined}
          contentEditable
          suppressContentEditableWarning
          spellCheck
          onInput={sync}
          onBlur={sync}
          onPaste={onPaste}
          onKeyDown={onKeyDown}
          className="prose-warta min-h-72 px-4 py-3 text-base focus:outline-none"
        />
      </div>

      <div className="flex justify-end border-t border-base-300 px-3 py-1.5">
        <span className={`text-xs tabular-nums ${over ? 'font-semibold text-error' : 'text-muted'}`}>
          {textLength.toLocaleString('id-ID')}/{maxText.toLocaleString('id-ID')}
        </span>
      </div>

      <input type="hidden" name={name} value={html} />

      <dialog ref={linkDialog} className="modal" aria-labelledby={`${id}-link-title`}>
        <div className="modal-box space-y-4">
          <h3 id={`${id}-link-title`} className="text-lg font-bold">Sisipkan tautan</h3>
          <div className="fieldset">
            <label htmlFor={`${id}-link-url`} className="fieldset-legend">Alamat</label>
            <input
              id={`${id}-link-url`}
              type="url"
              value={linkUrl}
              onChange={(event) => {
                setLinkUrl(event.target.value);
                setLinkError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  applyLink();
                }
              }}
              className={`input h-11 w-full ${linkError ? 'input-error' : ''}`}
              aria-invalid={Boolean(linkError) || undefined}
              aria-describedby={linkError ? `${id}-link-error` : undefined}
            />
            {linkError && <p id={`${id}-link-error`} className="text-sm text-error">{linkError}</p>}
          </div>
          <div className="modal-action">
            <button type="button" className="btn btn-ghost" onClick={() => linkDialog.current?.close()}>Batal</button>
            <button type="button" className="btn btn-primary" onClick={applyLink}>Sisipkan</button>
          </div>
        </div>
        <button type="button" className="modal-backdrop" aria-label="Tutup" onClick={() => linkDialog.current?.close()} />
      </dialog>
    </div>
  );
}
