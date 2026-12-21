import { Checkbox as MantineCheckbox } from "@mantine/core";

/**
 * やった / まだ、の印だけ。文字は隣に別に置く（押して直せるように）。label は読み上げ用。
 * round は丸い印（一覧の task）にし、indeterminate は「やめた」を横棒で示す
 */
export const CheckMark = ({
  label,
  checked,
  onChange,
  round = false,
  indeterminate = false,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  round?: boolean;
  indeterminate?: boolean;
}) => (
  <MantineCheckbox
    aria-label={label}
    checked={checked}
    indeterminate={indeterminate}
    radius={round ? "xl" : undefined}
    onChange={(e) => onChange(e.currentTarget.checked)}
  />
);
