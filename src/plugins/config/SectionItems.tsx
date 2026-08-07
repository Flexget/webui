import { FC, useMemo, useState, useCallback } from 'react';
import YAML from 'yaml';
import { useNavigate, useParams, Outlet } from 'react-router-dom';
import {
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  IconButton,
  Fab,
  Typography,
  Theme,
} from '@mui/material';
import { Add, Delete } from '@mui/icons-material';
import { css } from '@emotion/react';
import { useInjectPageTitle } from 'core/layout/AppBar/hooks';
import { useGlobalStatus } from 'core/status/hooks';
import { useOverlayState } from 'utils/hooks';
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

const splitView = css`
  display: flex;
  flex: 1;
  min-height: 0;
`;

const listPane = (theme: Theme) => css`
  position: relative;
  width: 320px;
  flex-shrink: 0;
  overflow-y: auto;
  border-right: 1px solid ${theme.palette.divider};
`;

const editorPane = css`
  flex: 1;
  min-width: 0;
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

const list = css`
  /* leave room so the Fab below doesn't sit on top of the last item(s) */
  padding-bottom: 88px;
`;

const speedDial = (theme: Theme) => css`
  position: absolute;
  bottom: ${theme.typography.pxToRem(parseFloat(theme.spacing(2)))};
  right: ${theme.typography.pxToRem(parseFloat(theme.spacing(2)))};
`;

const SectionItems: FC<Props> = ({ section }) => {
  const { item } = useParams<{ item?: string }>();
  useInjectPageTitle(
    item ? `Config Editor - ${section} › ${item}` : `Config Editor - ${section}`,
  );
  useBackIcon('..');

  const navigate = useNavigate();
  const [{ config, state }, saveConfig] = useGetConfig();
  useGlobalStatus(state.get.loading, state.get.error ?? state.post.error);

  const items = useMemo(
    () => Object.keys(YAML.parse(config)?.[section] ?? {}).sort(caseInsensitiveSort),
    [config, section],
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
        <List css={list}>
          {items.map(name => (
            <ListItem
              key={name}
              disablePadding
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
        <Fab aria-label="Add" onClick={addActions.open} css={speedDial} color="primary">
          <Add />
        </Fab>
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
