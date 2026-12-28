import { FC, SyntheticEvent, useCallback, useMemo } from 'react';
import { Delete } from '@mui/icons-material';
import { Formik } from 'formik';
import { useContainer } from 'unstated-next';
import { useInjectContent, useInjectPageTitle, useSetMenuProps } from 'core/layout/AppBar/hooks';
import AddListDialog from 'plugins/lists/base/AddFab/AddListDialog';
import RemoveListDialog from 'plugins/lists/base/RemoveListDialog';
import TabList from 'plugins/lists/base/TabList';
import { ListContainer, actions, useGetLists } from 'plugins/lists/base/hooks/list';
import { Direction } from 'utils/query';
import { useMergeState, useOverlayState } from 'utils/hooks';
import { SeriesListContainer } from '../hooks/lists';
import { ShowContainer } from '../hooks/shows';
import { GetShowOptions, SortByShow, ConfigState } from '../types';
import AddSeriesBar from './AddSeriesBar';
import Header from './Header';
import ShowList from './ShowList';

const ShowPage: FC = () => {
  useInjectPageTitle('Series');

  const [options, setOptions] = useMergeState<GetShowOptions>({
    page: 0,
    perPage: 30,
    order: Direction.Asc,
    sortBy: SortByShow.ShowName,
    inConfig: ConfigState.Active,
  });

  const [{ lists, listId }, dispatch] = useContainer(ListContainer);
  useGetLists();

  const handleChange = useCallback(
    (_: SyntheticEvent, selected: number) => {
      dispatch(actions.selectList(selected));
      setOptions({ page: 0 });
    },
    [dispatch, setOptions],
  );

  const [addListIsOpen, { open: addListOpen, close: addListClose }] = useOverlayState();
  const [removeListIsOpen, { open: removeListOpen, close: removeListClose }] = useOverlayState();

  const content = useMemo(
    () => (
      <TabList
        showAll
        handleChange={handleChange}
        listId={listId}
        lists={lists}
        onAddList={addListOpen}
      />
    ),
    [addListOpen, handleChange, listId, lists],
  );
  const menuProps = useMemo(
    () => (listId ? [{ Icon: Delete, name: 'Remove List', onClick: removeListOpen }] : []),
    [listId, removeListOpen],
  );
  useInjectContent(content);
  useSetMenuProps(menuProps);

  return (
    <ShowContainer.Provider>
      {/* The key drops what was typed, and a possible error, when changing the list */}
      <AddSeriesBar key={`add-${listId}`} />
      {/* The key makes the form start from the first page as well */}
      <Formik key={`header-${listId}`} initialValues={options} onSubmit={setOptions}>
        <Header options={options} />
      </Formik>
      <ShowList options={options} />
      <AddListDialog open={addListIsOpen} onClose={addListClose} />
      <RemoveListDialog open={removeListIsOpen} onClose={removeListClose} />
    </ShowContainer.Provider>
  );
};

const Shows: FC = () => (
  <SeriesListContainer.Provider>
    <ShowPage />
  </SeriesListContainer.Provider>
);

export default Shows;
