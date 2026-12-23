import { FC } from 'react';
import { useContainer } from 'unstated-next';
import { Grid } from '@mui/material';
import { ListContainer } from 'plugins/lists/base/hooks/list';
import { useGetShows, ShowContainer } from '../hooks/shows';
import { GetShowOptions } from '../types';
import ShowCard from './ShowCard';

interface Props {
  options: GetShowOptions;
}

const ShowList: FC<Props> = ({ options }) => {
  const [{ listId }] = useContainer(ListContainer);
  useGetShows(options, listId);

  const [{ shows }] = useContainer(ShowContainer);

  return (
    <Grid container spacing={2}>
      {shows.map(show => (
        <Grid
          key={show.id}
          size={{
            xs: 12,
            md: 6,
            lg: 4,
          }}
        >
          <ShowCard show={show} />
        </Grid>
      ))}
    </Grid>
  );
};

export default ShowList;
