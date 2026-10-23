import type { ChatMessage, ScrollToMessageOptions } from '@src/types/list';

/** 连续消息隐藏时间标签的时间窗口：3 分钟 */
export const MESSAGE_TIME_GAP_MS = 3 * 60 * 1000;

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/** 数字补零，保证时间格式稳定为两位 */
const padNumber = (value: number): string => (value < 10 ? `0${value}` : String(value));

/** 取某天的零点时间戳，用于计算自然日差值 */
const getDayStart = (date: Date): number =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/**
 * 格式化消息时间：
 * - 今天：HH:mm
 * - 昨天：昨天 HH:mm
 * - 今年更早：MM-DD HH:mm
 * - 跨年：YYYY-MM-DD HH:mm
 */
export function formatMessageTime(timestamp: number, now: number = Date.now()): string {
  const date = new Date(timestamp);
  const current = new Date(now);
  const timeText = `${padNumber(date.getHours())}:${padNumber(date.getMinutes())}`;
  const dayDiff = Math.round((getDayStart(current) - getDayStart(date)) / MILLISECONDS_PER_DAY);

  if (dayDiff === 0) {
    return timeText;
  }
  if (dayDiff === 1) {
    return `昨天 ${timeText}`;
  }

  const monthDay = `${padNumber(date.getMonth() + 1)}-${padNumber(date.getDate())}`;
  if (date.getFullYear() === current.getFullYear()) {
    return `${monthDay} ${timeText}`;
  }
  return `${date.getFullYear()}-${monthDay} ${timeText}`;
}

/**
 * 计算每条消息是否展示时间。
 * 展示策略完全由消息列表负责，消息数据只提供 createdAt：
 * 与上一条消息间隔小于 3 分钟时自动隐藏，避免连续消息出现大量重复时间。
 */
export function computeTimeVisibility(messages: ChatMessage[]): boolean[] {
  const visibility: boolean[] = new Array<boolean>(messages.length);
  let previous: ChatMessage | null = null;

  messages.forEach((message: ChatMessage, index: number): void => {
    visibility[index] =
      previous === null || message.createdAt - previous.createdAt >= MESSAGE_TIME_GAP_MS;
    previous = message;
  });

  return visibility;
}

/** 获取滚动容器距离底部的像素距离 */
export function getDistanceToBottom(element: HTMLElement): number {
  return Math.max(0, element.scrollHeight - element.scrollTop - element.clientHeight);
}

/** 系统开启“减少动态效果”时，将 smooth 降级为 auto */
function resolveScrollBehavior(behavior: ScrollBehavior): ScrollBehavior {
  if (
    behavior === 'smooth' &&
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return 'auto';
  }
  return behavior;
}

/** 滚动容器到底部 */
export function scrollContainerToBottom(
  element: HTMLElement,
  behavior: ScrollBehavior = 'smooth',
): void {
  const resolved = resolveScrollBehavior(behavior);
  if (typeof element.scrollTo === 'function') {
    element.scrollTo({ top: element.scrollHeight, behavior: resolved });
    return;
  }
  element.scrollTop = element.scrollHeight;
}

/**
 * 在容器内按消息 id 查找 DOM。
 * 使用属性遍历而非拼接选择器，避免 id 中的特殊字符导致选择器失效。
 */
export function findMessageElement(container: HTMLElement, id: string): HTMLElement | null {
  const nodes = container.querySelectorAll<HTMLElement>('[data-message-id]');
  for (let index = 0; index < nodes.length; index += 1) {
    if (nodes[index].getAttribute('data-message-id') === id) {
      return nodes[index];
    }
  }
  return null;
}

/** 将滚动容器滚动到指定消息，并按 align 对齐 */
export function scrollContainerToMessage(
  container: HTMLElement,
  target: HTMLElement,
  options: ScrollToMessageOptions = {},
): void {
  const containerRect = container.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const targetTop = targetRect.top - containerRect.top + container.scrollTop;
  const align = options.align ?? 'center';

  let nextTop = targetTop;
  if (align === 'center') {
    nextTop = targetTop - (container.clientHeight - targetRect.height) / 2;
  } else if (align === 'end') {
    nextTop = targetTop - container.clientHeight + targetRect.height;
  }

  const maxTop = Math.max(0, container.scrollHeight - container.clientHeight);
  const clampedTop = Math.min(Math.max(nextTop, 0), maxTop);
  const behavior = resolveScrollBehavior(options.behavior ?? 'smooth');

  if (typeof container.scrollTo === 'function') {
    container.scrollTo({ top: clampedTop, behavior });
    return;
  }
  container.scrollTop = clampedTop;
}
