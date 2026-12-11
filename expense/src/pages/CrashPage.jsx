import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const CrashPage = () => {
  const [shouldCrash, setShouldCrash] = useState(false)

  if (shouldCrash) {
    throw new Error('Intentional crash test on CrashPage!')
  }

  return (
    <div className="max-w-md mx-auto py-8 pb-16 md:pb-8">
      <Card className="bg-zinc-950 border-neutral-800 text-white">
        <CardHeader>
          <CardTitle>Error Boundary Test Page</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-neutral-400">
            Click below to trigger a runtime error inside this page only. The
            rest of the app navigation stays working.
          </p>
          <Button
            type="button"
            onClick={() => setShouldCrash(true)}
            className="bg-red-600 hover:bg-red-500 text-white font-bold"
          >
            Trigger Page Crash 💥
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

export default CrashPage