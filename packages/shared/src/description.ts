import { z } from 'zod';

export const descriptionTextLimit = 2000;

export function isDescriptionLink(value: string) {
  if (!/^https?:\/\//iu.test(value) || /[\s\\]/u.test(value)) return false;
  if (Array.from(value).some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) return false;
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && !url.username && !url.password;
  } catch {
    return false;
  }
}

const link = z.strictObject({
  type: z.literal('link'),
  attrs: z.strictObject({
    href: z.string().max(2048).refine(isDescriptionLink, 'Use an HTTP or HTTPS URL.'),
    target: z.string().max(128).nullable().optional(),
    rel: z.string().max(128).nullable().optional(),
    class: z.string().max(128).nullable().optional(),
    title: z.string().max(256).nullable().optional(),
  }).transform(({ href }) => ({ href })),
});
const mark = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('bold') }), z.strictObject({ type: z.literal('italic') }), link,
]);
const marks = z.array(mark).max(3).refine((value) => new Set(value.map(({ type }) => type)).size === value.length,
  'Use each formatting mark at most once.').optional();
const inline = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('text'), text: z.string().min(1).max(descriptionTextLimit), marks }),
  z.strictObject({ type: z.literal('hardBreak'), marks }),
]);
const paragraph = z.strictObject({ type: z.literal('paragraph'), content: z.array(inline).optional() });
const heading = z.strictObject({
  type: z.literal('heading'), attrs: z.strictObject({ level: z.union([z.literal(2), z.literal(3)]) }),
  content: z.array(inline).optional(),
});
const task = z.strictObject({
  type: z.literal('taskItem'), attrs: z.strictObject({ checked: z.boolean() }), content: z.array(paragraph).min(1),
});
const taskList = z.strictObject({ type: z.literal('taskList'), content: z.array(task).min(1) });

type Paragraph = z.infer<typeof paragraph>;
type Heading = z.infer<typeof heading>;
type TaskList = z.infer<typeof taskList>;
export type DescriptionListItem = { type: 'listItem'; content: [Paragraph, ...(Paragraph | Heading | TaskList | DescriptionList)[]] };
export type DescriptionList = { type: 'bulletList'; content: DescriptionListItem[] }
  | { type: 'orderedList'; attrs?: { start: number; type?: null }; content: DescriptionListItem[] };

const listItem: z.ZodType<DescriptionListItem> = z.strictObject({
  type: z.literal('listItem'),
  get content() {
    return z.tuple([paragraph], z.union([paragraph, heading, taskList, list]));
  },
});
const list: z.ZodType<DescriptionList> = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('bulletList'), content: z.array(listItem).min(1) }),
  z.strictObject({
    type: z.literal('orderedList'),
    attrs: z.strictObject({ start: z.number().int().min(1).max(9999), type: z.null().optional() }).optional(),
    content: z.array(listItem).min(1),
  }),
]);
const document = z.strictObject({
  type: z.literal('doc'),
  content: z.array(z.union([paragraph, heading, taskList, list])).min(1),
});

type DescriptionNode = z.infer<typeof document> | z.infer<typeof inline> | Paragraph | Heading | TaskList
  | z.infer<typeof task> | DescriptionList | DescriptionListItem;

function nodeText(node: DescriptionNode): string {
  if (node.type === 'text') return node.text;
  if (node.type === 'hardBreak') return '\n';
  const separator = node.type === 'paragraph' || node.type === 'heading' ? '' : '\n';
  return node.content?.map(nodeText).join(separator) ?? '';
}

function withinStructureLimit(input: unknown) {
  const queue = [{ input, depth: 0 }];
  for (let index = 0; index < queue.length; index++) {
    const { input, depth } = queue[index];
    if (depth > 12 || queue.length > 2500) return false;
    if (typeof input !== 'object' || input === null || !('content' in input) || !Array.isArray(input.content)) continue;
    if (queue.length + input.content.length > 2500) return false;
    for (const child of input.content) queue.push({ input: child, depth: depth + 1 });
  }
  return true;
}

export const descriptionDocumentSchema = z.unknown()
  .refine(withinStructureLimit, 'The description has too many blocks or nested levels.')
  .pipe(document)
  .refine((value) => nodeText(value).trim().length <= descriptionTextLimit, 'Use up to 2000 characters.')
  .refine((value) => new TextEncoder().encode(JSON.stringify(value)).length <= 48_000, 'The formatted description is too large.');

export type DescriptionDocument = z.infer<typeof descriptionDocumentSchema>;

export function descriptionText(value: DescriptionDocument) {
  return nodeText(value).trim();
}

export function descriptionFromText(value: string): DescriptionDocument {
  return {
    type: 'doc',
    content: value.split(/\r\n|\r|\n/u).map((line) => ({
      type: 'paragraph',
      ...(line ? { content: [{ type: 'text', text: line }] } : {}),
    })),
  };
}
