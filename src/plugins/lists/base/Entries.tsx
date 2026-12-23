import React, { useCallback, useMemo, FC } from 'react';
import { useContainer } from 'unstated-next';
import { Direction } from 'utils/query';
import { useInjectContent, useSetMenuProps } from 'core/layout/AppBar/hooks';
import { useMergeState, useOverlayState } from 'utils/hooks';
import { Delete } from '@mui/icons-material';
import { OverflowMenuProps } from 'core/layout/AppBar/OverflowMenu';
import { Formik } from 'formik';
import EntryList from './EntryList';
import EntryListHeader from './EntryListHeader';
import { Options } from './types';
import { ListContainer, useGetLists, actions } from './hooks/list';
import { EntryContainer } from './hooks/entry';
import { usePluginContainer } from './hooks/api';
import AddFab from './AddFab';
import AddEntryBar from './AddEntryBar';
import AddListDialog from './AddFab/AddListDialog';
import TabList from './TabList';
import RemoveListDialog from './RemoveListDialog';

const Entries: FC = () => {
  const [options, setOptions] = useMergeState<Options>({
    page: 0,
    perPage: 30,
    sortBy: 'added',
    order: Direction.Desc,
  });

  const [{ lists, listId }, dispatch] = useContainer(ListContainer);
  const { inlineAdd = false } = usePluginContainer();

  const handleChange = useCallback(
    (_: React.SyntheticEvent, selected: number) => {
      dispatch(actions.selectList(selected));
      return setOptions({ page: 0 });
    },
    [dispatch, setOptions],
  );
  const [removeIsOpen, { open: removeOpen, close: removeClose }] = useOverlayState();
  const [addListIsOpen, { open: addListOpen, close: addListClose }] = useOverlayState();
  const content = useMemo(
    () => (
      <TabList handleChange={handleChange} listId={listId} lists={lists} onAddList={addListOpen} />
    ),
    [addListOpen, handleChange, listId, lists],
  );

  const menuProps: OverflowMenuProps[] = useMemo(
    () => [
      {
        Icon: Delete,
        name: 'Remove List',
        onClick: removeOpen,
      },
    ],
    [removeOpen],
  );

  useGetLists();

  useInjectContent(content);
  useSetMenuProps(menuProps);

  return (
    <EntryContainer.Provider>
      {/* The key drops what was typed, and a possible error, when changing the list */}
      {inlineAdd && <AddEntryBar key={listId} />}
      <Formik initialValues={options} onSubmit={setOptions}>
        <EntryListHeader options={options} />
      </Formik>
      <EntryList options={options} />
      {!inlineAdd && <AddFab />}
      <AddListDialog open={addListIsOpen} onClose={addListClose} />
      <RemoveListDialog open={removeIsOpen} onClose={removeClose} />
    </EntryContainer.Provider>
  );
};

export default Entries;
