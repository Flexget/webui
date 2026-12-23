import { useReducer, Reducer, useEffect, useCallback } from 'react';
import { action } from 'utils/hooks/actions';
import { createContainer, useContainer } from 'unstated-next';
import { usePluginContainer } from './api';
import { List, AddListRequest } from '../types';

export enum Constants {
  GET_LISTS = '@flexget/list/GET_LISTS',
  ADD_LIST = '@flexget/list/ADD_LIST',
  REMOVE_LIST = '@flexget/list/REMOVE_LIST',
  SELECT_LIST = '@flexget/list/SELECT_LIST',
}

export const actions = {
  getLists: (lists: List[]) => action(Constants.GET_LISTS, lists),
  addList: (list: List) => action(Constants.ADD_LIST, list),
  removeList: (id: number) => action(Constants.REMOVE_LIST, id),
  selectList: (id: number) => action(Constants.SELECT_LIST, id),
};

type Actions = PropReturnType<typeof actions>;

/** Used as the list id when not showing any particular list */
export const ALL_LISTS = 0;

interface State {
  lists: List[];
  listId?: number;
  isFetched?: boolean;
}

const listReducer: Reducer<State, Actions> = (state, act) => {
  switch (act.type) {
    case Constants.GET_LISTS:
      return {
        lists: act.payload,
        // Keep the selection when returning to the page
        listId:
          state.listId === ALL_LISTS || act.payload.some(({ id }) => id === state.listId)
            ? state.listId
            : act.payload.length && act.payload[0].id,
        isFetched: true,
      };
    case Constants.ADD_LIST:
      return {
        ...state,
        lists: [...state.lists, act.payload],
        listId: act.payload.id,
      };
    case Constants.REMOVE_LIST: {
      const lists = state.lists.filter(item => item.id !== act.payload);
      return {
        ...state,
        lists,
        listId: state.listId === act.payload ? lists.length && lists[0].id : state.listId,
      };
    }
    case Constants.SELECT_LIST:
      return {
        ...state,
        listId: act.payload,
      };
    default:
      return state;
  }
};

const useLists = (listId?: number) => useReducer(listReducer, { lists: [], listId });

export const ListContainer = createContainer(useLists);

export const useGetLists = () => {
  const [, dispatch] = useContainer(ListContainer);

  const {
    api: {
      list: { useGet },
    },
  } = usePluginContainer();

  const [state, request] = useGet();
  // Fetch Lists
  useEffect(() => {
    const fn = async () => {
      const resp = await request();

      if (resp.ok) {
        dispatch(actions.getLists(resp.data));
      }
    };
    fn();
  }, [dispatch, request]);

  return state;
};

export const useAddList = () => {
  const [, dispatch] = useContainer(ListContainer);

  const {
    api: {
      list: { useAdd },
    },
  } = usePluginContainer();

  const [state, request] = useAdd();

  const addList = useCallback(
    async (req: AddListRequest) => {
      const resp = await request(req);
      if (resp.ok) {
        dispatch(actions.addList(resp.data));
      }
      return resp;
    },
    [dispatch, request],
  );

  return [state, addList] as const;
};

export const useRemoveList = () => {
  const [{ listId }, dispatch] = useContainer(ListContainer);

  const {
    api: {
      list: { useRemove },
    },
  } = usePluginContainer();

  const [state, request] = useRemove(listId);

  const removeList = useCallback(async () => {
    const resp = await request();
    if (resp.ok && listId) {
      dispatch(actions.removeList(listId));
    }
    return resp;
  }, [dispatch, listId, request]);

  return [state, removeList] as const;
};
