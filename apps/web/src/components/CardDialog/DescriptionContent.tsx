import { Fragment, type ReactNode } from 'react';
import { isDescriptionLink, type DescriptionDocument } from '@board/shared';
import type { TextVersion } from '../../board/textEdits';
import styles from './Description.module.css';

type Block = DescriptionDocument['content'][number];
type Line = Extract<Block, { type: 'paragraph' | 'heading' }>;

function words(content: Line['content']) {
  return content?.map((node, index) => {
    if (node.type === 'hardBreak') return <br key={index} />;
    const text = node.marks?.reduce<ReactNode>((children, mark) => {
      if (mark.type === 'bold') return <strong>{children}</strong>;
      if (mark.type === 'italic') return <em>{children}</em>;
      return isDescriptionLink(mark.attrs.href)
        ? <a href={mark.attrs.href} target="_blank" rel="noopener noreferrer">{children}</a>
        : children;
    }, node.text) ?? node.text;
    return <Fragment key={index}>{text}</Fragment>;
  });
}

function blocks(content: Block[]) {
  return content.map((node, index) => {
    switch (node.type) {
      case 'paragraph': return <p key={index}>{words(node.content) ?? <br />}</p>;
      case 'heading': {
        const Tag = node.attrs.level === 2 ? 'h4' : 'h5';
        return <Tag key={index}>{words(node.content)}</Tag>;
      }
      case 'taskList':
        return <ul key={index} className={styles.checklist}>{node.content.map((item, position) => (
          <li key={position}>
            <input type="checkbox" checked={item.attrs.checked} disabled aria-label={item.attrs.checked ? 'Completed task' : 'Incomplete task'} />
            <div>{blocks(item.content)}</div>
          </li>
        ))}</ul>;
      case 'bulletList':
        return <ul key={index}>{node.content.map((item, position) => <li key={position}>{blocks(item.content)}</li>)}</ul>;
      case 'orderedList':
        return <ol key={index} start={node.attrs?.start}>{node.content.map((item, position) => <li key={position}>{blocks(item.content)}</li>)}</ol>;
    }
  });
}

export function DescriptionContent({ content, empty = 'No description' }: { content: TextVersion; empty?: string }) {
  return (
    <div className={styles.content}>
      {content.document ? blocks(content.document.content) : <p>{content.value || empty}</p>}
    </div>
  );
}
