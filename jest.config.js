// Minimal Jest setup for the Plate Spotter app.
// Uses Expo's official jest-expo preset (installed via `npx expo install`
// so versions stay SDK-compatible). Babel transforms TypeScript;
// type-checking stays in `npx tsc --noEmit`.
module.exports = {
  preset: "jest-expo",
  setupFiles: ["<rootDir>/jest.setup.js"],
};
