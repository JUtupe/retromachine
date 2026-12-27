import { withThemeByClassName } from "@storybook/addon-themes";
import type { Preview } from "@storybook/react-vite";
import { useLanguageStore } from "../src/store/useLanguageStore";
import "../src/App.css";
import "./../src/index.css";

const preview: Preview = {
  // Stories use the language of the browser, like the app.
  beforeAll: () => useLanguageStore.getState().setPreference("system"),

  parameters: {
    actions: { argTypesRegex: "^on[A-Z].*" },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },
    backgrounds: {
      options: {
        background: {
          name: "background",
          value: "var(--background)",
        },
        card: {
          name: "card",
          value: "var(--card)",
        },
      },
    },
  },

  decorators: [
    withThemeByClassName({
      themes: {
        light: "light",
        dark: "dark",
      },
      defaultTheme: "light",
    }),
  ],

  tags: ["autodocs"],

  initialGlobals: {
    backgrounds: {
      value: "background",
    },
  },
};

export default preview;
