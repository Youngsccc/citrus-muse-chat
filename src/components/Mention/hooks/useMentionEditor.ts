import { useCallback } from 'react';
import type { RefObject } from 'react';
import type {
  MentionItem,
  Segment,
  TriggerState,
  UseMentionEditorResult,
} from '@src/types/mention';
import { insertMentionAt, removeMentionBlockBeforeCaret, serializeSegments } from '../dom';

/** 编辑区内容的结构化读写：序列化、插入提及块、整块删除、清空 */
export function useMentionEditor(editorRef: RefObject<HTMLElement>): UseMentionEditorResult {
  const getSegments = useCallback((): Segment[] => {
    const editor = editorRef.current;
    if (!editor) {
      return [];
    }
    return serializeSegments(editor);
  }, [editorRef]);

  const insertMention = useCallback((trigger: TriggerState, item: MentionItem): boolean => {
    return insertMentionAt(trigger, item);
  }, []);

  const deleteMentionBlock = useCallback((): boolean => {
    const editor = editorRef.current;
    if (!editor) {
      return false;
    }
    return removeMentionBlockBeforeCaret(editor);
  }, [editorRef]);

  const clear = useCallback((): void => {
    const editor = editorRef.current;
    if (!editor) {
      return;
    }
    editor.textContent = '';
  }, [editorRef]);

  return { getSegments, insertMention, deleteMentionBlock, clear };
}
