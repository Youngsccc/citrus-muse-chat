import type { ComponentType } from 'react';
import { lazy } from 'react';
import type { MentionProps } from '@src/types/mention';

// 懒加载包装；需要命令式 ref 的场景请直接导入 ./Content 真实组件
const Mention = lazy(
  () =>
    import(
      /* webpackChunkName: "Mention" */
      './Content'
    ),
) as ComponentType<MentionProps>;

export default Mention;
