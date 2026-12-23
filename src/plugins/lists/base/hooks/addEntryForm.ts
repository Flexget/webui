import { FormikHelpers } from 'formik';
import { useAddEntry } from './entry';
import { usePluginContainer } from './api';

type Values = Record<string, string>;

export const useAddEntryForm = (onAdded: () => void) => {
  const { addEntryProps } = usePluginContainer();
  const [{ loading, error }, addEntry] = useAddEntry();

  const initialValues: Values = Object.fromEntries(addEntryProps.map(({ name }) => [name, '']));

  const onSubmit = async (values: Values, { resetForm }: FormikHelpers<Values>) => {
    const resp = await addEntry(values);
    if (resp.ok) {
      resetForm();
      onAdded();
    }
  };

  return { addEntryProps, initialValues, onSubmit, loading, error };
};
