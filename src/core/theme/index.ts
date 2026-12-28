import { useState, useCallback } from 'react';
import { createContainer } from 'unstated-next';

import { common, orange, blueGrey } from '@mui/material/colors';
import { createTheme as createMuiTheme, Theme, PaletteMode } from '@mui/material';
import { rgba } from 'polished';

const themeKey = 'flexget.theme';

export const ThemeContainer = createContainer(() => {
  const [state, setState] = useState<PaletteMode>(() => {
    try {
      return localStorage.getItem(themeKey) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const toggle = useCallback(() => {
    const next = state === 'light' ? 'dark' : 'light';
    setState(next);
    try {
      localStorage.setItem(themeKey, next);
    } catch {
      // Storage may be disabled. The theme still works for this session.
    }
  }, [state]);

  return [state, toggle] as const;
});

const dark = {
  text: {
    primary: blueGrey.A200,
    secondary: rgba(blueGrey.A200, 0.7),
    disabled: rgba(blueGrey.A200, 0.5),
  },
  divider: rgba(blueGrey.A200, 0.12),
  background: {
    paper: blueGrey[800],
    default: blueGrey[900],
  },
  action: {
    active: blueGrey.A200,
    hover: rgba(blueGrey.A200, 0.1),
    hoverOpacity: 0.1,
    selected: rgba(blueGrey.A200, 0.2),
    disabled: rgba(blueGrey.A200, 0.3),
    disabledBackground: rgba(blueGrey.A200, 0.12),
  },
};

const light = {
  // The colors used to style the text.
  text: {
    // The most important text.
    primary: rgba(blueGrey[800], 0.87),
    // Secondary text.
    secondary: rgba(blueGrey[800], 0.54),
    // Disabled text have even lower visual prominence.
    disabled: rgba(blueGrey[800], 0.38),
  },
  // The color used to divide different elements.
  divider: rgba(blueGrey[800], 0.12),
  // The background colors used to style the surfaces.
  // Consistency between these values is important.
  background: {
    paper: common.white,
    default: blueGrey[50],
  },
  // The colors used to style the action elements.
  action: {
    // The color of an active action like an icon button.
    active: rgba(blueGrey[800], 0.54),
    // The color of an hovered action.
    hover: rgba(blueGrey[800], 0.08),
    hoverOpacity: 0.08,
    // The color of a selected action.
    selected: rgba(blueGrey[800], 0.14),
    // The color of a disabled action.
    disabled: rgba(blueGrey[800], 0.26),
    // The background color of a disabled action.
    disabledBackground: rgba(blueGrey[800], 0.12),
  },
};

export const themes = {
  light,
  dark,
} as const;

export const createTheme = (type: PaletteMode = 'light'): Theme =>
  createMuiTheme({
    palette: {
      primary: {
        main: orange[800],
      },
      secondary: {
        main: blueGrey[800],
        light: blueGrey.A200,
      },
      mode: type,
      ...themes[type],
    },
    typography: {
      htmlFontSize: 10,
    },
    mixins: {
      toolbar: {
        minHeight: '5rem',
      },
      appBar: {
        minHeight: 50,
      },
      sidebar: {
        width: {
          open: 238,
          closed: 60,
        },
      },
    },
    components: {
      MuiPaper: {
        defaultProps: {
          square: true,
        },
      },
      // MUI 9 narrowed this to 36px, which misaligns the lists and lets the
      // entry names show in the collapsed side nav
      MuiListItemIcon: {
        styleOverrides: {
          root: {
            minWidth: 56,
          },
        },
      },
    },
  });
