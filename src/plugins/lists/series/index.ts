import { lazy } from 'react';
import { VideoLibraryOutlined } from '@mui/icons-material';
import { registerPlugin } from 'core/plugins/registry';

export default () =>
  registerPlugin('/seriesList', {
    component: lazy(
      () =>
        import(
          /* webpackChunkName: 'SeriesListPlugin' */
          'plugins/lists/series/SeriesList'
        ),
    ),
    displayName: 'Series List',
    icon: VideoLibraryOutlined,
  });
