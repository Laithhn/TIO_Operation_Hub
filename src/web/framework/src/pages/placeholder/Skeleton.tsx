import { Card, CardContent, CardHeader, Skeleton as SkeletonBlock } from '@/shared/ui'

export default function PlaceholderPageSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <SkeletonBlock className="h-8 w-48" />
      <Card>
        <CardHeader>
          <SkeletonBlock className="h-5 w-40" />
        </CardHeader>
        <CardContent>
          <SkeletonBlock className="h-4 w-full" />
        </CardContent>
      </Card>
    </div>
  )
}
