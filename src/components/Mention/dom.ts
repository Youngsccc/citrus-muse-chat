import { prefixClsName } from '@src/constants';
import {
  CaretRect,
  CaretSnapshot,
  MentionItem,
  MentionSegment,
  Segment,
  TriggerState,
} from '@src/types/mention';

/** 提及块后的零宽占位字符：保证块后光标有文本节点可落，且退格时可定位到块 */
export const ZWSP = '\u200B';
export const MENTION_ID_ATTR = 'data-mention-id';
export const MENTION_LABEL_ATTR = 'data-mention-label';
export const MENTION_EXTRA_ATTR = 'data-mention-extra';

const NODE_ELEMENT = 1;
const NODE_TEXT = 3;
/** 跨行块级标签，序列化时折算为换行 */
const BLOCK_TAGS = new Set(['DIV', 'P']);

function isTriggerChar(ch: string, triggerChars: string[]): boolean {
  return triggerChars.indexOf(ch) !== -1;
}

function isStopChar(ch: string): boolean {
  return ch === ' ' || ch === '\n' || ch === '\t' || ch === '\r' || ch === ZWSP;
}

// ==================== 选区 / 光标 ====================

export function saveSelection(): CaretSnapshot | null {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) {
    return null;
  }
  const range = selection.getRangeAt(0);
  return {
    startNode: range.startContainer,
    startOffset: range.startOffset,
    endNode: range.endContainer,
    endOffset: range.endOffset,
  };
}

export function restoreSelection(snapshot: CaretSnapshot): boolean {
  if (!snapshot.startNode.isConnected || !snapshot.endNode.isConnected) {
    return false;
  }
  const selection = window.getSelection();
  if (!selection) {
    return false;
  }
  const range = document.createRange();
  try {
    range.setStart(snapshot.startNode, snapshot.startOffset);
    range.setEnd(snapshot.endNode, snapshot.endOffset);
  } catch (_e) {
    return false;
  }
  selection.removeAllRanges();
  selection.addRange(range);
  return true;
}

export function placeCaretAt(node: Node, offset: number): void {
  const selection = window.getSelection();
  if (!selection) {
    return;
  }
  const range = document.createRange();
  range.setStart(node, offset);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}

/** 仅当选区为 editor 内的折叠光标时返回其矩形 */
export function getCollapsedCaretRect(editor: HTMLElement): CaretRect | null {
  const selection = window.getSelection();
  if (!selection || !selection.isCollapsed || selection.rangeCount === 0) {
    return null;
  }
  const range = selection.getRangeAt(0);
  const node = range.startContainer;
  if (!editor.contains(node)) {
    return null;
  }
  const rect = range.getBoundingClientRect();
  return { top: rect.top, left: rect.left, bottom: rect.bottom, right: rect.right };
}

// ==================== 触发检测 ====================

/**
 * 从当前折叠光标向前逐字符回溯，寻找最近的触发符。
 * 遇空白/换行/ZWSP 或元素边界（如提及块）即停止，保证紧跟提及块后不误触发。
 */
export function detectTrigger(editor: HTMLElement, triggerChars: string[]): TriggerState | null {
  const selection = window.getSelection();
  if (!selection || !selection.isCollapsed || selection.rangeCount === 0) {
    return null;
  }
  const range = selection.getRangeAt(0);
  const anchor = range.startContainer;
  const anchorOffset = range.startOffset;
  if (!editor.contains(anchor)) {
    return null;
  }

  let node: Node | null = anchor;
  let offset = anchorOffset;
  let query = '';
  if (anchor === editor) {
    // 光标直接落在编辑区元素上（如点击空白处、选区未被浏览器推进到文本节点）：
    // 以 offset 前一个子节点末尾作为回溯起点
    if (offset <= 0) {
      return null;
    }
    const child = editor.childNodes[offset - 1];
    if (!child || child.nodeType !== NODE_TEXT) {
      return null; // 紧跟提及块等元素边界：不触发
    }
    node = child;
    offset = (child.nodeValue || '').length;
  }

  while (node && node !== editor) {
    if (node.nodeType !== NODE_TEXT) {
      // 光标直接落在元素/块上，无法可靠回溯
      return null;
    }
    const text = node.nodeValue || '';
    let i = offset - 1;
    while (i >= 0) {
      const ch = text.charAt(i);
      if (isTriggerChar(ch, triggerChars)) {
        return {
          active: true,
          triggerChar: ch,
          query,
          start: { node, offset: i },
          end: { node: anchor, offset: anchorOffset },
        };
      }
      if (isStopChar(ch)) {
        return null;
      }
      query = ch + query;
      i -= 1;
    }
    // 本段文本耗尽：仅允许跨纯文本节点继续回溯，遇元素（提及块）即停
    const prev: Node | null = node.previousSibling;
    if (!prev || prev.nodeType !== NODE_TEXT) {
      return null;
    }
    node = prev;
    offset = (prev.nodeValue || '').length;
  }
  return null;
}

// ==================== 提及块 ====================

export function isMentionElement(node: Node): boolean {
  return node.nodeType === NODE_ELEMENT && (node as Element).hasAttribute(MENTION_ID_ATTR);
}

export function buildMentionElement(item: MentionItem, triggerChar: string): HTMLSpanElement {
  const el = document.createElement('span');
  el.setAttribute(MENTION_ID_ATTR, item.id);
  el.setAttribute(MENTION_LABEL_ATTR, item.label);
  if (item.extra !== undefined) {
    el.setAttribute(MENTION_EXTRA_ATTR, JSON.stringify(item.extra));
  }
  el.setAttribute('contenteditable', 'false');
  el.className = `${prefixClsName}-mention-block`;
  el.textContent = `${triggerChar}${item.label}`;
  return el;
}

