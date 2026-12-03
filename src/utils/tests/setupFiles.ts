import { TextEncoder, TextDecoder } from 'util';

// jsdom lacks these; react-router v7 needs them
Object.assign(global, { TextEncoder, TextDecoder });

// eslint-disable-next-line no-console,@typescript-eslint/unbound-method
console.error = jest.fn();
// eslint-disable-next-line no-console,@typescript-eslint/unbound-method
console.warn = jest.fn();
