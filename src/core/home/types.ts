import { ComponentType } from 'react';

export interface CardInfo {
  id: string;
  path?: string;
  Component: ComponentType;
  name: string;
  Icon: ComponentType;
}
