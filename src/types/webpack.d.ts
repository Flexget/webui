// images
declare module '*.png';
declare module '*.svg';
declare module '*.gif';
declare module '*.jpg';

// fonts
declare module '*.eot';
declare module '*.woff';
declare module '*.woff2';
declare module '*.ttf';
declare module '*.otf';

// videos
declare module '*.mp4';

// styles
declare module '*.css';

// side-effect packages without bundled types
declare module 'typeface-roboto';

// internal monaco helper without types, see plugins/config/Editor.tsx
declare module 'monaco-editor/esm/vs/internal/common/workers';
