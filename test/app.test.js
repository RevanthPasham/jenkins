const { add } = require('../src/app');

test('adds numbers', () => {
  expect(add(2, 3)).toBe(5);
});
