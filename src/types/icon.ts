import type { ReactNode } from 'react';

/**
 * 图标统一入参。
 * 图标颜色统一使用 currentColor，通过外层 color 控制。
 */
export interface IconProps {
  /** 图标尺寸（宽高一致），默认使用图标设计尺寸 */
  size?: number;
  /** 自定义类名 */
  className?: string;
  /** 无障碍标题；传入后图标作为图片暴露给辅助技术，不传则对辅助技术隐藏 */
  title?: string;
}

/** 图标基础容器入参 */
export interface IconBaseProps extends IconProps {
  /** SVG 视窗 */
  viewBox: string;
  /** 未指定 size 时使用的设计尺寸 */
  defaultSize: number;
  children: ReactNode;
}
