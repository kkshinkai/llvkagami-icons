import { createContext, createElement, useContext, type ReactNode } from 'react';

export interface IconContextValue {
  size?: number | string;
  color?: string;
  strokeWidth?: number | string;
  absoluteStrokeWidth?: boolean;
  className?: string;
}

export interface IconProviderProps extends IconContextValue {
  children?: ReactNode;
}

const IconContext = createContext<IconContextValue>({});

export function useIconContext(): IconContextValue {
  return useContext(IconContext);
}

export function IconProvider({
  children,
  size,
  color,
  strokeWidth,
  absoluteStrokeWidth,
  className,
}: IconProviderProps) {
  const parent = useContext(IconContext);
  const value: IconContextValue = {
    size: size ?? parent.size,
    color: color ?? parent.color,
    strokeWidth: strokeWidth ?? parent.strokeWidth,
    absoluteStrokeWidth: absoluteStrokeWidth ?? parent.absoluteStrokeWidth,
    className: className ?? parent.className,
  };
  return createElement(IconContext.Provider, { value }, children);
}
