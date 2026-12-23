import { Reducer, useReducer, useEffect, useCallback, useState } from 'react';
import { createContainer, useContainer } from 'unstated-next';
import { action } from 'utils/hooks/actions';
import { stringify } from 'qs';
import { snakeCase, Method } from 'utils/fetch';
import { useFlexgetAPI } from 'core/api';
import { Show, GetShowOptions, AddShowRequest } from '../types';

export enum Constants {
  GET_SHOWS = '@flexget/series/GET_SHOWS',
  ADD_SHOW = '@flexget/series/ADD_SHOW',
  UPDATE_SHOW = '@flexget/series/UPDATE_SHOW',
  SET_ON_LIST = '@flexget/series/SET_ON_LIST',
  REMOVE_SHOW = '@flexget/series/REMOVE_SHOW',
}

export const actions = {
  getShows: (shows: Show[], totalCount: number) =>
    action(Constants.GET_SHOWS, { shows, totalCount }),
  addShow: (show: Show) => action(Constants.ADD_SHOW, show),
  updateShow: (show: Pick<Show, 'id'> & Partial<Show>) => action(Constants.UPDATE_SHOW, show),
  setOnList: (id: number, list: Show['lists'][number], isOnList: boolean) =>
    action(Constants.SET_ON_LIST, { id, list, isOnList }),
  removeShow: (id: number) => action(Constants.REMOVE_SHOW, id),
};

type Actions = PropReturnType<typeof actions>;

interface State {
  shows: Show[];
  totalCount: number;
}

const showReducer: Reducer<State, Actions> = (state, act) => {
  switch (act.type) {
    case Constants.GET_SHOWS:
      return {
        ...act.payload,
      };
    case Constants.ADD_SHOW: {
      // Adding to a list may be about a series that is shown already
      const others = state.shows.filter(show => show.id !== act.payload.id);
      return {
        ...state,
        shows: [act.payload, ...others],
        totalCount: state.totalCount + 1 - (state.shows.length - others.length),
      };
    }
    case Constants.UPDATE_SHOW:
      return {
        ...state,
        shows: state.shows.map(show =>
          show.id === act.payload.id ? { ...show, ...act.payload } : show,
        ),
      };
    case Constants.SET_ON_LIST: {
      const { id, list, isOnList } = act.payload;
      return {
        ...state,
        shows: state.shows.map(show => {
          if (show.id !== id) {
            return show;
          }
          const others = show.lists.filter(item => item.id !== list.id);
          return { ...show, lists: isOnList ? [...others, list] : others };
        }),
      };
    }
    case Constants.REMOVE_SHOW:
      return {
        ...state,
        totalCount: state.totalCount - 1,
        shows: state.shows.filter(show => show.id !== act.payload),
      };
    default:
      return state;
  }
};

export const ShowContainer = createContainer(() => {
  return useReducer(showReducer, { shows: [], totalCount: 0 });
});

export const useGetShows = (options: GetShowOptions, listId?: number) => {
  const [, dispatch] = useContainer(ShowContainer);
  // NOTE: Material-UI Table Pagination uses 0 based indexing for pages, so we add
  // one here to account for that
  const query = stringify(
    snakeCase({ ...options, page: options.page + 1, ...(listId && { listId }) }),
  );

  const [state, request] = useFlexgetAPI<Show[]>(`/series?${query}`);

  useEffect(() => {
    let isCurrent = true;
    const fn = async () => {
      const resp = await request();
      // Another list may have been selected in the meantime
      if (resp.ok && isCurrent) {
        dispatch(actions.getShows(resp.data, parseInt(resp.headers.get('total-count') ?? '0', 10)));
      }
    };
    fn();
    return () => {
      isCurrent = false;
    };
  }, [dispatch, request]);

  return state;
};

export const useAddShow = (listId?: number) => {
  const [, dispatch] = useContainer(ShowContainer);
  const [state, request] = useFlexgetAPI<Show>(`/series_list/${listId}/series`, Method.Post);

  const addShow = useCallback(
    async (req: AddShowRequest) => {
      const resp = await request(req);
      if (resp.ok) {
        dispatch(actions.addShow(resp.data));
      }
      return resp;
    },
    [dispatch, request],
  );

  return [state, addShow] as const;
};

export const useSetBegin = (showId: number) => {
  const [, dispatch] = useContainer(ShowContainer);
  const [state, request] = useFlexgetAPI<Show>(`/series/${showId}`, Method.Put);

  const setBegin = useCallback(
    async (beginEpisode: string | null) => {
      const resp = await request({ beginEpisode });
      if (resp.ok) {
        // The response does not have everything the list of shows has
        dispatch(actions.updateShow({ id: showId, beginEpisode: resp.data.beginEpisode }));
      }
      return resp;
    },
    [dispatch, request, showId],
  );

  return [state, setBegin] as const;
};

export const useSetOnList = (showId: number, list: Show['lists'][number]) => {
  const [, dispatch] = useContainer(ShowContainer);
  const url = `/series_list/${list.id}/series`;
  const [addState, add] = useFlexgetAPI(url, Method.Post);
  const [removeState, remove] = useFlexgetAPI(`${url}/${showId}`, Method.Delete);
  // The error of the latest request, both of them are never shown
  const [isAdding, setIsAdding] = useState(false);

  const setOnList = async (isOnList: boolean) => {
    setIsAdding(isOnList);
    const resp = await (isOnList ? add({ seriesId: showId }) : remove());
    if (resp.ok) {
      dispatch(actions.setOnList(showId, list, isOnList));
    }
  };

  return [isAdding ? addState : removeState, setOnList] as const;
};

/** Remove a show from the database, optionally making its releases available for download again */
export const useRemoveShow = (showId: number, forget = false) => {
  const [, dispatch] = useContainer(ShowContainer);
  const [state, request] = useFlexgetAPI(
    `/series/${showId}${forget ? '?forget=true' : ''}`,
    Method.Delete,
  );

  const removeShow = useCallback(async () => {
    const resp = await request();
    if (resp.ok) {
      dispatch(actions.removeShow(showId));
    }
    return resp;
  }, [dispatch, request, showId]);

  return [state, removeShow] as const;
};

export const useGetShowDetail = (showId: number) => {
  const [state, request] = useFlexgetAPI<Show>(`/series/${showId}`);
  const [show, setShow] = useState<Show>();

  useEffect(() => {
    const fn = async () => {
      const resp = await request();
      if (resp.ok) {
        setShow(resp.data);
      }
    };
    fn();
  }, [request]);

  return { ...state, show };
};
