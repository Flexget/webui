import { withActiveSchema } from './hooks';
import { Schema } from './types';

describe('plugins/config/hooks withActiveSchema', () => {
  const schemas: Schema[] = [
    { uri: 'http://localhost/api/schema/config', schema: {} },
    { uri: 'http://localhost/api/schema/config/tasks', schema: {} },
  ];

  it('marks only the matching schema as fileMatch: [*]', () => {
    const result = withActiveSchema(schemas, 'http://localhost/api/schema/config/tasks');

    expect(result.find(s => s.uri === 'http://localhost/api/schema/config')?.fileMatch).toBeUndefined();
    expect(result.find(s => s.uri === 'http://localhost/api/schema/config/tasks')?.fileMatch).toEqual(
      ['*'],
    );
  });

  it('leaves everything unmatched when no uri matches', () => {
    const result = withActiveSchema(schemas, 'http://localhost/api/schema/config/schedules');

    expect(result.every(s => !s.fileMatch)).toBe(true);
  });
});
