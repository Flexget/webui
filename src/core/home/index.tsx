import { Suspense } from 'react';
import { Grid } from '@mui/material';
import LoadingSpinner from 'common/LoadingSpinner';
import { useInjectPageTitle } from 'core/layout/AppBar/hooks';
import { useGetHomeCards } from './hooks';
import PluginCard from './PluginCard';

const Home = () => {
  useInjectPageTitle('Flexget Manager');
  const { cards } = useGetHomeCards();
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Grid container spacing={3}>
        {cards.map(card => (
          <Grid
            key={card.path}
            size={{
              xs: 12,
              md: 6,
              lg: 4,
            }}
          >
            <PluginCard card={card} />
          </Grid>
        ))}
      </Grid>
    </Suspense>
  );
};

export default Home;
