import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { createContext, useContext } from "react";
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

/** Toggle switch. Controlled via `checked` / `onCheckedChange`. Spreads the
 *  rest of the input attributes (id, name, aria-*, data-*) onto the inner input —
 *  so an external `<label htmlFor>` can associate. */
export function Switch({
  checked,
  onCheckedChange,
  label,
  className,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "type"> & {
  onCheckedChange?: (checked: boolean) => void;
  label?: ReactNode;
}) {
  return (
    <label className={cx("pl-switch", rest.disabled && "pl-switch--disabled", className)}>
      <input
        type="checkbox"
        {...rest}
        className="pl-switch__input"
        checked={checked}
        onChange={(e) => onCheckedChange?.(e.target.checked)}
      />
      <span className="pl-switch__track" aria-hidden>
        <span className="pl-switch__thumb" />
      </span>
      {label != null && <span className="pl-switch__label">{label}</span>}
    </label>
  );
}

/** Checkbox. Controlled via `checked` / `onCheckedChange`. Spreads the rest of
 *  the input attributes (id, name, aria-*, data-*) onto the inner input, so an
 *  external `<label htmlFor>` can associate. */
export function Checkbox({
  checked,
  onCheckedChange,
  label,
  className,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "type"> & {
  onCheckedChange?: (checked: boolean) => void;
  label?: ReactNode;
}) {
  return (
    <label className={cx("pl-checkbox", rest.disabled && "pl-checkbox--disabled", className)}>
      <input
        type="checkbox"
        {...rest}
        className="pl-checkbox__input"
        checked={checked}
        onChange={(e) => onCheckedChange?.(e.target.checked)}
      />
      <span className="pl-checkbox__box" aria-hidden />
      {label != null && <span className="pl-checkbox__label">{label}</span>}
    </label>
  );
}

type RadioCtx = {
  name?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
};
const RadioContext = createContext<RadioCtx | null>(null);

/** Groups radios — owns the selected `value`, a shared `name`, and the change
 *  handler. Wrap Radio children. */
export function RadioGroup({
  value,
  onValueChange,
  name,
  disabled,
  className,
  children,
}: {
  value?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cx("pl-radiogroup", className)} role="radiogroup">
      <RadioContext.Provider value={{ name, value, onValueChange, disabled }}>
        {children}
      </RadioContext.Provider>
    </div>
  );
}

/** A single radio option. Reads selection + name from the enclosing RadioGroup. */
export function Radio({
  value,
  label,
  disabled,
  className,
}: {
  value: string;
  label?: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  const ctx = useContext(RadioContext);
  const isDisabled = disabled || ctx?.disabled;
  return (
    <label className={cx("pl-radio", isDisabled && "pl-radio--disabled", className)}>
      <input
        type="radio"
        className="pl-radio__input"
        name={ctx?.name}
        value={value}
        checked={ctx?.value === value}
        disabled={isDisabled}
        onChange={() => ctx?.onValueChange?.(value)}
      />
      <span className="pl-radio__control" aria-hidden />
      {label != null && <span className="pl-radio__label">{label}</span>}
    </label>
  );
}
