/**
 * nabu の土台の部品の玄関。@mantine/* と @tabler/icons-react を import してよいのはこの directory だけ（app/ の Provider と Shell は @mantine/* だけ例外）で、
 * components と pages はここから役割（見出し・補足・一覧の行…）を選ぶだけにする。大きさと色は部品が決める。
 * この file は ui の file から出し直すだけで、ライブラリを直に参照しない（素通しにしない）
 */

// 並べる（間隔と揃え方の props だけを持つ）
export { Page } from "./Page";
export { Stack } from "./Stack";
export { SideColumn } from "./SideColumn";
export { Group } from "./Group";
export { Form } from "./Form";
export { Bento, Tile } from "./Bento";

// 文字
export { Caption } from "./Caption";
export { ErrorText } from "./ErrorText";
export { ExternalLink } from "./ExternalLink";
export { Tag } from "./Tag";

// 入力と操作
export { Button } from "./Button";
export { IconButton } from "./IconButton";
export { MoreMenu } from "./MoreMenu";
export { Checkbox } from "./Checkbox";
export { CheckMark } from "./CheckMark";
export { TextButton } from "./TextButton";
export { AddLine } from "./AddLine";
export { LineInput } from "./LineInput";
export { LinesInput } from "./LinesInput";
export { Choice } from "./Choice";
export { DatePickerButton } from "./DatePickerButton";
export { CheckFacet } from "./Facet";
export { type FoldColumn, FoldTable } from "./FoldTable";

// 組み立て
export { FRAME_HEADER_HEIGHT, Frame, FrameActions } from "./Frame";
export { Section } from "./Section";
export { Passage } from "./Passage";
export { FoldSections } from "./FoldSections";
export { EntryCard } from "./EntryCard";
export { Dialog } from "./Dialog";
export { EmptyState } from "./EmptyState";
export { KeyTable } from "./KeyTable";
export { DayList } from "./DayList";
export { StackTable } from "./StackTable";
export { Prose } from "./Prose";
export { Forecast, type ForecastDay, type ForecastHour, type Sky } from "./Forecast";

export * from "./icons";

export * from "./hooks";
