// app/screens/index.ts
import type { ComponentType } from 'react';
import {
  type PlutonScreen,
  type PlutonScreenProps,
  PlutonScreens,
} from '../../utils/types';
import { StartPage } from './StartPage';
import { ChooseProviderPage } from './ChooseProviderPage';
import { ChatPage } from './ChatPage';

export const PlutonScreenSet: Record<
  PlutonScreen,
  ComponentType<PlutonScreenProps>
> = {
  [PlutonScreens.start]: StartPage,
  [PlutonScreens.chat]: ChatPage,
  [PlutonScreens.chooseProvider]: ChooseProviderPage,
};
