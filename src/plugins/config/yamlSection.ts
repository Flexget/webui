import YAML, { CST } from 'yaml';

const isBlock = (token?: CST.Token | null): token is CST.BlockMap | CST.BlockSequence =>
  token?.type === 'block-map' || token?.type === 'block-seq';

// When a block ends with a comment, yaml also attaches the less indented
// comments after it, which describe the next item. They would then be edited
// or deleted along with the wrong section, so hand them back to the parent.
const returnTrailingComments = (block: CST.BlockMap | CST.BlockSequence) => {
  const items = block.items as CST.CollectionItem[];
  items.slice().forEach((item, i) => {
    const child = item.value;
    if (!isBlock(child)) return;
    returnTrailingComments(child);

    const last = child.items[child.items.length - 1];
    if (last.key || last.sep || last.value) return;
    const { start } = last;
    const firstOuter = start.findIndex(t => t.type === 'comment' && t.indent < child.indent);
    if (firstOuter < 0) return;

    // Blank lines above the comment go with it, but not the previous line's end
    const previous = start
      .slice(0, firstOuter)
      .map(t => t.type)
      .lastIndexOf('comment');
    const moved = start.splice(previous < 0 ? 0 : previous + 2);
    if (!start.length) child.items.pop();
    if (items[i + 1]) items[i + 1].start.unshift(...moved);
    else items.push({ start: moved });
  });
};

// YAML.parseDocument, with trailing comments kept in the section they belong to
const parseDoc = (text: string) => {
  const tokens = [...new YAML.Parser().parse(text)];
  tokens.forEach(token => {
    if (token.type === 'document' && isBlock(token.value)) returnTrailingComments(token.value);
  });
  const [doc, extra] = new YAML.Composer().compose(tokens, true, text.length);
  if (extra) {
    // As parseDocument does: makes toString() throw rather than drop the rest
    doc.errors.push(
      new YAML.YAMLParseError([0, 0], 'MULTIPLE_DOCS', 'Source contains multiple documents'),
    );
  }
  return doc;
};

export const extractSection = (fullYaml: string, path: string[]): string =>
  YAML.stringify(parseDoc(fullYaml).getIn(path) ?? {});

export const mergeSection = (fullYaml: string, path: string[], fragmentYaml: string): string => {
  const doc = parseDoc(fullYaml);
  const fragment = parseDoc(fragmentYaml);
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
  const doc = parseDoc(fullYaml);
  doc.deleteIn(path);
  return doc.toString();
};

export const caseInsensitiveSort = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: 'base' });
