import YAML from 'yaml';

export const extractSection = (fullYaml: string, path: string[]): string =>
  YAML.stringify(YAML.parseDocument(fullYaml).getIn(path) ?? {});

export const mergeSection = (fullYaml: string, path: string[], fragmentYaml: string): string => {
  const doc = YAML.parseDocument(fullYaml);
  doc.setIn(path, YAML.parseDocument(fragmentYaml).contents);
  return doc.toString();
};

export const removeSection = (fullYaml: string, path: string[]): string => {
  const doc = YAML.parseDocument(fullYaml);
  doc.deleteIn(path);
  return doc.toString();
};

export const caseInsensitiveSort = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: 'base' });
