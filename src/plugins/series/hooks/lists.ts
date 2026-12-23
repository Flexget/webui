import { useFlexgetAPI } from 'core/api';
import { createPluginContainer } from 'plugins/lists/base/hooks/api';
import { List } from 'plugins/lists/base/types';
import { Method } from 'utils/fetch';

const api = {
  list: {
    useGet: () => useFlexgetAPI<List[]>('/series_list'),
    useAdd: () => useFlexgetAPI<List>('/series_list', Method.Post),
    useRemove: (listId?: number) => useFlexgetAPI(`/series_list/${listId}`, Method.Delete),
  },
};

export const SeriesListContainer = createPluginContainer(() => ({ api }));
