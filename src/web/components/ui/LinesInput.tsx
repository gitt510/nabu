import { Textarea } from "@mantine/core";
import { getHotkeyHandler } from "@mantine/hooks";

/** 複数行の入力。hideLabel なら題は見せず読み上げにだけ渡す（題が外にあるとき）。onBlur は欄を離れたとき。Enter は改行なので、⌘Enter（Ctrl+Enter）で囲んでいる form を送る。変換中の Enter は送らない */
export const LinesInput = ({
  label,
  hideLabel = false,
  description,
  placeholder,
  value,
  onChange,
  onBlur,
  error,
}: {
  label: string;
  hideLabel?: boolean;
  description?: string;
  placeholder?: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  error?: string;
}) => (
  <Textarea
    label={hideLabel ? undefined : label}
    aria-label={hideLabel ? label : undefined}
    description={description}
    placeholder={placeholder}
    value={value}
    onChange={(e) => onChange(e.currentTarget.value)}
    onBlur={onBlur}
    onKeyDown={(e) => {
      if (e.nativeEvent.isComposing) return;
      getHotkeyHandler([["mod+Enter", () => e.currentTarget.form?.requestSubmit()]])(e);
    }}
    error={error}
    autosize
    minRows={3}
    data-autofocus
  />
);
