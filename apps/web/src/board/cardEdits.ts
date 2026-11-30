import type { Card, Priority } from '@board/shared';
import { applyTextEdit, type TextEdit } from './textEdits';

type ListField = 'tags' | 'assigneeIds';

export type CardEdit =
  | TextEdit
  | { field: 'priority'; value: Priority }
  | { field: 'columnId'; value: string }
  | { field: ListField; value: string; operation: 'add' | 'remove' };

export function applyCardEdit(card: Card, edit: CardEdit): Card {
  if ('previous' in edit) return applyTextEdit(card, edit);
  if ('operation' in edit) {
    const values = card[edit.field];
    const includesValue = values.includes(edit.value);
    if (includesValue === (edit.operation === 'add')) return card;
    const updated = edit.operation === 'add' ? [...values, edit.value] : values.filter((value) => value !== edit.value);
    return { ...card, [edit.field]: updated };
  }
  if (card[edit.field] === edit.value) return card;
  return { ...card, [edit.field]: edit.value };
}
