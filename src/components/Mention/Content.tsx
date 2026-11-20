import React, {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ClipboardEvent, CSSProperties, ForwardedRef, KeyboardEvent, MouseEvent } from 'react';
import { prefixClsName } from '@src/constants';
import { classNames } from '@src/utils/classNames';
import type { CaretRect, MentionItem, MentionProps, MentionRef, Segment } from '@src/types/mention';
import { isEmptySegments } from './dom';
import Popup from './Popup';
import { useAsyncSearch } from './hooks/useAsyncSearch';
import { useCaret } from './hooks/useCaret';
import { useKeyboardNavigation } from './hooks/useKeyboardNavigation';
import { useMentionEditor } from './hooks/useMentionEditor';
import { usePopupPosition } from './hooks/usePopupPosition';
import { useTrigger } from './hooks/useTrigger';
import './index.less';

/** 与 index.less 中编辑区的 line-height / 上下 padding 保持一致，用于 rows 高度换算 */
const EDITOR_LINE_HEIGHT_PX = 22;
const EDITOR_PADDING_Y_PX = 16;

/**
 * 可编辑节点 + 特殊符号触发 + 弹层选人。
 * 编辑器内容为 DOM 权威、非受控：React 永不重渲染编辑区子节点，避免光标被破坏；
 * UI 态（触发态/弹层数据/定位）由轻量 state 维护。
 */
