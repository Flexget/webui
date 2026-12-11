import { FC } from 'react';
import { css } from '@emotion/react';
import { Tabs, Tab, IconButton } from '@mui/material';
import { Add } from '@mui/icons-material';
import { List } from './types';

interface Props {
  handleChange: (_: any, selected: number) => void;
  listId?: number;
  lists: List[];
  onAddList: () => void;
}

const wrapper = css`
  display: flex;
  align-items: center;
  width: 100%;
  overflow: hidden;
`;

const tabsCss = css`
  flex: 0 1 auto;
  min-width: 0;
  width: auto !important;
  max-width: calc(100% - 2.5rem);
`;

const addButton = css`
  flex-shrink: 0;
`;

const TabList: FC<Props> = ({ listId, lists, handleChange, onAddList }) => (
  <div css={wrapper}>
    <Tabs
      css={tabsCss}
      value={listId}
      variant="scrollable"
      scrollButtons
      onChange={handleChange}
      textColor="inherit"
      indicatorColor="secondary"
    >
      {lists.map(({ name, id }) => (
        <Tab label={name} value={id} key={id} />
      ))}
    </Tabs>
    <IconButton
      onClick={onAddList}
      aria-label="Add List"
      color="inherit"
      size="small"
      css={addButton}
    >
      <Add />
    </IconButton>
  </div>
);

export default TabList;
