"use client"

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cn } from "@/lib/utils"

function Tabs({ className, ...props }: TabsPrimitive.Root.Props) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn("flex flex-col", className)} {...props} />
}

/**
 * iOS tarzı parçalı kontrol: gri bir oluk ve seçili sekmenin altında kayan bir "başparmak".
 * Başparmak Base UI'nin ölçtüğü konum değişkenleriyle yalnızca `translate` ve `width` üzerinden kayar.
 */
function TabsList({ className, children, ...props }: TabsPrimitive.List.Props) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        "relative grid h-9 auto-cols-fr grid-flow-col items-stretch rounded-control bg-fill p-0.5 max-md:h-11",
        className,
      )}
      {...props}
    >
      <TabsPrimitive.Indicator
        data-slot="tabs-indicator"
        className={cn(
          "absolute top-0.5 bottom-0.5 left-0 w-(--active-tab-width) translate-x-(--active-tab-left) rounded-[calc(var(--radius-control)-0.125rem)] bg-card shadow-raised dark:bg-[#3a3a3c]",
          "transition-[translate,width] duration-300 ease-(--ease-out-soft) motion-reduce:transition-none",
        )}
      />
      {children}
    </TabsPrimitive.List>
  )
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "relative z-10 inline-flex min-w-0 items-center justify-center gap-1.5 rounded-[calc(var(--radius-control)-0.125rem)] px-2 text-footnote font-semibold whitespace-nowrap text-muted-foreground outline-none select-none",
        "transition-[color,opacity,scale] duration-200 hover:not-data-active:text-foreground active:scale-[0.97] active:opacity-70 motion-reduce:active:scale-100",
        "data-active:text-primary focus-visible:ring-3 focus-visible:ring-ring/60",
        "disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return <TabsPrimitive.Panel data-slot="tabs-content" className={cn("flex-1 outline-none", className)} {...props} />
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
