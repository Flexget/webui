import { FC, useMemo, ComponentType } from 'react';
import YAML from 'yaml';
import { List, ListItemButton, ListItemIcon, ListItemText, Divider } from '@mui/material';
import { Article, DataObject, Schedule, Task, Description, Dns, Extension } from '@mui/icons-material';
import { useInjectPageTitle } from 'core/layout/AppBar/hooks';
import { useGlobalStatus } from 'core/status/hooks';
import { Link } from 'common/styles';
import { useGetConfig } from './hooks';
import { caseInsensitiveSort } from './yamlSection';

const sectionIcons: Record<string, ComponentType> = {
  schedules: Schedule,
  tasks: Task,
  templates: Description,
  web_server: Dns,
};

const sectionIcon = (section: string) => sectionIcons[section] ?? Extension;

const Sections: FC = () => {
  useInjectPageTitle('Config Editor');

  const [{ config, state }] = useGetConfig();
  useGlobalStatus(state.get.loading, state.get.error);

  const sections = useMemo(
    () => (config ? Object.keys(YAML.parse(config) ?? {}).sort(caseInsensitiveSort) : []),
    [config],
  );

  return (
    <List>
      <ListItemButton component={Link} to="full">
        <ListItemIcon>
          <Article />
        </ListItemIcon>
        <ListItemText primary="Full config" secondary="Edit the entire configuration file" />
      </ListItemButton>
      <ListItemButton component={Link} to="variables">
        <ListItemIcon>
          <DataObject />
        </ListItemIcon>
        <ListItemText primary="Variables" secondary="Reusable values referenced from the config" />
      </ListItemButton>
      <Divider />
      {sections.map(section => {
        const Icon = sectionIcon(section);
        return (
          <ListItemButton key={section} component={Link} to={section}>
            <ListItemIcon>
              <Icon />
            </ListItemIcon>
            <ListItemText primary={section} />
          </ListItemButton>
        );
      })}
    </List>
  );
};

export default Sections;
