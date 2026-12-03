import YAML from 'yaml';

// @types/yaml only covers the yaml@1.2-era Document API; getIn/setIn/deleteIn
// were added later and exist at runtime (this repo is on yaml@1.7.2) but
// aren't declared in the types package, hence this local shim.
interface YamlDocument {
  contents: unknown;
  getIn(path: string[]): unknown;
  setIn(path: string[], value: unknown): void;
  deleteIn(path: string[]): void;
  toString(): string;
}

const parseDoc = (text: string) => YAML.parseDocument(text) as unknown as YamlDocument;

export const extractSection = (fullYaml: string, path: string[]): string =>
  YAML.stringify(parseDoc(fullYaml).getIn(path) ?? {});

export const mergeSection = (fullYaml: string, path: string[], fragmentYaml: string): string => {
  const doc = parseDoc(fullYaml);
  doc.setIn(path, parseDoc(fragmentYaml).contents);
  return doc.toString();
};

export const removeSection = (fullYaml: string, path: string[]): string => {
  const doc = parseDoc(fullYaml);
  doc.deleteIn(path);
  return doc.toString();
};

export const caseInsensitiveSort = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: 'base' });
