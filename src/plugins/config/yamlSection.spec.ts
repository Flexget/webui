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
