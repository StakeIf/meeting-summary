import { vi } from "vitest";

vi.mock("server-only", () => ({}));

delete process.env.AI_API_KEY;
delete process.env.AI_BASE_URL;
delete process.env.AI_MODEL;

globalThis.fetch = async () => {
  throw new Error("Укажите мок fetch для этого автотеста.");
};
