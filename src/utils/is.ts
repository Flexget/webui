type Func = (...args: any[]) => any;

const is = {
  undef: (v: unknown): v is undefined => v === null || v === undefined,
  notUndef: (v: unknown) => v !== null && v !== undefined,
  func: (f: unknown): f is Func => typeof f === 'function',
  number: (n: unknown): n is number => typeof n === 'number',
  string: (s: unknown): s is string => typeof s === 'string',
  object: (obj: unknown): obj is object =>
    Boolean(obj) && !Array.isArray(obj) && typeof obj === 'object',
};

export default is;
