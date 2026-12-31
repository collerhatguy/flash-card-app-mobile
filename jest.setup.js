// Native gesture and animation modules don't exist under Jest: use the
// libraries' own test setups.
require('react-native-gesture-handler/jestSetup')
require('react-native-reanimated').setUpTests()

// Under Jest, Worklets loads its web build, where getUIRuntimeHolder throws.
// Gesture Handler asks for it on startup but its mocks never use the result.
jest.mock('react-native-worklets', () => ({
  ...jest.requireActual('react-native-worklets'),
  getUIRuntimeHolder: () => ({}),
}))
