import type * as React from 'react'
import { Skeleton } from './Skeleton'
import { Typography } from './Typography'

export interface LoadableProps {
  isLoading: boolean
  isEmpty: boolean
  emptyMessage: string
  children: React.ReactNode
}

/** Loading / empty / content 3-way switch for any list-shaped section - avoids a nested ternary
 * at each call site and keeps the three states rendering identically everywhere they're used. */
export function Loadable({ isLoading, isEmpty, emptyMessage, children }: Readonly<LoadableProps>) {
  if (isLoading) return <Skeleton className="h-40 w-full" />
  if (isEmpty) {
    return (
      <Typography variant="body" className="py-8 text-center text-muted-foreground">
        {emptyMessage}
      </Typography>
    )
  }
  return <div className="flex flex-col gap-4">{children}</div>
}
