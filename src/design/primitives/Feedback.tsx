'use client';

/**
 * Canonical feedback primitives. Implementations live in ./feedback/* (verbatim
 * originals); legacy `@/components/ui` paths are compatibility facades.
 */
export {
  InlineAlert,
  Alert,
  ErrorState,
  LoadingState,
  PermissionState,
  ConnectionState,
} from './feedback/Feedback';
export type { AlertVariant } from './feedback/Feedback';
export { default as EmptyState } from './feedback/EmptyState';
export { Spinner } from './feedback/Spinner';
export { default as Skeleton, SkeletonText } from './feedback/Skeleton';
export type { SkeletonProps, SkeletonTextProps } from './feedback/Skeleton';
export { default as Progress } from './feedback/Progress';
export type { ProgressProps } from './feedback/Progress';
