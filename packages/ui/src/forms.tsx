import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cx } from "./internal";

/** A labeled input/textarea bound to a string value (form fields, editors). */
export function Field({
  label,
  value,
  multiline,
  readOnly,
  placeholder,
  onValueChange,
  className,
}: {
  label: ReactNode;
  value?: string;
  multiline?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  onValueChange?: (value: string) => void;
  className?: string;
}) {
  const shared = {
    className: "pl-field__input",
    value,
    readOnly,
    placeholder,
    onChange: (e: { target: { value: string } }) => onValueChange?.(e.target.value),
  };
  return (
    <label className={cx("pl-field", className)}>
      <span className="pl-field__label">{label}</span>
      {multiline ? <textarea {...shared} /> : <input {...shared} />}
    </label>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx("pl-input", className)} {...rest} />;
}
export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx("pl-input", "pl-textarea", className)} {...rest} />;
}
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx("pl-input", "pl-select", className)} {...rest}>
      {children}
    </select>
  );
}

/** Toggle switch. Controlled via `checked` / `onCheckedChange`. */
export function Switch({
  checked,
  onCheckedChange,
  disabled,
  label,
  className,
}: {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  label?: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx("pl-switch", disabled && "pl-switch--disabled", className)}>
      <input
        type="checkbox"
        className="pl-switch__input"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onCheckedChange?.(e.target.checked)}
      />
      <span className="pl-switch__track" aria-hidden>
        <span className="pl-switch__thumb" />
      </span>
      {label != null && <span className="pl-switch__label">{label}</span>}
    </label>
  );
}

/** Checkbox. Controlled via `checked` / `onCheckedChange`. */
export function Checkbox({
  checked,
  onCheckedChange,
  disabled,
  label,
  className,
}: {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  label?: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx("pl-checkbox", disabled && "pl-checkbox--disabled", className)}>
      <input
        type="checkbox"
        className="pl-checkbox__input"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onCheckedChange?.(e.target.checked)}
      />
      <span className="pl-checkbox__box" aria-hidden />
      {label != null && <span className="pl-checkbox__label">{label}</span>}
    </label>
  );
}
