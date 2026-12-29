import { avatarColor, initials } from "./avatar";

test.each([
  ["Ada Lovelace", "AL"],
  ["Ada", "A"],
  ["  Ada   Lovelace  King", "AL"],
  ["", ""],
  [undefined, ""],
])("initials of %p", (name, expected) => {
  expect(initials(name)).toBe(expected);
});

test("the color is valid for every name and stable", () => {
  for (const name of ["Ada Lovelace", "Al", "สมชาย ใจดี", "", undefined]) {
    expect(avatarColor(name)).toMatch(/^hsl\(\d{1,3}, 60%, 30%\)$/);
    expect(avatarColor(name)).toBe(avatarColor(name));
  }
});
