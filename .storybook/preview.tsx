import { definePreview } from '@storybook/react-vite'
import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import { LocaleProvider, type Locale } from '../src/i18n/useLocale';
import { ThemeRoot, type Theme } from './ThemeRoot';
import '../src/index.css';

export default definePreview({
  addons: [addonA11y(), addonDocs()],
  globalTypes: {
    locale: {
      description: 'Language and direction',
      toolbar: {
        title: 'Locale',
        icon: 'globe',
        items: [
          { value: 'en', title: 'English' },
          { value: 'id', title: 'Bahasa Indonesia' },
          { value: 'ar', title: 'العربية (RTL)' },
        ],
        dynamicTitle: true,
      },
    },
    theme: {
      description: 'Color theme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { locale: 'en', theme: 'light' },
  decorators: [
    (Story, { globals }) => (
      <ThemeRoot theme={(globals.theme as Theme) ?? 'light'}>
        <LocaleProvider locale={(globals.locale as Locale) ?? 'en'}>
          <Story />
        </LocaleProvider>
      </ThemeRoot>
    ),
  ],
  parameters: {
    a11y: { test: 'error' },
    options: {
      storySort: { order: ['Introduction', 'Demo', 'Components'] },
    },
    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },
  },
});
