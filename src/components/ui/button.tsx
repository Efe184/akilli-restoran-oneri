import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

// Dar ekranda görünür boyut küçük kalsa da dokunma alanı en az 44px olur (görünmez ::after alanı).
const TOUCH_TARGET =
  "relative max-md:after:absolute max-md:after:top-1/2 max-md:after:left-1/2 max-md:after:size-full max-md:after:min-h-11 max-md:after:min-w-11 max-md:after:-translate-1/2 max-md:after:content-['']"

const buttonVariants = cva(
  cn(
    "group/button inline-flex shrink-0 items-center justify-center rounded-control border border-transparent bg-clip-padding font-medium whitespace-nowrap outline-none select-none",
    // Basış tepkisi parmak değdiği anda gelir; bırakınca yumuşakça geri döner.
    "transition-[scale,background-color,color,box-shadow,opacity] duration-150 ease-(--ease-out-soft) active:not-aria-[haspopup]:scale-[0.97] active:duration-75 motion-reduce:active:scale-100",
    "focus-visible:ring-3 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-45 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    TOUCH_TARGET,
  ),
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-raised hover:bg-primary/90 active:bg-primary/85",
        // Saydam yüzey üstünde çerçeve yerine gri dolgu (Apple'ın "gray" düğmesi).
        outline: "bg-fill text-foreground hover:bg-fill-strong active:bg-fill-strong",
        tinted: "bg-tint text-tint-foreground hover:bg-primary/20 active:bg-primary/25",
        secondary: "bg-secondary text-secondary-foreground hover:bg-fill-strong",
        ghost: "text-foreground hover:bg-fill active:bg-fill-strong",
        destructive: "bg-destructive/10 text-destructive hover:bg-destructive/15 focus-visible:ring-destructive/30",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 gap-1.5 px-3.5 text-subhead font-semibold",
        xs: "h-7 gap-1 px-2.5 text-caption font-semibold [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-8 gap-1.5 px-3 text-footnote font-semibold [&_svg:not([class*='size-'])]:size-4",
        lg: "h-11 gap-2 px-4 text-body font-semibold",
        icon: "size-9",
        "icon-xs": "size-7 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-8",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
