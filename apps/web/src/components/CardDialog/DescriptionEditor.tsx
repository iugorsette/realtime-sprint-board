import { useEffect, useState } from 'react';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import { Document } from '@tiptap/extension-document';
import { Paragraph } from '@tiptap/extension-paragraph';
import { Text } from '@tiptap/extension-text';
import { Heading } from '@tiptap/extension-heading';
import { HardBreak } from '@tiptap/extension-hard-break';
import { Bold } from '@tiptap/extension-bold';
import { Italic } from '@tiptap/extension-italic';
import { Link } from '@tiptap/extension-link';
import { BulletList, ListItem, ListKeymap, OrderedList, TaskItem, TaskList } from '@tiptap/extension-list';
import { Placeholder } from '@tiptap/extensions/placeholder';
import { UndoRedo } from '@tiptap/extensions/undo-redo';
import {
  Bold as BoldIcon, Heading2, Heading3, Italic as ItalicIcon, Link2, List, ListChecks, ListOrdered, Redo2, Undo2,
} from 'lucide-react';
import { isDescriptionLink, type DescriptionDocument } from '@board/shared';
import styles from './Description.module.css';

const extensions = [
  Document, Paragraph, Text, Heading.configure({ levels: [2, 3] }), HardBreak, Bold, Italic,
  Link.configure({ openOnClick: false, isAllowedUri: (url, context) => context.defaultValidate(url) && isDescriptionLink(url) }),
  BulletList, ListItem, ListKeymap, OrderedList, TaskList, TaskItem, UndoRedo,
  Placeholder.configure({ placeholder: 'Add a description', showOnlyCurrent: false }),
];
const controls = [
  { name: 'Heading 2', Icon: Heading2, active: (editor: Editor) => editor.isActive('heading', { level: 2 }), run: (editor: Editor) => editor.chain().focus().toggleHeading({ level: 2 }).run() },
  { name: 'Heading 3', Icon: Heading3, active: (editor: Editor) => editor.isActive('heading', { level: 3 }), run: (editor: Editor) => editor.chain().focus().toggleHeading({ level: 3 }).run() },
  { name: 'Bold', Icon: BoldIcon, active: (editor: Editor) => editor.isActive('bold'), run: (editor: Editor) => editor.chain().focus().toggleBold().run() },
  { name: 'Italic', Icon: ItalicIcon, active: (editor: Editor) => editor.isActive('italic'), run: (editor: Editor) => editor.chain().focus().toggleItalic().run() },
  { name: 'Bulleted list', Icon: List, active: (editor: Editor) => editor.isActive('bulletList'), run: (editor: Editor) => editor.chain().focus().toggleBulletList().run() },
  { name: 'Numbered list', Icon: ListOrdered, active: (editor: Editor) => editor.isActive('orderedList'), run: (editor: Editor) => editor.chain().focus().toggleOrderedList().run() },
  { name: 'Checklist', Icon: ListChecks, active: (editor: Editor) => editor.isActive('taskList'), run: (editor: Editor) => editor.chain().focus().toggleTaskList().run() },
];

export default function DescriptionEditor({ initial, disabled, onChange }: {
  initial: DescriptionDocument;
  disabled: boolean;
  onChange: (document: unknown) => void;
}) {
  const [link, setLink] = useState<string>();
  const editor = useEditor({
    extensions, content: initial, autofocus: 'end',
    editorProps: { attributes: { role: 'textbox', 'aria-label': 'Description', 'aria-multiline': 'true', class: styles.editable } },
    onUpdate: ({ editor }) => onChange(editor.getJSON()),
  });
  useEffect(() => { editor?.setEditable(!disabled, false); }, [editor, disabled]);
  const state = useEditorState({ editor, selector: ({ editor }) => editor && ({
    active: controls.map((control) => control.active(editor)), link: editor.isActive('link'),
    undo: editor.can().undo(), redo: editor.can().redo(),
  }) });
  if (!editor || !state) return null;

  function applyLink() {
    if (!editor || link === undefined || !isDescriptionLink(link.trim())) return;
    const href = link.trim();
    const chain = editor.chain().focus().extendMarkRange('link');
    if (editor.state.selection.empty && !editor.isActive('link')) {
      chain.insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run();
    } else chain.setLink({ href }).run();
    setLink(undefined);
  }

  return (
    <>
      <div className={styles.toolbar} role="group" aria-label="Description formatting">
        {controls.map(({ name, Icon, run }, index) => (
          <button key={name} type="button" title={name} aria-label={name} aria-pressed={state.active[index]}
            disabled={disabled} onMouseDown={(event) => event.preventDefault()} onClick={() => run(editor)}><Icon size={16} /></button>
        ))}
        <button type="button" title="Edit link" aria-label="Edit link" aria-pressed={state.link} aria-expanded={link !== undefined}
          disabled={disabled} onMouseDown={(event) => event.preventDefault()}
          onClick={() => setLink(typeof editor.getAttributes('link').href === 'string' ? editor.getAttributes('link').href : '')}>
          <Link2 size={16} />
        </button>
        <button type="button" title="Undo" aria-label="Undo" disabled={disabled || !state.undo}
          onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().undo().run()}><Undo2 size={16} /></button>
        <button type="button" title="Redo" aria-label="Redo" disabled={disabled || !state.redo}
          onMouseDown={(event) => event.preventDefault()} onClick={() => editor.chain().focus().redo().run()}><Redo2 size={16} /></button>
      </div>
      {link !== undefined && (
        <div className={styles.linkTools} onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            editor.commands.focus();
            setLink(undefined);
          } else if (event.key === 'Enter' && event.target instanceof HTMLInputElement && !event.nativeEvent.isComposing) {
            event.preventDefault();
            event.stopPropagation();
            applyLink();
          }
        }}>
          <input autoFocus aria-label="Link URL" type="url" value={link} placeholder="https://" maxLength={2048}
            disabled={disabled} onChange={(event) => setLink(event.target.value)} />
          <button type="button" disabled={disabled || !isDescriptionLink(link.trim())} onClick={applyLink}>Apply link</button>
          {state.link && <button type="button" disabled={disabled} onClick={() => {
            editor.chain().focus().extendMarkRange('link').unsetLink().run();
            setLink(undefined);
          }}>Remove link</button>}
        </div>
      )}
      <EditorContent editor={editor} />
    </>
  );
}
