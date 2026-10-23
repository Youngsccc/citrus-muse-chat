import type { ComponentType } from 'react';
import { lazy } from 'react';
import type { ComposerProps } from '@src/types/composer';

const Composer = lazy(
  () =>
    import(
      /* webpackChunkName: "Composer" */
      './Content'
    ),
) as ComponentType<ComposerProps>;

export default Composer;
