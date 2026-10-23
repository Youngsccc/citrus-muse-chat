import { useLayoutEffect, useState } from 'react';
import type { PopupPosition, UsePopupPositionArgs } from '@src/types/mention';

const POPUP_GAP = 8;
const FALLBACK_POPUP_WIDTH = 220;
const FALLBACK_POPUP_HEIGHT = 160;

/** 依据光标矩形计算弹层绝对定位：水平钳制 + 底部空间不足时翻转到光标上方 */
export function usePopupPosition(args: UsePopupPositionArgs): PopupPosition | null {
  const { wrapperRef, popupRef, caretRect, open, popupMaxHeight, recalcKey } = args;
  const [position, setPosition] = useState<PopupPosition | null>(null);

  useLayoutEffect((): void => {
    if (!open || !caretRect) {
      setPosition(null);
      return;
    }
    const wrapper = wrapperRef.current;
    const popup = popupRef.current;
    if (!wrapper || !popup) {
      return;
    }
    const wrapperRect = wrapper.getBoundingClientRect();
    const popupWidth = popup.offsetWidth || FALLBACK_POPUP_WIDTH;
    // 用 scrollHeight 测量自然内容高度，避免被上一次写入的 max-height 钳制形成反馈循环
    const popupHeight = Math.min(popup.scrollHeight || FALLBACK_POPUP_HEIGHT, popupMaxHeight);
    const viewportHeight = window.innerHeight;

    const left = Math.max(
      0,
      Math.min(caretRect.left - wrapperRect.left, wrapperRect.width - popupWidth),
    );
    // 以输入容器（wrapper）下方空间决定展开方向：容器贴近视口底部时向上展开，
    // 避免弹层向下探出输入框底边、贴到页面边缘被裁切
    const spaceBelowWrapper = viewportHeight - wrapperRect.bottom;
    const placement: 'top' | 'bottom' = spaceBelowWrapper >= popupHeight ? 'bottom' : 'top';
    let top: number;
    let maxHeight: number;
    if (placement === 'bottom') {
      top = caretRect.bottom - wrapperRect.top + POPUP_GAP;
      maxHeight = Math.max(
        0,
        Math.min(viewportHeight - caretRect.bottom - POPUP_GAP, popupMaxHeight),
      );
    } else if (caretRect.top - wrapperRect.top - POPUP_GAP >= popupHeight) {
      // 光标上方编辑区内空间足够：完全在编辑区内向上展开
      top = caretRect.top - wrapperRect.top - POPUP_GAP - popupHeight;
      maxHeight = Math.min(popupHeight, popupMaxHeight);
    } else {
      // 空间不足（如贴靠视口底部的输入框首行）：整体上移到编辑区上方展开，
      // 底部与编辑区上沿保持 POPUP_GAP 距离，避免白色弹层压住外层输入框的上边框
      maxHeight = Math.min(popupHeight, popupMaxHeight, Math.max(0, wrapperRect.top - POPUP_GAP));
      top = -maxHeight - POPUP_GAP;
    }

    setPosition({ left, top, maxHeight, placement });
  }, [open, caretRect, wrapperRef, popupRef, popupMaxHeight, recalcKey]);

  return position;
}