const MentionContent = memo(
  forwardRef<MentionRef, MentionProps>(function MentionContent(
    props: MentionProps,
    ref: ForwardedRef<MentionRef>,
  ): JSX.Element {
    const {
      triggerChars,
      enabled = true,
      fetchData,
      renderItem,
      placeholder = '',
      rows,
      maxHeight,
      popupMaxHeight = 200,
      emptyText = '暂无匹配',
      bare = false,
      onChange,
      onSubmit,
      disabled = false,
      autoFocus = false,
      className,
    } = props;

    const editorRef = useRef<HTMLDivElement>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const popupRef = useRef<HTMLDivElement>(null);
    const isComposingRef = useRef<boolean>(false);

    const normalizedTriggerChars = useMemo((): string[] => triggerChars ?? ['@'], [triggerChars]);

    const editor = useMentionEditor(editorRef);
    const caret = useCaret(editorRef);
    // 解构出稳定成员引用，避免将整体 hook 返回对象放入依赖导致高频重订阅
    const {
      active,
      query,
      triggerChar,
      triggerRef,
      detect,
      reset: resetTrigger,
    } = useTrigger({
      editorRef,
      triggerChars: normalizedTriggerChars,
      enabled,
      isComposingRef,
    });
    const {
      items,
      loading,
      error,
      search: runSearch,
      cancel: cancelSearch,
      reset: resetSearch,
    } = useAsyncSearch(fetchData);

    const [caretRect, setCaretRect] = useState<CaretRect | null>(null);

    /** 弹层内容（列表长度/加载态）变化时重新测量定位 */
    const recalcKey = useMemo((): number => {
      let key = items.length;
      if (loading) {
        key += 1;
      }
      if (error) {
        key += 2;
      }
      return key;
    }, [items.length, loading, error]);

    const editorStyle = useMemo((): CSSProperties | undefined => {
      const style: CSSProperties = {};
      if (rows) {
        // rows 语义等价 textarea：初始高度 = 行数 * 行高 + 纵向 padding
        style.minHeight = rows * EDITOR_LINE_HEIGHT_PX + EDITOR_PADDING_Y_PX;
      }
      if (maxHeight) {
        style.maxHeight = maxHeight;
      }
      return style.minHeight !== undefined || style.maxHeight !== undefined ? style : undefined;
    }, [rows, maxHeight]);

    const updateCaretRect = useCallback((): void => {
      setCaretRect(caret.getCaretRect());
    }, [caret]);

    const emitChange = useCallback((): void => {
      onChange?.(editor.getSegments());
    }, [onChange, editor]);

    const closePopup = useCallback((): void => {
      resetTrigger();
      resetSearch();
      setCaretRect(null);
    }, [resetTrigger, resetSearch]);

    const selectItem = useCallback(
      (item: MentionItem): void => {
        const state = triggerRef.current;
        if (!state) {
          closePopup();
          return;
        }
        // 依赖保存的 TriggerState 边界插入，点击弹层后选区丢失也不受影响
        if (!editor.insertMention(state, item)) {
          closePopup(); // 节点已脱离文档（异步竞态），放弃插入
          return;
        }
        closePopup();
        if (editorRef.current) {
          editorRef.current.focus();
        }
        emitChange();
      },
      [triggerRef, editor, closePopup, emitChange],
    );

    const selectItemByIndex = useCallback(
      (index: number): void => {
        const item = items[index];
        if (item) {
          selectItem(item);
        } else {
          closePopup();
        }
      },
      [items, selectItem, closePopup],
    );

    const {
      activeIndex,
      setActiveIndex,
      onKeyDown: navigationOnKeyDown,
    } = useKeyboardNavigation({
      itemCount: items.length,
      open: active,
      onSelect: selectItemByIndex,
      onClose: closePopup,
    });

    const handleInput = useCallback((): void => {
      detect();
      if (triggerRef.current) {
        updateCaretRect();
      }
      emitChange();
    }, [detect, triggerRef, updateCaretRect, emitChange]);

    const handleKeyDown = useCallback(
      (e: KeyboardEvent<HTMLDivElement>): void => {
        if (isComposingRef.current) {
          return; // 输入法组合期间，按键交给 IME 处理
        }
        if (e.key === 'Backspace' && editor.deleteMentionBlock()) {
          e.preventDefault();
          emitChange();
          return;
        }
        if (active) {
          navigationOnKeyDown(e);
          return;
        }
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          onSubmit?.();
        }
      },
      [editor, emitChange, active, navigationOnKeyDown, onSubmit],
    );

    const handleCompositionStart = useCallback((): void => {
      isComposingRef.current = true;
      closePopup();
    }, [closePopup]);

    const handleCompositionEnd = useCallback((): void => {
      isComposingRef.current = false;
      // Chrome 在 compositionend 之后的 input 事件才提交文本，补一次检测
      window.setTimeout((): void => {
        detect();
        emitChange();
      }, 0);
    }, [detect, emitChange]);

    const handlePaste = useCallback(
      (e: ClipboardEvent<HTMLDivElement>): void => {
        e.preventDefault();
        const text = e.clipboardData.getData('text/plain');
        if (!text || !editorRef.current) {
          return;
        }
        // 仅插入纯文本，防止富文本破坏编辑区结构
        document.execCommand('insertText', false, text);
        detect();
        updateCaretRect();
        emitChange();
      },
      [detect, updateCaretRect, emitChange],
    );

    const handlePopupMouseDown = useCallback((e: MouseEvent): void => {
      e.preventDefault(); // 阻止弹层抢焦点，保留编辑器选区
    }, []);

    const popupPosition = usePopupPosition({
      wrapperRef,
      popupRef,
      caretRect,
      open: active,
      popupMaxHeight,
      recalcKey,
    });

    // 弹层打开时重置高亮索引
    useEffect((): void => {
      if (active) {
        setActiveIndex(0);
      }
    }, [active, setActiveIndex]);

    // 关闭触发开关时收起弹层
    useEffect((): void => {
      if (!enabled) {
        closePopup();
      }
    }, [enabled, closePopup]);

    // 薄编排层：输入变化自动触发搜索（hooks 内部保持暴露显式方法）
    useEffect((): void => {
      if (active) {
        runSearch(query, triggerChar);
      } else {
        cancelSearch();
      }
    }, [active, query, triggerChar, runSearch, cancelSearch]);

    // selectionchange 无 React 合成事件：用于点击/方向键移动光标后的重新检测与弹层跟随
    useEffect((): (() => void) => {
      const handleSelectionChange = (): void => {
        if (isComposingRef.current) {
          return;
        }
        detect();
        if (triggerRef.current) {
          updateCaretRect();
        }
      };
      document.addEventListener('selectionchange', handleSelectionChange);
      return (): void => {
        document.removeEventListener('selectionchange', handleSelectionChange);
      };
    }, [detect, triggerRef, updateCaretRect]);

    // 滚动/缩放时刷新弹层定位
    useEffect((): (() => void) => {
      const handleScrollOrResize = (): void => {
        if (triggerRef.current) {
          updateCaretRect();
        }
      };
      // capture 以捕获编辑区容器滚动
      window.addEventListener('scroll', handleScrollOrResize, true);
      window.addEventListener('resize', handleScrollOrResize);
      return (): void => {
        window.removeEventListener('scroll', handleScrollOrResize, true);
        window.removeEventListener('resize', handleScrollOrResize);
      };
    }, [triggerRef, updateCaretRect]);

    useEffect((): void => {
      if (autoFocus && editorRef.current) {
        editorRef.current.focus();
      }
    }, [autoFocus]);

    useImperativeHandle(
      ref,
      (): MentionRef => ({
        clear: (): void => {
          editor.clear();
          closePopup();
        },
        focus: (): void => {
          if (editorRef.current) {
            editorRef.current.focus();
          }
        },
        getSegments: (): Segment[] => editor.getSegments(),
        isEmpty: (): boolean => isEmptySegments(editor.getSegments()),
      }),
      [editor, closePopup],
    );

    return (
      <div
        className={classNames(`${prefixClsName}-mention-wrapper`, { 'is-bare': bare }, className)}
        ref={wrapperRef}
      >
        <div
          ref={editorRef}
          className={`${prefixClsName}-mention-editor`}
          contentEditable={!disabled}
          suppressContentEditableWarning
          spellCheck={false}
          data-placeholder={placeholder}
          style={editorStyle}
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          onCompositionStart={handleCompositionStart}
          onCompositionEnd={handleCompositionEnd}
          onPaste={handlePaste}
          onBlur={closePopup}
        />
        <Popup
          ref={popupRef}
          visible={active}
          items={items}
          loading={loading}
          error={error}
          emptyText={emptyText}
          activeIndex={activeIndex}
          position={popupPosition}
          renderItem={renderItem}
          onSelect={selectItem}
          onMouseDown={handlePopupMouseDown}
        />
      </div>
    );
  }),
);

export default MentionContent;