/**
 * 按保存的 TriggerState 边界删除 `@query` 并插入提及块，光标置于块后 ZWSP 处。
 * 依赖保存的边界而非 live selection，点击弹层后选区丢失也能正确插入；
 * 节点已脱离文档（异步竞态）时放弃并返回 false。
 */
export function insertMentionAt(trigger: TriggerState, item: MentionItem): boolean {
  const block = buildMentionElement(item, trigger.triggerChar);
  const zwspText = document.createTextNode(ZWSP);
  const range = document.createRange();
  try {
    range.setStart(trigger.start.node, trigger.start.offset);
    range.setEnd(trigger.end.node, trigger.end.offset);
  } catch (_e) {
    return false;
  }
  range.deleteContents();
  const fragment = document.createDocumentFragment();
  fragment.appendChild(block);
  fragment.appendChild(zwspText);
  range.insertNode(fragment);
  placeCaretAt(zwspText, 0);
  return true;
}

/** 光标紧邻提及块后（含 ZWSP）时一次退格整体删除；返回是否已处理 */
export function removeMentionBlockBeforeCaret(editor: HTMLElement): boolean {
  const selection = window.getSelection();
  if (!selection || !selection.isCollapsed || selection.rangeCount === 0) {
    return false;
  }
  const anchor = selection.anchorNode;
  if (!anchor || !editor.contains(anchor)) {
    return false;
  }

  let block: Node | null = null;
  if (anchor.nodeType === NODE_TEXT) {
    if (selection.anchorOffset === 0) {
      block = anchor.previousSibling;
    }
  } else if (anchor.nodeType === NODE_ELEMENT) {
    block = anchor.childNodes[selection.anchorOffset - 1] || null;
  }
  if (!block || !isMentionElement(block)) {
    return false;
  }

  const parent = block.parentNode;
  if (!parent) {
    return false;
  }
  // 记录块在父节点中的位置，删除后光标落回原位
  let caretIndex = 0;
  let sibling = parent.firstChild;
  while (sibling && sibling !== block) {
    caretIndex += 1;
    sibling = sibling.nextSibling;
  }
  const following = block.nextSibling;
  parent.removeChild(block);
  if (following && following.nodeType === NODE_TEXT && following.nodeValue === ZWSP) {
    parent.removeChild(following);
  }
  placeCaretAt(parent, caretIndex);
  return true;
}

// ==================== 序列化 ====================

function parseMentionExtra(el: HTMLElement): Record<string, unknown> | undefined {
  const raw = el.getAttribute(MENTION_EXTRA_ATTR);
  if (!raw) {
    return undefined;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed !== null && typeof parsed === 'object'
      ? (parsed as Record<string, unknown>)
      : undefined;
  } catch (_e) {
    return undefined;
  }
}

/** 去除 ZWSP、规范化 nbsp 为普通空格 */
export function cleanText(raw: string): string {
  return raw.replace(/\u200B/g, '').replace(/\u00A0/g, ' ');
}

/** 将编辑区 DOM 树序列化为结构化 segments（文本 / 提及块 / 换行） */
export function serializeSegments(editor: HTMLElement): Segment[] {
  const segments: Segment[] = [];
  let textBuffer = '';

  const pushText = (raw: string): void => {
    const cleaned = cleanText(raw);
    if (cleaned.length > 0) {
      textBuffer += cleaned;
    }
  };
  const flushText = (): void => {
    if (textBuffer.length > 0) {
      segments.push({ type: 'text', content: textBuffer });
      textBuffer = '';
    }
  };
  const pushNewline = (): void => {
    if (textBuffer.charAt(textBuffer.length - 1) !== '\n') {
      textBuffer += '\n';
    }
  };

  const walk = (node: Node): void => {
    if (node.nodeType === NODE_TEXT) {
      pushText(node.nodeValue || '');
      return;
    }
    if (node.nodeType !== NODE_ELEMENT) {
      return;
    }
    const el = node as HTMLElement;
    const id = el.getAttribute(MENTION_ID_ATTR);
    if (id !== null) {
      flushText();
      const mentionSegment: MentionSegment = {
        type: 'mention',
        id,
        label: el.getAttribute(MENTION_LABEL_ATTR) || '',
      };
      const extra = parseMentionExtra(el);
      if (extra !== undefined) {
        mentionSegment.extra = extra;
      }
      segments.push(mentionSegment);
      return;
    }
    if (el.tagName === 'BR') {
      flushText();
      pushNewline();
      return;
    }
    if (BLOCK_TAGS.has(el.tagName) && el !== editor) {
      flushText();
      pushNewline();
      let child = el.firstChild;
      while (child) {
        walk(child);
        child = child.nextSibling;
      }
      flushText();
      pushNewline();
      return;
    }
    let child = el.firstChild;
    while (child) {
      walk(child);
      child = child.nextSibling;
    }
  };

  walk(editor);
  flushText();
  return segments;
}

/** 无任何可见内容（含换行/空白）时视为空 */
export function isEmptySegments(segments: Segment[]): boolean {
  return segments.every((segment: Segment): boolean => {
    if (segment.type === 'mention') {
      return false;
    }
    return cleanText(segment.content).length === 0;
  });
}
