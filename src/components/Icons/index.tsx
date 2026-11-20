import React, { memo } from 'react';
import type { IconBaseProps, IconProps } from '@src/types/icon';

/** 图标基础容器，统一处理尺寸与无障碍属性 */
function IconBase(props: IconBaseProps): JSX.Element {
  const { defaultSize, size = defaultSize, className, title, viewBox, children } = props;
  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      className={className}
      aria-hidden={title == null ? true : undefined}
      role={title == null ? undefined : 'img'}
      aria-label={title}
    >
      {children}
    </svg>
  );
}

/** 引用图标 */
export const QuoteIcon = memo(function QuoteIcon(props: IconProps): JSX.Element {
  return (
    <IconBase {...props} viewBox="0 0 16 16" defaultSize={16}>
      <path
        d="M6.2 3.6c-2 1.2-3.2 3-3.2 5.1 0 1.8 1 3 2.6 3 1.4 0 2.4-.9 2.4-2.2 0-1.2-.8-2-2-2-.2 0-.4 0-.6.1.3-1.1 1.1-2 2.2-2.7L6.2 3.6Zm6.1 0c-2 1.2-3.2 3-3.2 5.1 0 1.8 1 3 2.6 3 1.4 0 2.4-.9 2.4-2.2 0-1.2-.8-2-2-2-.2 0-.4 0-.6.1.3-1.1 1.1-2 2.2-2.7l-1.4-1.3Z"
        fill="currentColor"
      />
    </IconBase>
  );
});

/** 更多图标 */
export const MoreIcon = memo(function MoreIcon(props: IconProps): JSX.Element {
  return (
    <IconBase {...props} viewBox="0 0 16 16" defaultSize={16}>
      <circle cx="3.5" cy="8" r="1.3" fill="currentColor" />
      <circle cx="8" cy="8" r="1.3" fill="currentColor" />
      <circle cx="12.5" cy="8" r="1.3" fill="currentColor" />
    </IconBase>
  );
});

/** 关闭图标 */
export const CloseIcon = memo(function CloseIcon(props: IconProps): JSX.Element {
  return (
    <IconBase {...props} viewBox="0 0 12 12" defaultSize={12}>
      <path
        d="M2.5 2.5l7 7m0-7l-7 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </IconBase>
  );
});

/** 向下箭头图标 */
export const ArrowDownIcon = memo(function ArrowDownIcon(props: IconProps): JSX.Element {
  return (
    <IconBase {...props} viewBox="0 0 16 16" defaultSize={14}>
      <path
        d="M8 2.5a.75.75 0 0 1 .75.75v6.94l2.72-2.72a.75.75 0 1 1 1.06 1.06l-4 4a.75.75 0 0 1-1.06 0l-4-4a.75.75 0 1 1 1.06-1.06l2.72 2.72V3.25A.75.75 0 0 1 8 2.5Z"
        fill="currentColor"
      />
    </IconBase>
  );
});

/** 向下折叠箭头图标 */
export const ChevronDownIcon = memo(function ChevronDownIcon(props: IconProps): JSX.Element {
  return (
    <IconBase {...props} viewBox="0 0 16 16" defaultSize={14}>
      <path
        d="M4.2 6.2a.75.75 0 0 1 1.06 0L8 8.94l2.74-2.74a.75.75 0 1 1 1.06 1.06L8.53 10.53a.75.75 0 0 1-1.06 0L4.2 7.26a.75.75 0 0 1 0-1.06Z"
        fill="currentColor"
      />
    </IconBase>
  );
});

/** 思考 / 灵感图标 */
export const SparkleIcon = memo(function SparkleIcon(props: IconProps): JSX.Element {
  return (
    <IconBase {...props} viewBox="0 0 16 16" defaultSize={16}>
      <path
        d="M8 1.5 9.35 4.6 12.5 6 9.35 7.4 8 10.5 6.65 7.4 3.5 6l3.15-1.4L8 1.5Z"
        fill="currentColor"
      />
      <path
        d="m12.6 10.2.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4Z"
        fill="currentColor"
        opacity="0.55"
      />
    </IconBase>
  );
});

/** 用户头像图标，作为靠右消息的默认头像 */
export const UserIcon = memo(function UserIcon(props: IconProps): JSX.Element {
  return (
    <IconBase {...props} viewBox="0 0 20 20" defaultSize={20}>
      <path
        d="M10 10a3.4 3.4 0 1 0 0-6.8A3.4 3.4 0 0 0 10 10Zm0 1.7c-3.1 0-5.6 1.85-5.6 4.13 0 .62.5 1.12 1.12 1.12h8.96c.62 0 1.12-.5 1.12-1.12 0-2.28-2.5-4.13-5.6-4.13Z"
        fill="currentColor"
      />
    </IconBase>
  );
});

/** 机器人头像图标，作为靠左消息的默认头像 */
export const RobotIcon = memo(function RobotIcon(props: IconProps): JSX.Element {
  return (
    <IconBase {...props} viewBox="0 0 20 20" defaultSize={20}>
      <path
        d="M10 2a1 1 0 0 1 1 1v1.2h1.2A3.8 3.8 0 0 1 16 8v6a3.8 3.8 0 0 1-3.8 3.8H7.8A3.8 3.8 0 0 1 4 14V8a3.8 3.8 0 0 1 3.8-3.8H9V3a1 1 0 0 1 1-1Zm-2.2 4A2.2 2.2 0 0 0 5.6 8.2V14a2.2 2.2 0 0 0 2.2 2.2h4.4a2.2 2.2 0 0 0 2.2-2.2V8.2A2.2 2.2 0 0 0 12.2 6H7.8Z"
        fill="currentColor"
      />
      <circle cx="7.8" cy="10" r="1.1" fill="currentColor" />
      <circle cx="12.2" cy="10" r="1.1" fill="currentColor" />
      <path
        d="M8 13.2h4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </IconBase>
  );
});
