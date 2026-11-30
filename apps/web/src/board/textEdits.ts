import type { Card, DescriptionDocument } from '@board/shared';

export type TextField = 'title' | 'description';
export type TextVersion = { value: string; document?: DescriptionDocument | null };
export type TextEdit = TextVersion & {
  field: TextField;
  previous: string;
  previousDocument?: DescriptionDocument | null;
};

export function textVersion(card: Card, field: TextField): TextVersion {
  return { value: card[field], document: field === 'description' ? card.descriptionDocument : undefined };
}

export function previousText(edit: TextEdit): TextVersion {
  return { value: edit.previous, document: edit.previousDocument };
}

export function sameText(left: TextVersion, right: TextVersion) {
  return left.value === right.value && JSON.stringify(left.document ?? null) === JSON.stringify(right.document ?? null);
}

export function applyTextEdit(card: Card, edit: TextEdit): Card {
  if (sameText(textVersion(card, edit.field), edit)) return card;
  return edit.field === 'title' ? { ...card, title: edit.value }
    : { ...card, description: edit.value, descriptionDocument: edit.document ?? null };
}
