import { Skeleton as SkeletonBlock } from '@/shared/ui'

export default function WelcomePageSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <SkeletonBlock className="h-8 w-64" />
      <SkeletonBlock className="h-16 w-full max-w-3xl" />
      <div className="grid gap-6 lg:grid-cols-2">
        <SkeletonBlock className="h-56 w-full" />
        <SkeletonBlock className="h-56 w-full" />
      </div>
      <SkeletonBlock className="h-48 w-full" />
    </div>
  )
}
