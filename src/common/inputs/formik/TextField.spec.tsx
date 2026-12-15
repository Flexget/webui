import { Formik } from 'formik';
import TextField from 'common/inputs/formik/TextField';
import { render } from '@testing-library/react';
import ThemeProvider from 'core/theme/ThemeProvider';

describe('common/TextField', () => {
  it('renders correctly', () => {
    const { container } = render(
      <Formik initialValues={{ field: '' }} onSubmit={jest.fn()}>
        <ThemeProvider>
          <TextField name="field" />
        </ThemeProvider>
      </Formik>,
    );
    expect(container).toMatchSnapshot();
  });
});
