import { Box, Group, TextInput } from "@mantine/core";

import { PlusIcon } from "./icons";

/**
 * 一覧の末尾に 1 行足す欄。＋の印と、枠のない入力に点線の下線だけを引き、Enter で足す（button は置かない）。
 * ＋は checkbox と同じ幅に置くので、checklist では入力の文字が項目の文字と揃う。
 * onEscape があれば Esc で、onBlur があれば欄の外へ focus が移ったときに呼ぶ
 */
export const AddLine = ({
  label,
  placeholder,
  value,
  onChange,
  onSubmit,
  onEscape,
  onBlur,
  autoFocus = false,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onEscape?: () => void;
  onBlur?: () => void;
  autoFocus?: boolean;
}) => (
  <Box
    component="form"
    onSubmit={(e) => {
      e.preventDefault();
      onSubmit();
    }}
  >
    <Group gap="sm" wrap="nowrap" c="dimmed">
      <Box w="1.25rem" style={{ display: "flex", justifyContent: "center" }} aria-hidden>
        <PlusIcon size={16} />
      </Box>
      <TextInput
        flex={1}
        variant="unstyled"
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.currentTarget.value)}
        onBlur={onBlur}
        onKeyDown={(e) => {
          if (e.key === "Escape" && onEscape) onEscape();
        }}
        style={{ borderBottom: "1px dashed var(--mantine-color-default-border)" }}
      />
    </Group>
  </Box>
);
