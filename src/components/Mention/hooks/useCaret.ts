import { useCallback } from 'react';
import type { RefObject } from 'react';
import type { CaretRect, CaretSnapshot, UseCaretResult } from '@src/types/mention';
import { getCollapsedCaretRect, placeCaretAt, restoreSelection, saveSelection } from '../dom';

/** 光标/选区工具集：快照、恢复、矩形、落点 */
export function useCaret(editorRef: RefObject<HTMLElement>): UseCaretResult {
  const getSnapshot = useCallback((): CaretSnapshot | null => {
    return saveSelection();
  }, []);

  const restore = useCallback((snapshot: CaretSnapshot): boolean => {
    return restoreSelection(snapshot);
  }, []);

  const getCaretRect = useCallback((): CaretRect | null => {
    const editor = editorRef.current;
    if (!editor) {
      return null;
    }
    return getCollapsedCaretRect(editor);
  }, [editorRef]);

  const placeCaret = useCallback((node: Node, offset: number): void => {
    placeCaretAt(node, offset);
  }, []);

  return { getSnapshot, restore, getCaretRect, placeCaret };
}
