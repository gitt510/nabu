import type { CSSProperties, ReactNode, Ref } from "react";
import { Anchor, Badge, type BadgeProps, CloseButton } from "@mantine/core";

import type { IconComponent } from "./icons";

/**
 * 小さな丸い札。塗らずに枠だけを引くので、題の横に並べても浮かない。題の横では予定日や link を示し、開いた task の下では
 * 予定や link を付け外しする。href を渡すと別の tab で開く link に、onClick を渡すと押せる札に、onRemove を渡すと × で外せる札になる。
 * active は今決まっている値を teal で示す。Popover の的にもなれるよう、受け取った残りの props は札にそのまま渡す
 */
export const Tag = ({
  icon: Icon,
  children,
  href,
  active = false,
  onClick,
  onRemove,
  removeLabel = "Remove",
  ref,
  ...rest
}: {
  icon?: IconComponent;
  children: ReactNode;
  href?: string;
  active?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  removeLabel?: string;
  ref?: Ref<HTMLElement>;
}) => {
  const look = {
    ...rest,
    variant: "outline",
    color: active ? "teal" : "gray",
    radius: "xl",
    tt: "none",
    fw: 400,
    leftSection: Icon ? <Icon size={12} /> : undefined,
    rightSection: onRemove ? (
      <CloseButton
        size={16}
        iconSize={12}
        variant="transparent"
        c="inherit"
        aria-label={removeLabel}
        onClick={onRemove}
      />
    ) : undefined,
    style: {
      cursor: onClick ? "pointer" : undefined,
      ...(active
        ? {}
        : {
            "--badge-bd": "1px solid var(--mantine-color-default-border)",
            "--badge-color": onClick ? "var(--mantine-color-dimmed)" : "var(--mantine-color-text)",
          }),
    } as CSSProperties,
    children: href ? (
      <Anchor href={href} target="_blank" rel="noopener" c="inherit" inherit underline="hover">
        {children}
      </Anchor>
    ) : (
      children
    ),
  } satisfies BadgeProps;
  return onClick ? (
    <Badge
      component="button"
      type="button"
      onClick={onClick}
      ref={ref as Ref<HTMLButtonElement>}
      {...look}
    />
  ) : (
    <Badge component="span" ref={ref as Ref<HTMLSpanElement>} {...look} />
  );
};
