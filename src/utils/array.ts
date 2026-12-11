export function groupBy<T extends object, K extends keyof T>(
  array: T[],
  key: K,
  transform: (i: T[K]) => PropertyKey = f => `${f}`,
): Record<PropertyKey, T[]> {
  return array.reduce<Record<PropertyKey, T[]>>((obj, curr) => {
    const modKey: PropertyKey = transform(curr[key]);
    return {
      ...obj,
      [modKey]: obj[modKey] ? [...obj[modKey], curr] : [curr],
    };
  }, {});
}
