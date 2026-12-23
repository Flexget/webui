import { useMemo } from 'react';
import { useContainer } from 'unstated-next';
import { PluginContainer } from 'core/plugins/hooks';
import { CardInfo } from './types';

export const useGetHomeCards = () => {
  const { pluginMap } = useContainer(PluginContainer);
  const cards: CardInfo[] = useMemo(
    () =>
      Object.entries(pluginMap).flatMap(
        ([path, { icon, component, cardComponent, displayName }]) =>
          cardComponent
            ? [
                {
                  id: path,
                  path: component && path,
                  Component: cardComponent,
                  name: displayName,
                  Icon: icon,
                },
              ]
            : [],
      ),
    [pluginMap],
  );
  return { cards };
};
