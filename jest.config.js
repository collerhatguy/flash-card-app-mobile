/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // Loads Reanimated's and Worklets' JS implementations instead of native ones.
  resolver: 'react-native-reanimated/jest/resolver',
  setupFiles: ['<rootDir>/jest.setup.js'],
  // Before every test: clear calls/results and remove mock implementations
  // from every jest.fn() / jest.mock() mock.
  resetMocks: true,
  // Before every test: put the original back for every jest.spyOn() spy.
  restoreMocks: true,
}
