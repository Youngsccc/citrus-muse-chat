import { useEffect, useMemo, useRef, useState } from 'react';
import type { UseTypewriterOptions, UseTypewriterResult } from '@src/types/typewriter';

/** 默认逐字展示间隔（毫秒） */
const DEFAULT_CHARACTER_INTERVAL_MS = 24;

/**
 * 通用打字机 Hook：把“已收到的完整文本”按固定节奏逐字展示。
 *
 * 流式接入方式：持续把最新累计文本传入 content，
 * 追加的内容会从当前进度继续追赶；内容被整体替换时从头展示。
 * 系统开启“减少动态效果”时直接返回完整文本。
 */
export function useTypewriter(
  content: string,
  options: UseTypewriterOptions = {},
): UseTypewriterResult {
  const { interval = DEFAULT_CHARACTER_INTERVAL_MS, animateOnMount = false } = options;

  /** 按码点拆分，避免 emoji 等代理对被截断 */
  const characters = useMemo((): string[] => Array.from(content), [content]);
  /** 已展示的字符数 */
  const [visibleCount, setVisibleCount] = useState<number>((): number =>
    animateOnMount ? 0 : characters.length,
  );
  /** 是否开启“减少动态效果” */
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  /** 上一帧文本，用于区分“内容追加”和“内容整体替换” */
  const previousContentRef = useRef<string>(content);

  // 监听系统的减少动态效果偏好
  useEffect((): (() => void) | undefined => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = (): void => {
      setReducedMotion(query.matches);
    };
    update();
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', update);
      return (): void => {
        query.removeEventListener('change', update);
      };
    }
    query.addListener(update);
    return (): void => {
      query.removeListener(update);
    };
  }, []);

  // 内容变化时同步进度：追加沿用进度，整体替换则重新开始
  useEffect((): void => {
    const previousContent = previousContentRef.current;
    previousContentRef.current = content;
    setVisibleCount((previous: number): number => {
      if (!content.startsWith(previousContent)) {
        return 0;
      }
      return Math.min(previous, characters.length);
    });
  }, [content, characters.length]);

  // 逐字推进：每次只增加一个字符，保证输出节奏稳定
  useEffect((): (() => void) | undefined => {
    if (reducedMotion || visibleCount >= characters.length) {
      return undefined;
    }
    const timer = window.setTimeout((): void => {
      setVisibleCount((previous: number): number => Math.min(previous + 1, characters.length));
    }, interval);
    return (): void => {
      window.clearTimeout(timer);
    };
  }, [visibleCount, characters.length, reducedMotion, interval]);

  const text = useMemo(
    (): string => (reducedMotion ? content : characters.slice(0, visibleCount).join('')),
    [reducedMotion, content, characters, visibleCount],
  );
  const typing = !reducedMotion && visibleCount < characters.length;

  return { text, typing };
}

export default useTypewriter;
