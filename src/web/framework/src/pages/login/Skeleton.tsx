import { Card, CardContent, CardHeader, Skeleton as SkeletonBlock } from '@/shared/ui'

export default function LoginPageSkeleton() {
  return (
    <div className="flex min-h-full flex-col bg-background">
      <div className="flex justify-end gap-2 p-4">
        <SkeletonBlock className="h-10 w-36" />
        <SkeletonBlock className="size-10" />
      </div>
      <div className="flex flex-1 items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="items-center">
            <SkeletonBlock className="mb-2 size-16 rounded-full" />
            <SkeletonBlock className="h-7 w-40" />
            <SkeletonBlock className="mt-1 h-4 w-56" />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <SkeletonBlock className="h-10 w-full" />
            <SkeletonBlock className="h-10 w-full" />
            <SkeletonBlock className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
