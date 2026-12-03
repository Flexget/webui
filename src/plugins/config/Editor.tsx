import { FC, useEffect } from 'react';
import { useField } from 'formik';
import { useTheme } from '@mui/material';
import { css } from '@emotion/react';
import MonacoEditor, { loader, useMonaco } from '@monaco-editor/react';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import { configureMonacoYaml } from 'monaco-yaml';
import { Schema } from './types';

// The parent (a column flexbox with an auto-height toolbar above this) needs
// this to be the flexed, height-bounded item - otherwise Monaco's own default
// height:100% has no definite height to resolve against, so it falls back to
// its full content height instead of a scrollable box confined to the pane.
const editorWrapper = css`
  flex: 1;
  min-height: 0;
`;

// @monaco-editor/react defaults to fetching monaco from a CDN, bypassing the
// locally webpack-bundled monaco-editor (and its yaml worker setup below).
loader.config({ monaco });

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
  const monaco = useMonaco();

  const [{ value }, , { setValue }] = useField<string>(name);

  useEffect(() => {
    if (!monaco) return;
    const { dispose } = configureMonacoYaml(monaco, {
      validate: true,
      schemas: schemas?.filter((s): s is Required<typeof s> => !!s.fileMatch),
      enableSchemaRequest: true,
      hover: true,
      completion: true,
    });
    return dispose;
  }, [monaco, schemas]);

  return (
    <div css={editorWrapper}>
      <MonacoEditor
        language="yaml"
        theme={theme.palette.mode}
        options={editorOptions}
        value={value}
        onChange={v => setValue(v ?? '')}
      />
    </div>
  );
};

export default Editor;
