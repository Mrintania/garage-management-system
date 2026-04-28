import { describe, it, expect } from "vitest"
import { toThaiDate, toThaiDateShort } from "@/lib/thai-date"

describe("thai-date", () => {
  it("converts date to Buddhist Era", () => {
    const date = new Date("2025-04-17")
    const result = toThaiDate(date)
    expect(result).toContain("2568")
  })

  it("short format includes year", () => {
    const date = new Date("2025-01-01")
    const result = toThaiDateShort(date)
    expect(result).toContain("68")
  })
})
