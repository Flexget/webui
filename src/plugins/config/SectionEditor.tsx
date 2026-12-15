import { useMemo, useCallback, FC } from 'react';
import { useParams } from 'react-router-dom';
import { Formik } from 'formik';
import { Alert, Theme } from '@mui/material';
import { css } from '@emotion/react';
import { useInjectPageTitle } from 'core/layout/AppBar/hooks';
import { useGlobalStatus } from 'core/status/hooks';
import { NoPaddingWrapper } from 'common/styles';
import { useGetConfig, useGetSchema, useGetItemSchema, withActiveSchema } from './hooks';
import { FormState } from './types';
import { extractSection, mergeSection } from './yamlSection';
import Editor from './Editor';
import SubmitButton from './SubmitButton';
import ResetForm from './ResetForm';
import { useBackIcon } from './useBackIcon';

const toolbar = (theme: Theme) => css`
  display: flex;
  align-items: center;
  padding: ${theme.typography.pxToRem(parseFloat(theme.spacing(2)))}
    ${theme.typography.pxToRem(parseFloat(theme.spacing(4)))};
`;

const button = (theme: Theme) => css`
  margin-right: ${theme.typography.pxToRem(parseFloat(theme.spacing(2)))};
`;

const alert = css`
  flex: 1;
`;

// Unlike NoPaddingWrapper (which bleeds past its container via negative
// margins to offset page-level padding on a full page), this fills its
// parent pane cleanly - needed since the inline case sits next to the
// SectionItems list, where that bleed would overlap it.
const inlineWrapper = css`
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
`;

interface Props {
  // False when rendered inline next to a SectionItems list (which already
  // owns the back icon for the whole split view) rather than as its own page.
  standalone?: boolean;
}

// Renders both /config/:section (a plain top-level key) and
// /config/:section/:item (a single task/template) - the `path` into the
// config document is derived from whichever route params are present.
const SectionEditor: FC<Props> = ({ standalone = true }) => {
  const { section = '', item } = useParams<{ section: string; item?: string }>();
  const path = useMemo(() => (item ? [section, item] : [section]), [section, item]);

  useInjectPageTitle(`Config Editor - ${path.join(' › ')}`);
  useBackIcon('..', standalone);

  const [{ config, state: configState }, saveConfig] = useGetConfig();

  // Both schema sources are fetched unconditionally (Rules of Hooks); only
  // the one matching whether `item` is set gets used below. One wasted
  // request per visit - not worth splitting this component over.
  const { schemas: bulkSchemas } = useGetSchema();
  const { schema: itemSchema } = useGetItemSchema();
  const schemas = useMemo(
    () =>
      item
        ? itemSchema && [itemSchema]
        : withActiveSchema(bulkSchemas, `${document.baseURI}api/schema/config/${section}`),
    [item, itemSchema, bulkSchemas, section],
  );

  const fragment = useMemo(() => (config ? extractSection(config, path) : ''), [config, path]);
  const initialValues = useMemo(() => ({ yaml: fragment }), [fragment]);

  const handleSubmit = useCallback(
    (v: FormState) => saveConfig(mergeSection(config, path, v.yaml)),
    [config, path, saveConfig],
  );

  useGlobalStatus(configState.get.loading, configState.get.error ?? configState.post.error);

  const content = (
    <>
      <ResetForm initialValues={initialValues} />
      <div css={toolbar}>
        <SubmitButton loading={configState.post.loading} css={button}>
          Save
        </SubmitButton>
        <Alert severity="warning" css={alert}>
          Taking a backup is recommended before saving a new config.
        </Alert>
      </div>
      <Editor name="yaml" schemas={schemas} />
    </>
  );

  return (
    <Formik initialValues={initialValues} onSubmit={handleSubmit}>
      {standalone ? <NoPaddingWrapper>{content}</NoPaddingWrapper> : <div css={inlineWrapper}>{content}</div>}
    </Formik>
  );
};

export default SectionEditor;
