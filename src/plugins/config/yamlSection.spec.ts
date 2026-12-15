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

  it('removes a single item, keeping its siblings and comments', () => {
    const merged = removeSection(fullYaml, ['tasks', 'other-task']);

    expect(merged).toContain('# top comment');
    expect(merged).toContain('my-task');
    expect(merged).not.toContain('other-task');
  });
});
