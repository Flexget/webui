import YAML from 'yaml';

export const extractSection = (fullYaml: string, path: string[]): string =>
  YAML.stringify(YAML.parseDocument(fullYaml).getIn(path) ?? {});

export const mergeSection = (fullYaml: string, path: string[], fragmentYaml: string): string => {
  const doc = YAML.parseDocument(fullYaml);
  const fragment = YAML.parseDocument(fragmentYaml);
  const contents = fragment.contents ?? new YAML.Scalar(null);

  // Document comments need a node to travel with when embedding the fragment.
  if (fragment.commentBefore) {
    // Keep the blank line separating the document comment from its contents.
    contents.commentBefore = contents.commentBefore
      ? `${fragment.commentBefore}\n\n${contents.commentBefore}`
      : `${fragment.commentBefore}\n`;
  }
  if (fragment.comment) {
    contents.comment = contents.comment
      ? `${contents.comment}\n${fragment.comment}`
      : fragment.comment;
  }

  doc.setIn(path, contents);
  return doc.toString();
};

export const removeSection = (fullYaml: string, path: string[]): string => {
  const doc = YAML.parseDocument(fullYaml);
  doc.deleteIn(path);
  return doc.toString();
};

export const caseInsensitiveSort = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: 'base' });
