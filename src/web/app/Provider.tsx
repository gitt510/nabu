import type { ReactNode } from "react";
import {
  Badge,
  createTheme,
  type CSSVariablesResolver,
  Kbd,
  localStorageColorSchemeManager,
  MantineProvider,
} from "@mantine/core";

// 見た目の CSS は package のもの（Mantine の core と dates、書体）だけで、theme と一緒にここで読む。自前の CSS は持たない
import "@mantine/core/styles.css";
import "@mantine/dates/styles.css";
import "@fontsource-variable/noto-sans-jp";
import "@fontsource-variable/noto-sans-mono";

// 書体は Noto Sans JP / Mono（上で package から読む）。色は Mantine の既定の palette だけ。
// 文字は 14px を床にする：xs を sm と同じ 14px に上げ、どの部品が xs を使っても 14px より小さくならない。
// Badge と Kbd は段階表を使わず自前の大きさ（10px 前後）を持つので、ここで床に合わせる
const theme = createTheme({
  primaryColor: "teal",
  fontSizes: { xs: "0.875rem", sm: "0.875rem", md: "1rem", lg: "1.125rem", xl: "1.25rem" },
  fontFamily: '"Noto Sans JP Variable", -apple-system, BlinkMacSystemFont, sans-serif',
  fontFamilyMonospace: '"Noto Sans Mono Variable", ui-monospace, Menlo, monospace',
  components: {
    Badge: Badge.extend({
      vars: () => ({
        root: { "--badge-fz": "var(--mantine-font-size-xs)", "--badge-height": "1.375rem" },
      }),
    }),
    Kbd: Kbd.extend({ vars: () => ({ root: { "--kbd-fz": "var(--mantine-font-size-xs)" } }) }),
  },
  headings: {
    fontFamily: '"Noto Sans JP Variable", -apple-system, BlinkMacSystemFont, sans-serif',
  },
});

// dimmed は Mantine の既定（light gray.6 / dark dark.2）だと 14px の文字で AA（4.5:1）に届かない。
// 既定の palette から一段濃い色を指す：light gray.7（約 8:1）、dark dark.1（約 7.7:1）
const resolver: CSSVariablesResolver = () => ({
  variables: {},
  light: { "--mantine-color-dimmed": "var(--mantine-color-gray-7)" },
  dark: { "--mantine-color-dimmed": "var(--mantine-color-dark-1)" },
});

/** light / dark の明示選択だけを保存する key。index.html の inline script と共有する */
const colorSchemeManager = localStorageColorSchemeManager({ key: "nabu-color-scheme" });

export function Provider({ children }: { children: ReactNode }) {
  return (
    <MantineProvider
      theme={theme}
      cssVariablesResolver={resolver}
      colorSchemeManager={colorSchemeManager}
      defaultColorScheme="auto"
    >
      {children}
    </MantineProvider>
  );
}
