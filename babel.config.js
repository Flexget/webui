module.exports = function config(api) {
  api.cache(true);
  const presets = [
    [
      '@babel/preset-env',
      {
        modules: false,
      },
    ],
    ['@babel/preset-react', { runtime: 'automatic', importSource: '@emotion/react' }],
    '@babel/preset-typescript',
  ];
  const plugins = [
    '@emotion/babel-plugin',
    '@babel/plugin-syntax-dynamic-import',
    '@babel/plugin-proposal-nullish-coalescing-operator',
    '@babel/plugin-proposal-optional-chaining',
    '@babel/plugin-proposal-class-properties',
    'babel-plugin-polished',
  ];

  return {
    presets,
    plugins,
    env: {
      production: {
        plugins: ['transform-react-remove-prop-types'],
      },
      test: {
        presets: [
          [
            '@babel/preset-env',
            {
              modules: 'commonjs',
            },
          ],
        ],
        plugins: ['dynamic-import-node'],
      },
    },
  };
};
