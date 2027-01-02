import { expect, it } from "vitest";
import { normalizeReference, formatReference } from "./appointmentReference";

it.each(["K7011XP2", "k701-1xp2", " K7Oi-lXp2 ", "K7oL-IxP2"])("formats accepted references %#", input => {
  expect(formatReference(normalizeReference(input))).toBe("K701-1XP2");
});

it.each([null, 12345678, "1234567", "123456789", "K7-M4X9P2", "1234 5678", "K7M4X9PU",
  "K7M4X9Pu", "１２３４５６７８", "1234567ı", "1234567ſ", "12345678-1234-4234-8234-123456789abc"])("rejects malformed or legacy input %#", input => {
  expect(normalizeReference(input)).toBe("");
});
