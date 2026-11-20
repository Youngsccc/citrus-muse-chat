import type { ChatMessage } from '@src/types/message';
import type { ScrollToMessageOptions } from '@src/types/list';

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
 * 为缺少 createdAt 的消息补齐时间戳。
 * 展示时间完全由消息列表负责，调用方无需传 createdAt：
 * 按消息 id 缓存首次出现时的时间，保证重渲染或消息对象替换后时间保持稳定。
 */
export function resolveMessageTimestamps(
  messages: ChatMessage[],
  cache: Map<string, number>,
): number[] {
  const timestamps: number[] = new Array<number>(messages.length);
  const now = Date.now();
  let previous = 0;

  messages.forEach((message: ChatMessage, index: number): void => {
    let timestamp = message.createdAt;
    if (timestamp == null || !Number.isFinite(timestamp)) {
      timestamp = cache.get(message.id) ?? Math.max(now, previous + 1);
      cache.set(message.id, timestamp);
    }
    timestamps[index] = timestamp;
    previous = timestamp;
  });

  // 清理已移除消息的缓存，避免长列表下缓存无限增长
  if (cache.size > messages.length) {
    const aliveIds = new Set<string>(messages.map((message: ChatMessage): string => message.id));
    cache.forEach((_value: number, id: string): void => {
      if (!aliveIds.has(id)) {
        cache.delete(id);
      }
    });
  }

  return timestamps;
}

/**
 * 计算每条消息是否展示时间。
 * 展示策略完全由消息列表负责：
 * - 消息 showTime 为 false 时不展示；
 * - 与上一条消息间隔小于 3 分钟时自动隐藏，避免连续消息出现大量重复时间。
 */
export function computeTimeVisibility(
  messages: ChatMessage[],
  timestamps: number[],
): boolean[] {
  const visibility: boolean[] = new Array<boolean>(messages.length);
  let previousTimestamp: number | null = null;

  messages.forEach((message: ChatMessage, index: number): void => {
    const timestamp = timestamps[index];
    visibility[index] =
      message.showTime !== false &&
      (previousTimestamp === null || timestamp - previousTimestamp >= MESSAGE_TIME_GAP_MS);
    previousTimestamp = timestamp;
  });

  return visibility;
}

/** 获取滚动容器距离底部的像素距离 */
export function getDistanceToBottom(element: HTMLElement): number {
  return Math.max(0, element.scrollHeight - element.scrollTop - element.clientHeight);
}

/**
 * 判断消息是否处于持续输出状态：
 * streaming 模板的正文、thinking 模板的思考过程或最终回答仍在生成。
 *
 * 仅当“最新一条消息”处于该状态时，列表才随内容增长自动贴底；
 * 历史消息的文案更新不会触发滚动。
 */
export function isMessageGenerating(message: ChatMessage): boolean {
  if (message.template !== 'streaming' && message.template !== 'thinking') {
    return false;
  }
  return message.streaming === true || message.resultStreaming === true;
}

/** 系统开启“减少动态效果”时，将 smooth 降级为 auto */
export function resolveScrollBehavior(behavior: ScrollBehavior): ScrollBehavior {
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
