import type { ReactNode, Ref } from 'react';

// ==================== VirtualList ====================

/** 滚动到指定行时的对齐方式 */
export type VirtualListAlign = 'start' | 'center' | 'end';

/** 滚动到指定行的配置 */
export interface VirtualListScrollOptions {
  /** 目标行相对滚动容器的对齐方式，默认 center */
  align?: VirtualListAlign;
  /** 滚动行为，系统开启“减少动态效果”时由调用方自行降级 */
  behavior?: ScrollBehavior;
}

/** 虚拟列表对外命令式句柄 */
export interface VirtualListRef {
  /** 滚动到指定下标，未测量行按估算高度定位，测量完成后自动校正 */
  scrollToIndex: (index: number, options?: VirtualListScrollOptions) => void;
  /** 滚动到列表末尾 */
  scrollToEnd: (options?: Pick<VirtualListScrollOptions, 'behavior'>) => void;
}

/** 虚拟列表入参 */
export interface VirtualListProps {
  /** 总行数 */
  count: number;
  /** 渲染第 index 行内容；行容器的定位由组件负责 */
  renderItem: (index: number) => ReactNode;
  /** 每行的稳定 key，用于测量缓存与复用 */
  getItemKey: (index: number) => string | number;
  /** 获取滚动容器；容器由调用方持有 */
  getScrollElement: () => HTMLElement | null;
  /** 未测量行的初始高度估算值（像素），默认 96 */
  estimateSize?: number;
  /** 可视区域外额外渲染的行数，默认 6 */
  overscan?: number;
  /** 内容容器的 ref，便于调用方监听整体高度变化 */
  contentRef?: Ref<HTMLDivElement>;
  /** 内容容器附加类名 */
  contentClassName?: string;
  /** 行容器附加类名 */
  itemClassName?: string;
  /** 最后一行的附加类名，便于去掉末尾间距 */
  lastItemClassName?: string;
}
