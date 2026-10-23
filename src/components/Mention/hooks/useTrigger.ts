import { useCallback, useRef, useState } from 'react';
import type {
  TriggerState,
  UseTriggerArgs,
  UseTriggerResult,
  UseTriggerState,
} from '@src/types/mention';
import { detectTrigger } from '../dom';

const EMPTY_STATE: UseTriggerState = { active: false, query: '', triggerChar: '' };

/** 触发检测接线：组合输入屏蔽 + TriggerState（DOM 边界）维护，供插入使用 */
export function useTrigger(args: UseTriggerArgs): UseTriggerResult {
  const { editorRef, triggerChars, enabled, isComposingRef } = args;
  const [state, setState] = useState<UseTriggerState>(EMPTY_STATE);
  const triggerRef = useRef<TriggerState | null>(null);

  const detect = useCallback((): void => {
    if (!enabled || isComposingRef.current) {
      return;
    }
    const editor = editorRef.current;
    if (!editor) {
      return;
    }
    const detected = detectTrigger(editor, triggerChars);
    triggerRef.current = detected;
    const next: UseTriggerState = detected
      ? { active: true, query: detected.query, triggerChar: detected.triggerChar }
      : EMPTY_STATE;
    // 仅状态变化时才触发重渲染，selectionchange 高频触发时避免无效渲染
    setState((prev: UseTriggerState): UseTriggerState => {
      if (
        prev.active === next.active &&
        prev.query === next.query &&
        prev.triggerChar === next.triggerChar
      ) {
        return prev;
      }
      return next;
    });
  }, [editorRef, triggerChars, enabled, isComposingRef]);

  const reset = useCallback((): void => {
    triggerRef.current = null;
    setState((prev: UseTriggerState): UseTriggerState => {
      if (!prev.active && prev.query === '' && prev.triggerChar === '') {
        return prev;
      }
      return EMPTY_STATE;
    });
  }, []);

  return {
    active: state.active,
    query: state.query,
    triggerChar: state.triggerChar,
    triggerRef,
    detect,
    reset,
  };
}
