/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // Before every test: clear calls/results and remove mock implementations
  // from every jest.fn() / jest.mock() mock.
  resetMocks: true,
  // Before every test: put the original back for every jest.spyOn() spy.
  restoreMocks: true,
}
