import { describe, it, expect } from "vitest";
import { billedSeconds } from "./billing";
import { callSchema } from "./schema";
describe("call accounting", () => {
  it("never charges a connection that was not established", () =>
    expect(billedSeconds(undefined, 0, 100000, 360)).toBe(0));
  it("rounds a connected call up to a whole second", () =>
    expect(billedSeconds(1000, 6000, 6500, 360)).toBe(6));
  it("caps billing at the agreed duration even if shutdown is delayed", () =>
    expect(billedSeconds(1000, 500000, 600000, 180)).toBe(180));
  it("does not charge for long gaps after a browser disappears", () =>
    expect(billedSeconds(1000, 11000, 90000, 360)).toBe(18));
  it("never produces negative charges", () =>
    expect(billedSeconds(5000, 5000, 4000, 180)).toBe(0));
});
describe("server call validation", () => {
  const valid = {
    character: "santa",
    children: [
      { id: "test", name: "Alex", age: 6, wish: "A toy train", deed: "" },
    ],
    language: "en",
  };
  it("accepts calls without profiles or a parent consent field", () => {
    expect(callSchema.safeParse({ ...valid, children: [] }).success).toBe(
      true,
    );
    expect(
      callSchema.safeParse({ ...valid, character: "elsa", children: [] })
        .success,
    ).toBe(true);
  });
  it("rejects unknown characters and excessive profile data", () => {
    expect(
      callSchema.safeParse({ ...valid, character: "unknown" }).success,
    ).toBe(false);
    expect(
      callSchema.safeParse({
        ...valid,
        children: [{ ...valid.children[0], wish: "x".repeat(251) }],
      }).success,
    ).toBe(false);
  });
  it("accepts a valid family with siblings", () =>
    expect(
      callSchema.safeParse({
        ...valid,
        children: [
          ...valid.children,
          { ...valid.children[0], id: "two", name: "Sam" },
        ],
      }).success,
    ).toBe(true));
});
