import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { prefixClsName } from '@src/constants';
import { classNames } from '@src/utils/classNames';
import { MoreIcon, QuoteIcon } from '@src/components/Icons';
import type { MessageAction } from '@src/types/message';
import type { MenuPosition, MessageToolbarProps } from '@src/types/list';

const MENU_WIDTH = 160;
const MENU_GAP = 6;
const MENU_VIEWPORT_MARGIN = 8;
const MENU_ITEM_HEIGHT = 32;
const MENU_PADDING = 8;
const MENU_MAX_HEIGHT = 240;

/**
 * 消息工具栏：默认仅保留“引用”入口，
 * 配置了更多菜单项时追加“更多”入口，菜单通过 Portal 渲染避免被滚动容器裁切。
 */
const MessageToolbar = memo(function MessageToolbar(props: MessageToolbarProps): JSX.Element {
  const { more, onQuote, onAction } = props;
  const [open, setOpen] = useState<boolean>(false);
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const closeMenu = useCallback((): void => {
    setOpen(false);
  }, []);

  const updateMenuPosition = useCallback((): void => {
    const trigger = triggerRef.current;
    if (!trigger || typeof window === 'undefined') {
      return;
    }
    const rect = trigger.getBoundingClientRect();
    const estimatedHeight = Math.min(
      more.length * MENU_ITEM_HEIGHT + MENU_PADDING,
      MENU_MAX_HEIGHT,
    );
    const maxLeft = Math.max(
      MENU_VIEWPORT_MARGIN,
      window.innerWidth - MENU_WIDTH - MENU_VIEWPORT_MARGIN,
    );
    const left = Math.min(Math.max(MENU_VIEWPORT_MARGIN, rect.left), maxLeft);
    const canOpenBelow = rect.bottom + MENU_GAP + estimatedHeight <= window.innerHeight;
    const top = canOpenBelow
      ? rect.bottom + MENU_GAP
      : Math.max(MENU_VIEWPORT_MARGIN, rect.top - estimatedHeight - MENU_GAP);
    setMenuPosition({ top, left });
  }, [more.length]);

  const handleToggleMore = useCallback((): void => {
    if (open) {
      closeMenu();
      return;
    }
    updateMenuPosition();
    setOpen(true);
  }, [open, closeMenu, updateMenuPosition]);

  const handleMoreAction = useCallback(
    (action: MessageAction): void => {
      if (action.disabled) {
        return;
      }
      if (onAction) {
        onAction(action);
      }
      closeMenu();
    },
    [onAction, closeMenu],
  );

  // 菜单打开时监听外部点击、Esc、滚动与窗口缩放
  useEffect((): (() => void) | undefined => {
    if (!open) {
      return undefined;
    }

    const handleDocumentMouseDown = (event: MouseEvent): void => {
      const target = event.target as Node | null;
      if (!target) {
        return;
      }
      if (menuRef.current && menuRef.current.contains(target)) {
        return;
      }
      if (triggerRef.current && triggerRef.current.contains(target)) {
        return;
      }
      closeMenu();
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        closeMenu();
      }
    };

    document.addEventListener('mousedown', handleDocumentMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', closeMenu);
    window.addEventListener('scroll', closeMenu, true);

    return (): void => {
      document.removeEventListener('mousedown', handleDocumentMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', closeMenu);
      window.removeEventListener('scroll', closeMenu, true);
    };
  }, [open, closeMenu]);

  return (
    <div
      className={classNames(`${prefixClsName}-message-toolbar`, {
        [`${prefixClsName}-message-toolbar--visible`]: open,
      })}
    >
      <button
        type="button"
        className={`${prefixClsName}-message-action`}
        title="引用"
        aria-label="引用"
        disabled={!onQuote}
        onClick={onQuote}
      >
        <QuoteIcon />
      </button>

      {more.length > 0 && (
        <button
          ref={triggerRef}
          type="button"
          className={`${prefixClsName}-message-action`}
          title="更多"
          aria-label="更多"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={handleToggleMore}
        >
          <MoreIcon />
        </button>
      )}

      {open &&
        menuPosition != null &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            className={`${prefixClsName}-message-more-menu`}
            style={{
              top: menuPosition.top,
              left: menuPosition.left,
              width: MENU_WIDTH,
              maxHeight: MENU_MAX_HEIGHT,
            }}
            role="menu"
          >
            {more.map((action): JSX.Element => {
              return (
                <button
                  key={action.key}
                  type="button"
                  className={classNames(`${prefixClsName}-message-more-item`, {
                    [`${prefixClsName}-message-more-item--active`]: action.active,
                  })}
                  role="menuitem"
                  title={action.title}
                  disabled={action.disabled}
                  onClick={(): void => handleMoreAction(action)}
                >
                  {action.icon != null && (
                    <span className={`${prefixClsName}-message-more-item-icon`}>{action.icon}</span>
                  )}
                  <span className={`${prefixClsName}-message-more-item-label`}>{action.label}</span>
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
});

export default MessageToolbar;
