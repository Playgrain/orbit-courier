import tseslint from 'typescript-eslint';

const nondeterministic = ['sin', 'cos', 'tan', 'atan', 'atan2', 'asin', 'acos', 'hypot', 'pow', 'exp', 'log', 'random'];

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  ...tseslint.configs.recommended,
  {
    // The simulation must give the same result in every browser.
    files: ['src/sim/**/*.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        ...nondeterministic.map((property) => ({
          object: 'Math',
          property,
          message: 'Not deterministic across browsers. Use src/sim/trig.ts or basic arithmetic.',
        })),
      ],
      'no-restricted-globals': ['error', 'window', 'document', 'performance', 'Date', 'localStorage'],
      'no-restricted-syntax': [
        'error',
        { selector: "BinaryExpression[operator='**']", message: 'Use multiplication in the simulation.' },
      ],
    },
  },
);
