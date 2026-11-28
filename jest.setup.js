// react-native-safe-area-context needs a native module that Jest does
// not have. Use the mock the package ships for tests.
jest.mock("react-native-safe-area-context", () =>
  require("react-native-safe-area-context/jest/mock").default
);
