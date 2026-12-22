const path = require('path');
const ForkTsCheckerWebpackPlugin = require('fork-ts-checker-webpack-plugin');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const { BundleAnalyzerPlugin } = require('webpack-bundle-analyzer');
const ReactRefreshWebpackPlugin = require('@pmmmwh/react-refresh-webpack-plugin');
const ReactRefreshTypeScript = require('react-refresh-typescript').default;
const MonacoEditorWebpackPlugin = require('monaco-editor-webpack-plugin');
const webpack = require('webpack');
const cfg = require('./package.json');

const __DEBUG__ = !!process.env.DEBUG;
const __DEV__ = process.env.NODE_ENV !== 'production';
const mode = __DEV__ ? 'development' : 'production';
const __VERSION__ = process.env.VERSION || cfg.version;

const entry = {
  main: './src/app.tsx',
};

const output = {
  path: __DEV__ ? __dirname : path.join(__dirname, 'dist', 'assets'),
  filename: __DEV__ ? '[name].bundle.js' : '[name].[chunkhash].js',
  publicPath: __DEV__ ? '/' : 'assets/',
  globalObject: 'this',
};

const htmlConfig = {
  title: 'FlexGet Manager',
  template: './src/index.ejs',
};

if (__DEV__) {
  htmlConfig.base = '/';
} else {
  htmlConfig.filename = '../index.html';
  htmlConfig.base = `{{ base_url }}/`;
}

const plugins = [
  new webpack.DefinePlugin({
    __DEV__,
    __VERSION__: JSON.stringify(__VERSION__),
  }),
  new ForkTsCheckerWebpackPlugin({
    typescript: {
      configFile: path.resolve('tsconfig.json'),
    },
  }),
  new HtmlWebpackPlugin(htmlConfig),
  new MonacoEditorWebpackPlugin({
    languages: ['yaml'],
    customLanguages: [
      {
        label: 'yaml',
        entry: 'monaco-yaml',
        worker: {
          id: 'monaco-yaml/yamlWorker',
          entry: 'monaco-yaml/yaml.worker',
        },
      },
    ],
  }),
  ...(__DEV__
    ? [new ReactRefreshWebpackPlugin()]
    : [
        new MiniCssExtractPlugin({
          filename: '[name].[chunkhash].css',
        }),
      ]),
  ...(__DEBUG__
    ? [new BundleAnalyzerPlugin({ analyzerMode: 'server' })]
    : []),
];

const devServer = {
  hot: true,
  historyApiFallback: true,
  // compression buffers output before flushing, which breaks the chunked
  // /api/server/log stream (oboe never sees a first byte, log page hangs
  // at "Connecting" forever)
  compress: false,
  proxy: [
    {
      context: ['/api'],
      target: process.env.SERVER || 'http://localhost:5050',
      // Left false deliberately: the FlexGet server builds absolute URLs
      // (e.g. JSON Schema `id`/`$ref`s served from /api/schema/*) from the
      // request's own Host header. With changeOrigin: true that header gets
      // rewritten to the proxy target's host, so those URLs point at the
      // backend directly - a different origin than the dev server, which
      // breaks any client-side code (like monaco-yaml's schema fetching)
      // that follows them, since it can't carry the session cookie
      // cross-origin. Leaving the browser's original Host header intact
      // makes the server emit same-origin URLs instead.
      changeOrigin: false,
    },
  ],
};

const config = {
  mode,
  entry,
  output,
  plugins,
  devtool: __DEV__ ? 'eval-source-map' : 'source-map',
  resolve: {
    extensions: ['.js', '.jsx', '.ts', '.tsx'],
    modules: [path.resolve('./src'), 'node_modules'],
    // Their package `exports` hide these paths, which we, monaco-worker-manager
    // and MonacoEditorWebpackPlugin's loader rule all rely on
    alias: {
      'monaco-editor/esm': path.resolve('node_modules/monaco-editor/esm'),
      'monaco-themes/themes': path.resolve('node_modules/monaco-themes/themes'),
    },
  },
  optimization: {
    sideEffects: true,
    runtimeChunk: 'single',
    splitChunks: {
      cacheGroups: {
        default: {
          chunks: 'async',
          minChunks: 2,
        },
        vendors: {
          test: /[\\/]node_modules[\\/]/,
          chunks: 'initial',
        },
      },
    },
  },
  module: {
    rules: [
      {
        test: /\.m?js$/,
        resolve: { fullySpecified: false },
      },
      {
        test: /\.tsx?$/,
        loader: 'ts-loader',
        exclude: /node_modules/,
        options: {
          // type checking runs in ForkTsCheckerWebpackPlugin
          transpileOnly: true,
          // must stay in sync with ReactRefreshWebpackPlugin (__DEV__ only)
          ...(__DEV__ && {
            getCustomTransformers: () => ({ before: [ReactRefreshTypeScript()] }),
          }),
        },
      },
      {
        test: /\.(woff2?|ttf|eot|svg|otf)(\?.*)?$/,
        type: 'asset/resource',
      },
      {
        test: /\.(gif|png|jpe?g)(\?.*)?$/,
        type: 'asset',
        parser: { dataUrlCondition: { maxSize: 8192 } },
      },
      {
        test: /\.css$/,
        use: [
          ...(__DEV__
            ? ['style-loader']
            : [
                {
                  loader: MiniCssExtractPlugin.loader,
                  options: { publicPath: '' },
                },
              ]),
          'css-loader',
        ],
      },
    ],
  },
  ...(__DEV__ ? { devServer } : {}),
};

module.exports = config;
