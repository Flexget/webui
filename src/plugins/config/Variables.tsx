import { useMemo, useCallback, FC } from 'react';
import { Formik } from 'formik';
import { useInjectPageTitle } from 'core/layout/AppBar/hooks';
import { Link, Theme } from '@mui/material';
import { useGlobalStatus } from 'core/status/hooks';
import { NoPaddingWrapper } from 'common/styles';
import { css } from '@emotion/react';
import { useGetVariables } from './hooks';
import { FormState } from './types';
import Editor from './Editor';
import SubmitButton from './SubmitButton';
import ResetForm from './ResetForm';
import { useBackIcon } from './useBackIcon';

const description = (theme: Theme) => css`
  margin: ${theme.typography.pxToRem(parseFloat(theme.spacing(2)))}
    ${theme.typography.pxToRem(parseFloat(theme.spacing(4)))};
`;

const toolbar = (theme: Theme) => css`
  padding: 0 ${theme.typography.pxToRem(parseFloat(theme.spacing(4)))}
    ${theme.typography.pxToRem(parseFloat(theme.spacing(2)))};
`;

const Variables: FC = () => {
  useInjectPageTitle('Config Editor - Variables');
  useBackIcon('..');

  const [{ variables, state }, saveVariables] = useGetVariables();

  useGlobalStatus(state.get.loading, state.get.error ?? state.post.error);

  const initialValues = useMemo(() => ({ yaml: variables }), [variables]);
  const handleSubmit = useCallback((v: FormState) => saveVariables(v.yaml), [saveVariables]);

  return (
    <Formik initialValues={initialValues} onSubmit={handleSubmit}>
      <NoPaddingWrapper>
        <ResetForm initialValues={initialValues} />
        <p css={description}>
          Variables allow you reuse sections of your config file. They are also useful for hiding
          sensitive information like passwords.
          <br /> Any variables you create in the WebUI are saved in the DB and not to a file. You
          can find out more <Link href="https://flexget.com/Plugins/variables">here</Link>.
        </p>
        <div css={toolbar}>
          <SubmitButton loading={state.post.loading}>Save Variables</SubmitButton>
        </div>
        <Editor name="yaml" />
      </NoPaddingWrapper>
    </Formik>
  );
};

export default Variables;
