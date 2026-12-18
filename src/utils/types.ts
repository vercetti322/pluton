/** screen type constants */
export const PlutonScreens = {
  start: 'start',
  chooseProvider: 'chooseProvider',
} as const;

/** type of screen */
export type PlutonScreen = (typeof PlutonScreens)[keyof typeof PlutonScreens];

/** each screen receives a 'navigate' */
export type PlutonScreenProps = Readonly<{
  navigate: (screen: PlutonScreen) => void;
}>;
