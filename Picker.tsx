import * as Select from "@radix-ui/react-select";
import { Children, isValidElement, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";

export default function Picker({
  children,
  value,
  disabled,
  onChange,
  "aria-label": label,
}: {
  children: ReactNode;
  value: string | number;
  disabled?: boolean;
  "aria-label": string;
  onChange: (e: { target: { value: string } }) => void;
}) {
  const options = Children.toArray(children).flatMap((node) => {
    if (
      !isValidElement<{
        value?: string | number;
        disabled?: boolean;
        children: ReactNode;
      }>(node)
    )
      return [];
    const text = Children.toArray(node.props.children).join("");
    return [
      {
        text,
        disabled: node.props.disabled,
        value: String(node.props.value ?? (disabled ? "" : text)),
      },
    ];
  });
  const selected = options.find((o) => o.value === String(value));
  return (
    <Select.Root
      disabled={disabled}
      value={"v" + value}
      onValueChange={(v) => onChange({ target: { value: v.slice(1) } })}
    >
      <Select.Trigger aria-label={label} className="picker">
        <span>{selected?.text || label}</span>
        <Select.Icon asChild>
          <ChevronDown />
        </Select.Icon>
      </Select.Trigger>
      <Select.Content
        className="pickerPop"
        position="popper"
        sideOffset={7}
        collisionPadding={12}
        align="start"
      >
        <Select.Viewport className="pickerList">
          {options.map((o) => (
            <Select.Item
              key={o.value}
              className="pickerItem"
              value={"v" + o.value}
              disabled={o.disabled}
            >
              <Select.ItemText>{o.text}</Select.ItemText>
              <Select.ItemIndicator>
                <Check />
              </Select.ItemIndicator>
            </Select.Item>
          ))}
        </Select.Viewport>
      </Select.Content>
    </Select.Root>
  );
}
