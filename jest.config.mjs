const config = {
    cacheDirectory: '.cache',
    collectCoverageFrom: ['**/*.(t|j)s'],
    coverageDirectory: '.coverage',
    coveragePathIgnorePatterns: ['types.ts'],
    moduleDirectories: ['node_modules'],
    moduleNameMapper: {},
    prettierPath: null,
    roots: ['src', 'test-sources'],
    setupFiles: [],
    testEnvironment: 'node',
    testRegex: '.*\\.spec\\.ts$',
    testTimeout: 10_000,
    transform: {
        '^.+\\.ts$': ['ts-jest', { tsconfig: 'tsconfig.build-test.json', useESM: true }],
    },
    transformIgnorePatterns: ['node_modules'],
};

export default config;
