// Jest setup: in-memory AsyncStorage so contexts that persist data can run in tests.
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
