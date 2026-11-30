import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Pencil } from 'lucide-react';
import { descriptionDocumentSchema, descriptionFromText, descriptionText, type DescriptionDocument } from '@board/shared';
import { sameText, type TextVersion } from '../../board/textEdits';
import type { CardEditResult } from '../../board/useCardEdits';
import { DescriptionContent } from './DescriptionContent';
import styles from './Description.module.css';

const DescriptionEditor = lazy(() => import('./DescriptionEditor'));
type Draft = { initial: DescriptionDocument; previous: TextVersion };

export function RichDescription({ saved, disabled, onSave, onDiscard }: {
  saved: TextVersion;
  disabled: boolean;
  onSave: (next: TextVersion, previous: TextVersion) => Promise<CardEditResult>;
  onDiscard: (value: TextVersion) => void;
}) {
  const [draft, setDraft] = useState<Draft>();
  const [result, setResult] = useState<Exclude<CardEditResult, { status: 'saved' }>>();
  const [validation, setValidation] = useState('');
  const [saving, setSaving] = useState(false);
  const current = useRef<unknown>(undefined);
  const savingRef = useRef(false);
  const failedDraft = useRef<TextVersion | undefined>(undefined);
  const region = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const changed = Boolean(draft && !sameText(saved, draft.previous));

  useEffect(() => {
    if (!draft && restoreFocus.current) trigger.current?.focus({ preventScroll: true });
    restoreFocus.current = false;
  }, [draft]);

  function start() {
    const initial = saved.document ?? descriptionFromText(saved.value);
    current.current = initial;
    setDraft({ initial, previous: saved });
  }

  function close() {
    restoreFocus.current = region.current?.contains(document.activeElement) ?? false;
    setDraft(undefined);
    setResult(undefined);
    setValidation('');
    failedDraft.current = undefined;
  }

  function discard() {
    if (failedDraft.current) onDiscard(failedDraft.current);
    close();
  }

  async function save(previous: TextVersion) {
    if (!draft || savingRef.current || disabled) return;
    const parsed = descriptionDocumentSchema.safeParse(current.current);
    if (!parsed.success) {
      setValidation(parsed.error.issues[0]?.message === 'Use up to 2000 characters.'
        ? 'Use up to 2000 characters.' : 'The description has unsupported formatting or exceeds its size limit.');
      return;
    }
    const next = { value: descriptionText(parsed.data), document: parsed.data };
    if (!result && sameText(next, { value: next.value, document: draft.initial })) {
      close();
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setValidation('');
    try {
      const outcome = await onSave(next, previous);
      if (outcome.status === 'saved') close();
      else {
        if ((outcome.status === 'error' && outcome.offlineAvailable) || (outcome.status === 'conflict' && outcome.deleted)) {
          failedDraft.current = next;
        }
        setResult(outcome);
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  if (!draft) return (
    <>
      {(saved.value || disabled) && <DescriptionContent content={saved} />}
      {!disabled && (
        <button ref={trigger} type="button" className={styles.editButton}
          aria-label="Edit description" onClick={start}>
          <Pencil size={14} aria-hidden="true" /> {saved.value ? 'Edit description' : 'Add a description'}
        </button>
      )}
    </>
  );

  return (
    <div ref={region} className={styles.draft} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget) && !result) void save(draft.previous);
    }} onKeyDown={(event) => {
      if (event.nativeEvent.isComposing) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (!savingRef.current) discard();
      } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        if (!result) void save(draft.previous);
      }
    }}>
      <Suspense fallback={<p role="status">Loading editor…</p>}>
        <DescriptionEditor initial={draft.initial} disabled={saving || Boolean(result) || disabled}
          onChange={(value) => { current.current = value; setValidation(''); }} />
      </Suspense>
      {validation && <p className={styles.error} role="alert">{validation}</p>}
      {result && (
        <div className={styles.feedback}>
          <p role="alert">{changed ? 'The saved description changed while you were editing. Your draft is still here.'
            : result.status === 'error' ? result.message : 'The card changed while saving. Try saving your draft again.'}</p>
          {changed && <div>
            <strong>Current description</strong>
            <DescriptionContent content={saved} empty="Empty" />
          </div>}
        </div>
      )}
      <div className={styles.actions}>
        <button type="button" disabled={saving} onClick={discard}>
          {changed && result ? 'Keep current' : 'Cancel'}
        </button>
        <button type="button" disabled={saving || disabled} onClick={() => void save(result ? saved : draft.previous)}>
          {result ? changed ? 'Apply my draft' : 'Retry save' : 'Save description'}
        </button>
      </div>
    </div>
  );
}
