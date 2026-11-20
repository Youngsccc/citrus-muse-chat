import type { KeyboardEvent, MouseEvent, ReactNode, RefObject } from 'react';

// ==================== 公开 API 类型 ====================

/** 弹层数据项：id 作为 segment 主键，label 用于展示 */
export interface MentionItem {
  id: string;
  label: string;
  /** 附加上下文，随提及块持久化并透传给 segment */
  extra?: Record<string, unknown>;
}

/** 结构化输出的纯文本片段 */
export interface TextSegment {
  type: 'text';
  content: string;
}

/** 结构化输出的提及片段 */
export interface MentionSegment {
  type: 'mention';
  id: string;
  label: string;
  extra?: Record<string, unknown>;
}

export type Segment = TextSegment | MentionSegment;

/** 数据源：支持同步数组或异步 Promise */
export type FetchMentionsResult = MentionItem[] | Promise<MentionItem[]>;

export type FetchMentions = (query: string, triggerChar: string) => FetchMentionsResult;

/** Mention 对外命令式句柄 */
export interface MentionRef {
  clear: () => void;
  focus: () => void;
  getSegments: () => Segment[];
  isEmpty: () => boolean;
}

export interface MentionProps {
  /** 触发符号集合，默认 ['@'] */
  triggerChars?: string[];
  /** 是否启用符号触发，默认 true */
  enabled?: boolean;
  fetchData: FetchMentions;
  /** 弹层项的渲染函数，不传则显示 label */
  renderItem?: (item: MentionItem) => ReactNode;
  placeholder?: string;
  /** 类似 textarea rows：指定编辑区初始高度（行数），内容超出后自动增长 */
  rows?: number;
  /** 编辑区最大高度，超出出现纵向滚动 */
  maxHeight?: number;
  /** 弹层最大高度，默认 200 */
  popupMaxHeight?: number;
  /** 弹层空数据文案 */
  emptyText?: string;
  /** 嵌入外部输入框容器时隐藏自身边框与圆角 */
  bare?: boolean;
  onChange?: (segments: Segment[]) => void;
  /** 无弹层且非组合态时按 Enter 触发 */
  onSubmit?: () => void;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
}

// ==================== 内部协作类型（DOM 算法 / hooks 间） ====================

/** 选区快照 */
export interface CaretSnapshot {
  startNode: Node;
  startOffset: number;
  endNode: Node;
  endOffset: number;
}

/** 光标矩形（viewport 坐标） */
export interface CaretRect {
  top: number;
  left: number;
  bottom: number;
  right: number;
}

/** 触发区间边界（DOM 记录） */
export interface TriggerBoundary {
  node: Node;
  offset: number;
}

/** 触发检测结果：start=触发符位置（删除起点），end=检测时光标位置（删除终点） */
export interface TriggerState {
  active: boolean;
  triggerChar: string;
  query: string;
  start: TriggerBoundary;
  end: TriggerBoundary;
}

/** 弹层定位结果 */
export interface PopupPosition {
  left: number;
  top: number;
  maxHeight: number;
  placement: 'top' | 'bottom';
}

/** 提及弹层单项入参 */
export interface PopupItemProps {
  item: MentionItem;
  active: boolean;
  renderItem?: (item: MentionItem) => ReactNode;
  onSelect: (item: MentionItem) => void;
}

/** 提及弹层入参 */
export interface PopupProps {
  visible: boolean;
  items: MentionItem[];
  loading: boolean;
  error: Error | null;
  emptyText: string;
  activeIndex: number;
  position: PopupPosition | null;
  renderItem?: (item: MentionItem) => ReactNode;
  onSelect: (item: MentionItem) => void;
  onMouseDown: (e: MouseEvent) => void;
}

export interface UseTriggerState {
  active: boolean;
  query: string;
  triggerChar: string;
}

export interface UseTriggerArgs {
  editorRef: RefObject<HTMLElement>;
  triggerChars: string[];
  enabled: boolean;
  isComposingRef: RefObject<boolean>;
}

export interface UseTriggerResult {
  active: boolean;
  query: string;
  triggerChar: string;
  triggerRef: RefObject<TriggerState | null>;
  detect: () => void;
  reset: () => void;
}

export interface UseCaretResult {
  getSnapshot: () => CaretSnapshot | null;
  restore: (snapshot: CaretSnapshot) => boolean;
  getCaretRect: () => CaretRect | null;
  placeCaret: (node: Node, offset: number) => void;
}

export interface UseAsyncSearchResult {
  items: MentionItem[];
  loading: boolean;
  error: Error | null;
  search: (query: string, triggerChar: string) => void;
  cancel: () => void;
  reset: () => void;
}

export interface UseMentionEditorResult {
  getSegments: () => Segment[];
  insertMention: (trigger: TriggerState, item: MentionItem) => boolean;
  deleteMentionBlock: () => boolean;
  clear: () => void;
}

export interface UseKeyboardNavigationArgs {
  itemCount: number;
  open: boolean;
  onSelect: (index: number) => void;
  onClose: () => void;
}

export interface UseKeyboardNavigationResult {
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  /** 返回 true 表示事件已被消费（已 preventDefault） */
  onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => boolean;
}

export interface UsePopupPositionArgs {
  wrapperRef: RefObject<HTMLElement>;
  popupRef: RefObject<HTMLDivElement>;
  caretRect: CaretRect | null;
  open: boolean;
  popupMaxHeight: number;
  /** 弹层内容变化（如列表长度/加载态）时用于触发重新测量 */
  recalcKey: number;
}
