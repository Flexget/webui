import { FC, useEffect } from 'react';
import { useField } from 'formik';
import { useTheme, PaletteMode } from '@mui/material';
import MonacoEditor, { loader, useMonaco } from '@monaco-editor/react';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import { configureMonacoYaml } from 'monaco-yaml';
import lightEditorTheme from 'monaco-themes/themes/Tomorrow.json';
import darkEditorTheme from 'monaco-themes/themes/Oceanic Next.json';
import { themes } from 'core/theme';
import { Schema } from './types';

// @monaco-editor/react defaults to fetching monaco from a CDN, bypassing the
// locally webpack-bundled monaco-editor (and its yaml worker setup below).
loader.config({ monaco });

// Defined here rather than in core/theme so monaco stays out of the main
// bundle and only loads with the lazy Config chunk.
const addEditorTheme = (name: PaletteMode, data: monaco.editor.IStandaloneThemeData) =>
  monaco.editor.defineTheme(name, {
    ...data,
    colors: {
      ...data.colors,
      'editor.background': themes[name].background.default,
    },
  });

addEditorTheme('light', lightEditorTheme as monaco.editor.IStandaloneThemeData);
addEditorTheme('dark', darkEditorTheme as monaco.editor.IStandaloneThemeData);

interface Props {
  name: string;
  schemas?: Schema[];
}

const editorOptions = {
  selectOnLineNumbers: true,
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  tabSize: 2,
};

const Editor: FC<Props> = ({ name, schemas }) => {
  const theme = useTheme();
  const monacoInstance = useMonaco();

  const [{ value }, , { setValue }] = useField<string>(name);

  useEffect(() => {
    if (!monacoInstance) return;
    const { dispose } = configureMonacoYaml(monacoInstance, {
      validate: true,
      schemas: schemas?.filter((s): s is Required<typeof s> => !!s.fileMatch),
      enableSchemaRequest: true,
      hover: true,
      completion: true,
    });
    return dispose;
  }, [monacoInstance, schemas]);

  return (
    <MonacoEditor
      language="yaml"
      theme={theme.palette.mode}
      options={editorOptions}
      value={value}
      onChange={v => setValue(v ?? '')}
    />
  );
};

export default Editor;
