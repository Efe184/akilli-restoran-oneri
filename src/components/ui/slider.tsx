import { Slider as SliderPrimitive } from "@base-ui/react/slider"
import { cn } from "@/lib/utils"

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  thumbLabel,
  thumbValueText,
  ...props
}: SliderPrimitive.Root.Props & {
  /** Başparmağın erişilebilir adı (ekran okuyucu için). */
  thumbLabel?: string
  /** Başparmağın okunacak değer metni, ör. "1,5 km". */
  thumbValueText?: string
}) {
  const _values = Array.isArray(value)
    ? value
    : Array.isArray(defaultValue)
      ? defaultValue
      : [min, max]

  return (
    <SliderPrimitive.Root
      className={cn("data-horizontal:w-full data-vertical:h-full", className)}
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      thumbAlignment="edge"
      {...props}
    >
      <SliderPrimitive.Control className="relative flex min-h-11 w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col">
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="relative grow overflow-hidden rounded-full bg-fill-strong select-none data-horizontal:h-1.5 data-horizontal:w-full data-vertical:h-full data-vertical:w-1.5"
        >
          <SliderPrimitive.Indicator
            data-slot="slider-range"
            className="bg-primary select-none data-horizontal:h-full data-vertical:w-full"
          />
        </SliderPrimitive.Track>
        {Array.from({ length: _values.length }, (_, index) => (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            key={index}
            aria-label={thumbLabel}
            aria-valuetext={thumbValueText}
            className={cn(
              "relative block size-6 shrink-0 rounded-full bg-white shadow-[0_0.125rem_0.375rem_rgb(0_0_0/0.22),0_0_0_0.03125rem_rgb(0_0_0/0.08)] select-none",
              // Dokunma alanı 44px; basılınca başparmak hafifçe büyür (anlık tepki).
              "after:absolute after:-inset-2.5 transition-[scale,box-shadow] duration-150 ease-(--ease-out-soft) data-dragging:scale-110 active:scale-110 motion-reduce:scale-100",
              "focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50",
            )}
          />
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}

export { Slider }
