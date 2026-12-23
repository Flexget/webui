const cfg = require('./package.json');

module.exports = {
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/{app,Root}.tsx',
    '!src/utils/*.{ts,tsx}',
    '!**/node_modules/**',
    '!**/dist/**',
    '!src/**/fixtures.{ts,tsx}',
    '!src/plugins/*/index.ts',
    '!src/plugins/lists/{entry,movies,pending}/index.ts',
    '!src/core/operations/index.ts',
  ],
  coverageThreshold: {
    global: {
      functions: 60,
      lines: 80,
      statements: 80,
      branches: 60,
    },
  },
  globals: {
    __DEV__: false,
    __VERSION__: cfg.version,
  },
  transform: {
    // .js only for @faker-js/faker v10, which is ESM-only (see transformIgnorePatterns)
    '^.+\\.[jt]sx?$': [
      'ts-jest',
      { tsconfig: 'tsconfig.jest.json', diagnostics: { warnOnly: true } },
    ],
  },
  transformIgnorePatterns: ['/node_modules/(?!@faker-js/)'],
  moduleFileExtensions: ['js', 'jsx', 'ts', 'tsx'],
  moduleDirectories: ['node_modules', 'src'],
  moduleNameMapper: {
    // jsdom selects YAML's browser ESM export; Jest needs its CommonJS entry.
    '^yaml$': require.resolve('yaml'),
    '\\.css$': 'identity-obj-proxy',
    '\\.(gif|ttf|eot|svg|png)$': '<rootDir>/src/__mocks__/fileMock.ts',
    '^@monaco-editor/react$': '<rootDir>/src/__mocks__/monacoEditor.tsx',
    '^monaco-editor(/.*)?$': '<rootDir>/src/__mocks__/monaco-editor.ts',
    '^monaco-yaml$': '<rootDir>/src/__mocks__/monacoYaml.ts',
    // not reachable through the package's `exports`
    '^monaco-themes/themes/(.*)$': '<rootDir>/node_modules/monaco-themes/themes/$1',
  },
  snapshotSerializers: ['@emotion/jest/serializer'],
  setupFiles: ['<rootDir>/src/utils/tests/setupFiles.ts'],
  setupFilesAfterEnv: ['@testing-library/jest-dom', 'jest-extended/all'],
  testEnvironment: 'jsdom',
  testEnvironmentOptions: { url: 'http://localhost/' },
};
