import { FC, ChangeEvent } from 'react';
import { TablePagination, Theme } from '@mui/material';
import { css, ClassNames } from '@emotion/react';
import SelectField from 'common/inputs/formik/SelectField';
import { useContainer } from 'unstated-next';
import { useFormikContext } from 'formik';
import { useDebounceFormikSubmit } from 'utils/hooks';
import { Direction } from 'utils/query';
import { GetShowOptions, SortByShow, ConfigState } from '../types';
import { ShowContainer } from '../hooks/shows';

interface Props {
  options: GetShowOptions;
}

const wrapper = (theme: Theme) => css`
  display: flex;
  justify-content: space-between;
  padding-bottom: ${theme.typography.pxToRem(parseFloat(theme.spacing(2)))};
  align-items: center;
`;

const container = css`
  display: flex;
  align-items: center;
  font-size: 14px;
`;

const item = (theme: Theme) => css`
  margin-left: ${theme.typography.pxToRem(parseFloat(theme.spacing(2)))};
  margin-right: ${theme.typography.pxToRem(parseFloat(theme.spacing(2)))};
`;

const input = css`
  font-size: inherit;
`;

const sortByOptions = [
  {
    value: SortByShow.ShowName,
    label: 'Show Name',
  },
  {
    value: SortByShow.LastDownloadDate,
    label: 'Last Download Date',
  },
  {
    value: SortByShow.AddedToList,
    label: 'Date Added to List',
  },
];

const orderByOptions = [
  {
    value: Direction.Desc,
    label: 'Desc',
  },
  {
    value: Direction.Asc,
    label: 'Asc',
  },
];

const configOptions = [
  {
    value: ConfigState.Active,
    label: 'Followed or on a List',
  },
  {
    value: ConfigState.Configured,
    label: 'Followed by a Task',
  },
  {
    value: ConfigState.Unconfigured,
    label: 'Not Followed',
  },
  {
    value: ConfigState.All,
    label: 'Everything',
  },
];

const Header: FC<Props> = ({ options: { page, perPage } }) => {
  const [{ totalCount }] = useContainer(ShowContainer);

  const { setFieldValue } = useFormikContext<GetShowOptions>();

  const handleChangePerPage = (event: ChangeEvent<HTMLInputElement>) => {
    setFieldValue('perPage', parseInt(event.target.value, 10));
    setFieldValue('page', 0);
  };

  const handleChangeConfig = (event: ChangeEvent<HTMLInputElement>) => {
    setFieldValue('inConfig', event.target.value);
    setFieldValue('page', 0);
  };

  const handleChangePage = (_: unknown, p: number) => {
    setFieldValue('page', p);
  };

  useDebounceFormikSubmit();

  return (
    <>
      <ClassNames>
        {({ css: cssString }) => (
          <div css={wrapper}>
            <div css={container} />
            <div css={container}>
              <SelectField
                label="Show"
                name="inConfig"
                id="inConfig"
                size="small"
                slotProps={{ input: { className: cssString(input) } }}
                options={configOptions}
                onChange={handleChangeConfig}
              />
              <SelectField
                css={item}
                label="Sort By"
                name="sortBy"
                id="sortBy"
                size="small"
                slotProps={{ input: { className: cssString(input) } }}
                options={sortByOptions}
              />
              <SelectField
                css={item}
                label="Order"
                name="order"
                id="order"
                size="small"
                slotProps={{ input: { className: cssString(input) } }}
                options={orderByOptions}
              />

              <TablePagination
                rowsPerPageOptions={[30, 60, 90]}
                count={totalCount}
                rowsPerPage={perPage}
                page={page}
                onPageChange={handleChangePage}
                onRowsPerPageChange={handleChangePerPage}
                component="div"
              />
            </div>
          </div>
        )}
      </ClassNames>
    </>
  );
};

export default Header;
