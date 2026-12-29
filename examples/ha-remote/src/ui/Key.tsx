import type { ReactElement } from 'react';
import { Button } from '@maemo-react/widgets';

/**
 * A push button. GTK draws the text of an insensitive button with a white
 * shadow, so a disabled Key stays sensitive, looks gray and does nothing. The
 * key makes a new button: GTK reads the style of the text only once.
 */
export function Key({ children, width, height = 52, disabled = false, on = false, onClick }: {
  children: string | ReactElement;
  /** Without a width, the button takes its part of the row. */
  width?: number;
  height?: number;
  disabled?: boolean;
  /** It is the current choice. */
  on?: boolean;
  onClick: () => void;
}) {
  const name = disabled ? 'none' : on ? 'on' : undefined;
  return (
    <Button key={name} name={name} canFocus={!disabled} expand={width === undefined} fill={width === undefined} widthRequest={width} heightRequest={height} onClick={disabled ? undefined : onClick}>
      {children}
    </Button>
  );
}
