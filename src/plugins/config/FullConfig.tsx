import { useMemo, useCallback, FC } from 'react';
import { Formik } from 'formik';
import { useInjectPageTitle } from 'core/layout/AppBar/hooks';
import { Theme } from '@mui/material';
import { Alert } from '@mui/material';
import { useGlobalStatus } from 'core/status/hooks';
import { NoPaddingWrapper } from 'common/styles';
import { css } from '@emotion/react';
import { useGetConfig, useGetSchema, withActiveSchema } from './hooks';
import { FormState } from './types';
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

const FullConfig: FC = () => {
  useInjectPageTitle('Config Editor - Full config');
  useBackIcon('..');

  const [{ config, state: configState }, saveConfig] = useGetConfig();
  const { schemas } = useGetSchema();
  const activeSchemas = useMemo(
    () => withActiveSchema(schemas, `${document.baseURI}api/schema/config`),
    [schemas],
  );

  useGlobalStatus(configState.get.loading, configState.get.error ?? configState.post.error);

  const initialValues = useMemo(() => ({ yaml: config }), [config]);
  const handleSubmit = useCallback((v: FormState) => saveConfig(v.yaml), [saveConfig]);

  return (
    <Formik initialValues={initialValues} onSubmit={handleSubmit}>
      <NoPaddingWrapper>
        <ResetForm initialValues={initialValues} />
        <div css={toolbar}>
          <SubmitButton loading={configState.post.loading} css={button}>
            Save Config
          </SubmitButton>
          <Alert severity="warning" css={alert}>
            Taking a backup is recommended before saving a new config.
          </Alert>
        </div>
        <Editor name="yaml" schemas={activeSchemas} />
      </NoPaddingWrapper>
    </Formik>
  );
};

export default FullConfig;
