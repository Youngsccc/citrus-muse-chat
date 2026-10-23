import { useCallback, useEffect, useRef, useState } from 'react';
import type { FetchMentions, MentionItem, UseAsyncSearchResult } from '@src/types/mention';

const DEBOUNCE_MS = 150;

/**
 * 异步数据源管理：防抖、请求取消与竞态守卫。
 * 只暴露 search/cancel/reset 显式方法，不内置自动拉取逻辑。
 */
export function useAsyncSearch(fetchData: FetchMentions): UseAsyncSearchResult {
  const [items, setItems] = useState<MentionItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const seqRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);

  const cancel = useCallback((): void => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    seqRef.current += 1; // 让在途结果全部过期
    setLoading(false);
  }, []);

  const reset = useCallback((): void => {
    cancel();
    setItems([]);
    setError(null);
  }, [cancel]);

  const search = useCallback(
    (query: string, triggerChar: string): void => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      const seq = seqRef.current + 1;
      seqRef.current = seq;
      setLoading(true);
      timerRef.current = window.setTimeout((): void => {
        timerRef.current = null;
        try {
          const result = fetchData(query, triggerChar);
          if (Array.isArray(result)) {
            if (seqRef.current === seq) {
              setItems(result);
              setError(null);
              setLoading(false);
            }
            return;
          }
          Promise.resolve(result).then(
            (list: MentionItem[]): void => {
              if (seqRef.current !== seq) {
                return; // 过期响应丢弃
              }
              setItems(list);
              setError(null);
              setLoading(false);
            },
            (err: unknown): void => {
              if (seqRef.current !== seq) {
                return;
              }
              setError(err instanceof Error ? err : new Error(String(err)));
              setLoading(false);
            },
          );
        } catch (err) {
          if (seqRef.current === seq) {
            setError(err instanceof Error ? err : new Error(String(err)));
            setLoading(false);
          }
        }
      }, DEBOUNCE_MS);
    },
    [fetchData],
  );

  // 卸载时清理定时器与在途请求
  useEffect((): (() => void) => cancel, [cancel]);

  return { items, loading, error, search, cancel, reset };
}
