import React from 'react';
import { StyleSheet, Text as NativeText, TextProps } from 'react-native';
import { useLanguage } from '../i18n/LanguageContext';
import { typography } from '../config/theme';

/** Translate recognized static copy while leaving user/provider data untouched. */
export function LocalizedText({ children, style, ...props }: TextProps) {
  const { t } = useLanguage();
  const flattenedStyle = StyleSheet.flatten(style);
  const fontWeight = flattenedStyle?.fontWeight;
  const fontFamily = flattenedStyle?.fontFamily ??
    (fontWeight === '700' || fontWeight === 'bold'
      ? typography.fontFamily.bold
      : fontWeight === '500' || fontWeight === '600' || fontWeight === 'semibold'
        ? typography.fontFamily.medium
        : typography.fontFamily.regular);
  const localizedChildren = React.Children.map(children, (child) =>
    typeof child === 'string' ? t(child) : child,
  );
  return <NativeText {...props} style={[{ fontFamily }, style]}>{localizedChildren}</NativeText>;
}
