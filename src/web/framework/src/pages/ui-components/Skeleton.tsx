import { Skeleton as SkeletonBlock } from '@/shared/ui'

export default function UiComponentsPageSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <SkeletonBlock className="h-8 w-48" />
      <SkeletonBlock className="h-32 w-full" />
    </div>
  )
}
