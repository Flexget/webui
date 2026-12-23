import YAML from 'yaml';
import { extractSection, mergeSection, removeSection } from './yamlSection';

const fullYaml = `# top comment
web_server:
  bind: 0.0.0.0
tasks:
  my-task:
    rss: http://example.com/feed # keep me
  other-task:
    rss: http://example.com/other
`;

describe('plugins/config/yamlSection', () => {
  it('extracts a top-level section as its own yaml text', () => {
    expect(extractSection(fullYaml, ['web_server'])).toContain('bind: 0.0.0.0');
  });

  it('extracts a single item within a nested section', () => {
    const fragment = extractSection(fullYaml, ['tasks', 'my-task']);
    expect(fragment).toContain('rss: http://example.com/feed');
    expect(fragment).toContain('keep me');
  });

  it('returns an empty mapping for a path that does not exist', () => {
    expect(extractSection(fullYaml, ['schedules'])).toBe('{}\n');
  });

  it.each(['false', '0', '""'])('preserves the scalar %s when extracting a section', value => {
    expect(YAML.parse(extractSection(`value: ${value}\n`, ['value']))).toEqual(YAML.parse(value));
  });

  it('merges an edited fragment back without disturbing the rest of the document', () => {
    const merged = mergeSection(fullYaml, ['tasks', 'my-task'], 'rss: http://example.com/new\n');

    expect(merged).toContain('# top comment');
    expect(merged).toContain('rss: http://example.com/new');
    expect(merged).toContain('other-task');
    expect(merged).toContain('rss: http://example.com/other');
    expect(merged).not.toContain('keep me');
  });

  it.each(['tasks', 'templates'])('preserves body comments through repeated %s saves', section => {
    const original = `# full config comment
${section}:
  my-task:
    # Feed for X

    rss: x # inline comment
    # disabled: true
  sibling:
    rss: y # sibling comment
`;
    const path = [section, 'my-task'];
    const expectedFragment = '# Feed for X\n\nrss: x # inline comment\n# disabled: true\n';
    let merged = original;

    for (let save = 0; save < 3; save++) {
      merged = mergeSection(merged, path, extractSection(merged, path));

      expect(extractSection(merged, path)).toBe(expectedFragment);
      expect(YAML.parse(merged)).toEqual(YAML.parse(original));
      expect(merged).toContain('  my-task:\n    # Feed for X\n\n    rss: x');
      expect(merged).toContain('    # disabled: true\n  sibling:');
      for (const comment of [
        '# full config comment',
        '# Feed for X',
        '# inline comment',
        '# disabled: true',
        '# sibling comment',
      ]) {
        expect(merged.split(comment)).toHaveLength(2);
      }
    }
  });

  it('keeps document comments alongside comments on the first mapping key', () => {
    const fragment = '# document header\n\n---\n# first key\nrss: x # inline\n# document footer\n';
    const merged = mergeSection(fullYaml, ['tasks', 'my-task'], fragment);

    expect(extractSection(merged, ['tasks', 'my-task'])).toBe(
      '# document header\n\n# first key\nrss: x # inline\n# document footer\n',
    );
  });

  it('keeps document comments alongside scalar node comments', () => {
    const fragment =
      '# document header\n\n---\n# scalar heading\nfalse # inline\n# document footer\n';
    const merged = mergeSection(fullYaml, ['tasks', 'my-task'], fragment);

    expect(YAML.parse(merged).tasks['my-task']).toBe(false);
    const comments = ['# document header', '# scalar heading', '# inline', '# document footer'];
    let previous = -1;
    for (const comment of comments) {
      expect(merged.split(comment)).toHaveLength(2);
      expect(merged.indexOf(comment)).toBeGreaterThan(previous);
      previous = merged.indexOf(comment);
    }
  });

  it('preserves comments when merging an empty mapping', () => {
    const merged = mergeSection(
      fullYaml,
      ['tasks', 'my-task'],
      '# empty mapping\n\n{}\n# disabled: true\n',
    );

    expect(YAML.parse(merged).tasks['my-task']).toEqual({});
    const extracted = extractSection(merged, ['tasks', 'my-task']);
    expect(extracted).toContain('# empty mapping\n\n{}');
    expect(extracted.split('# disabled: true')).toHaveLength(2);
  });

  it('preserves a comment-only fragment as a null value', () => {
    const merged = mergeSection(fullYaml, ['tasks', 'my-task'], '# disabled: true\n');

    expect(YAML.parse(merged).tasks['my-task']).toBeNull();
    expect(merged).toContain('    # disabled: true');
    expect(merged.split('# disabled: true')).toHaveLength(2);
  });

  it.each([
    { description: 'empty', fragment: '', value: null },
    { description: 'null', fragment: 'null\n', value: null },
    { description: 'empty string', fragment: '""\n', value: '' },
  ])('preserves $description fragment values', ({ fragment, value }) => {
    const merged = mergeSection(fullYaml, ['tasks', 'my-task'], fragment);

    expect(YAML.parse(merged).tasks['my-task']).toBe(value);
    expect(YAML.parse(merged).tasks['other-task']).toEqual({ rss: 'http://example.com/other' });
  });

  it('adds a brand new item under an existing section', () => {
    const merged = mergeSection(fullYaml, ['tasks', 'new-task'], 'rss: http://example.com/new\n');

    expect(merged).toContain('new-task');
    expect(merged).toContain('my-task');
  });

  it('creates the parent sections when merging into an empty document', () => {
    const merged = mergeSection('', ['tasks', 'new-task'], 'accept_all: true\n');

    expect(YAML.parse(merged)).toEqual({ tasks: { 'new-task': { accept_all: true } } });
  });

  it('replaces a section with a sequence fragment', () => {
    const merged = mergeSection('schedules: []\n', ['schedules'], '- tasks: "*"\n');

    expect(YAML.parse(merged)).toEqual({ schedules: [{ tasks: '*' }] });
  });

  it('preserves anchors and aliases outside the edited section', () => {
    const anchoredYaml = `templates:
  source: &source
    rss: http://example.com/feed
tasks:
  my-task:
    accept_all: true
  other-task: *source
`;
    const merged = mergeSection(anchoredYaml, ['tasks', 'my-task'], 'accept_all: false\n');

    expect(merged).toContain('&source');
    expect(merged).toContain('*source');
    expect(YAML.parse(merged).tasks).toEqual({
      'my-task': { accept_all: false },
      'other-task': { rss: 'http://example.com/feed' },
    });
  });

  it('removes a single item, keeping its siblings and comments', () => {
    const merged = removeSection(fullYaml, ['tasks', 'other-task']);

    expect(merged).toContain('# top comment');
    expect(merged).toContain('my-task');
    expect(merged).not.toContain('other-task');
  });
});
