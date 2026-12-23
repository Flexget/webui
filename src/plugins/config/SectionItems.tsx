import { FC, useMemo, useState, useEffect, useCallback } from 'react';
import YAML from 'yaml';
import { useNavigate, useParams, Outlet } from 'react-router-dom';
import {
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  IconButton,
  Button,
  TextField,
  InputAdornment,
  Typography,
  Theme,
} from '@mui/material';
import { Add, Delete, Search } from '@mui/icons-material';
import { css } from '@emotion/react';
import { useInjectPageTitle } from 'core/layout/AppBar/hooks';
import { useGlobalStatus } from 'core/status/hooks';
import { useOverlayState, useDebounce } from 'utils/hooks';
import { Link } from 'common/styles';
import RemoveDialog from 'plugins/series/RemoveDialog';
import { useGetConfig } from './hooks';
import { mergeSection, removeSection, caseInsensitiveSort } from './yamlSection';
import { useBackIcon } from './useBackIcon';
import AddItemDialog from './AddItemDialog';

interface Props {
  section: string;
}

const singular = (section: string) => (section === 'tasks' ? 'task' : 'template');

const FILTER_DEBOUNCE_MS = 50;

const splitView = css`
  display: flex;
  flex: 1;
  height: 100%;
  min-height: 0;
`;

const listPane = (theme: Theme) => css`
  position: relative;
  width: 320px;
  flex-shrink: 0;
  min-height: 0;
  overflow-y: auto;
  border-right: 1px solid ${theme.palette.divider};
`;

const editorPane = css`
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
`;

const placeholder = css`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
`;

const addButton = (theme: Theme) => css`
  margin: ${theme.spacing(2)};
`;

const listItem = css`
  &:hover .MuiIconButton-root,
  .MuiIconButton-root:focus-visible {
    opacity: 1;
  }

  .MuiIconButton-root {
    opacity: 0;
  }
`;

const filterField = (theme: Theme) => css`
  width: calc(100% - ${theme.spacing(4)});
  margin: 0 ${theme.spacing(2)} ${theme.spacing(1)};
`;

const SectionItems: FC<Props> = ({ section }) => {
  const { item } = useParams<{ item?: string }>();
  useInjectPageTitle(item ? `Config Editor - ${section} › ${item}` : `Config Editor - ${section}`);
  useBackIcon('..');

  const navigate = useNavigate();
  const [{ config, state }, saveConfig] = useGetConfig();
  useGlobalStatus(state.get.loading, state.get.error ?? state.post.error);

  const items = useMemo(
    () => Object.keys(YAML.parse(config)?.[section] ?? {}).sort(caseInsensitiveSort),
    [config, section],
  );

  const [filter, setFilter] = useState('');
  useEffect(() => setFilter(''), [section]);
  const debouncedFilter = useDebounce(filter, FILTER_DEBOUNCE_MS);
  const filteredItems = useMemo(
    () => items.filter(name => name.toLowerCase().includes(debouncedFilter.trim().toLowerCase())),
    [items, debouncedFilter],
  );

  const [isAddOpen, addActions] = useOverlayState();
  const [removeTarget, setRemoveTarget] = useState<string | null>(null);

  const handleAdd = useCallback(
    async (name: string) => {
      const resp = await saveConfig(mergeSection(config, [section, name], '{}'));
      if (resp.ok) navigate(name);
      return resp.ok;
    },
    [config, section, saveConfig, navigate],
  );

  const handleRemove = useCallback(
    () => saveConfig(removeSection(config, [section, removeTarget ?? ''])),
    [config, section, removeTarget, saveConfig],
  );

  const label = singular(section);

  return (
    <div css={splitView}>
      <div css={listPane}>
        <Button
          variant="contained"
          color="primary"
          startIcon={<Add />}
          onClick={addActions.open}
          css={addButton}
        >
          Add new {label}
        </Button>
        <TextField
          css={filterField}
          size="small"
          placeholder={`Filter ${section}`}
          value={filter}
          onChange={e => setFilter(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        <List>
          {filteredItems.map(name => (
            <ListItem
              key={name}
              disablePadding
              css={listItem}
              secondaryAction={
                <IconButton edge="end" aria-label="remove" onClick={() => setRemoveTarget(name)}>
                  <Delete />
                </IconButton>
              }
            >
              <ListItemButton component={Link} to={name} selected={name === item}>
                <ListItemText primary={name} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </div>
      <div css={editorPane}>
        {item ? (
          <Outlet />
        ) : (
          <div css={placeholder}>
            <Typography color="textSecondary">Select a {label} to edit</Typography>
          </div>
        )}
      </div>
      <AddItemDialog
        label={label}
        existing={items}
        open={isAddOpen}
        onClose={addActions.close}
        onAdd={handleAdd}
        error={state.post.error}
      />
      <RemoveDialog
        open={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        state={state.post}
        request={handleRemove}
        name={`${label} "${removeTarget}"`}
      />
    </div>
  );
};

export default SectionItems;
