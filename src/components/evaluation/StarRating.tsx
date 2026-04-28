"use client"

import { Star } from "lucide-react"
import { cn } from "@/lib/utils"

interface StarRatingProps {
  value: number
  onChange: (value: number) => void
  size?: "sm" | "md" | "lg"
  readOnly?: boolean
}

export function StarRating({ value, onChange, size = "md", readOnly = false }: StarRatingProps) {
  const sizes = { sm: "size-4", md: "size-6", lg: "size-8" }
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => !readOnly && onChange(star)}
          disabled={readOnly}
          className={cn("transition-colors", !readOnly && "hover:scale-110")}
        >
          <Star
            className={cn(
              sizes[size],
              star <= value ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/40"
            )}
          />
        </button>
      ))}
    </div>
  )
}
