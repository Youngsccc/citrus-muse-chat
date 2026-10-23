import { useCallback, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { UseKeyboardNavigationArgs, UseKeyboardNavigationResult } from '@src/types/mention';

/** 弹层键盘交互：上下键移动高亮、Enter 选中、Escape 关闭 */
export function useKeyboardNavigation(
  args: UseKeyboardNavigationArgs,
): UseKeyboardNavigationResult {
  const { itemCount, open, onSelect, onClose } = args;
  const [activeIndexState, setActiveIndexState] = useState<number>(0);
  const activeIndexRef = useRef<number>(0);

  const setActiveIndex = useCallback((index: number): void => {
    activeIndexRef.current = index;
    setActiveIndexState(index);
  }, []);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>): boolean => {
      if (!open) {
        return false;
      }
      const key = e.key;
      if (key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex(itemCount === 0 ? 0 : Math.min(activeIndexRef.current + 1, itemCount - 1));
        return true;
      }
      if (key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex(Math.max(activeIndexRef.current - 1, 0));
        return true;
      }
      if (key === 'Escape') {
        e.preventDefault();
        onClose();
        return true;
      }
      if (key === 'Enter') {
        e.preventDefault();
        if (itemCount === 0) {
          onClose();
          return true;
        }
        const index = activeIndexRef.current;
        if (index >= 0 && index < itemCount) {
          onSelect(index);
        } else {
          onClose();
        }
        return true;
      }
      return false;
    },
    [open, itemCount, onSelect, onClose, setActiveIndex],
  );

  return { activeIndex: activeIndexState, setActiveIndex, onKeyDown };
}
