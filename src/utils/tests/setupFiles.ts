import { TextEncoder, TextDecoder } from 'util';

// jsdom lacks these; react-router v7 needs them
Object.assign(global, { TextEncoder, TextDecoder });

console.error = jest.fn();
console.warn = jest.fn();
