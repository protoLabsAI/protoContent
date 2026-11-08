import type { CSSProperties, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import * as RDropdown from "@radix-ui/react-dropdown-menu";
import * as RSlider from "@radix-ui/react-slider";
import { cx } from "./internal";
import { useTouchTriggerProps } from "./touch-trigger.internal";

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

/** Label + an arbitrary control — a `Select`, `Combobox`, password `Input`, or an input
 *  with an adjacent `datalist`. `Field` renders its OWN input, so it can't host these;
 *  FormField slots `children` where Field puts its input, with an optional `hint` below. */
export function FormField({
  label,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx("pl-field", className)}>
      <span className="pl-field__label">{label}</span>
      {children}
      {hint != null && <span className="pl-field__hint">{hint}</span>}
    </label>
  );
}

export function Input({
  className,
  icon,
  onClear,
  clearLabel = "Clear",
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & {
  /** Optional leading glyph (e.g. a search icon) shown inside the field's left
   *  padding. The input reserves room for it; the wrapper carries `className`
   *  (width/flex) so it lays out like a plain input. */
  icon?: ReactNode;
  /** When set, a trailing clear button (a DS-owned X glyph) is rendered inside the
   *  field's right padding; activating it calls `onClear` (type="button", so it never
   *  submits an enclosing form). Composes with `icon`. The button follows the input's
   *  disabled state. */
  onClear?: () => void;
  /** Accessible name for the clear button. */
  clearLabel?: string;
}) {
  // Fast path: no affixes → a bare input (byte-for-byte the pre-affix output).
  if (!icon && !onClear) return <input className={cx("pl-input", className)} {...rest} />;
  return (
    <span className={cx("pl-input-affix", onClear && "pl-input-affix--trailing", className)}>
      {icon != null && (
        <span className="pl-input-affix__icon" aria-hidden>
          {icon}
        </span>
      )}
      <input
        className={cx("pl-input", icon != null && "pl-input--with-icon", onClear && "pl-input--with-trailing")}
        {...rest}
      />
      {onClear && (
        <button
          type="button"
          className="pl-input-affix__btn"
          onClick={onClear}
          aria-label={clearLabel}
          disabled={rest.disabled}
        >
          {/* DS-owned X glyph (no icon-package dependency — plugin iframes have none). */}
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </span>
  );
}

/** A password field with a reveal toggle. Same props as `Input` (it *is* one);
 *  `type` is managed internally — the trailing eye button swaps the value between
 *  masked and plain text. The toggle is `tabIndex={-1}` so tabbing flows field →
 *  field, not field → eye → field. */
export function SecretInput({
  className,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [shown, setShown] = useState(false);
  return (
    <span className={cx("pl-input-affix pl-input-affix--trailing", className)}>
      <input className="pl-input pl-input--with-trailing" type={shown ? "text" : "password"} {...rest} />
      <button
        type="button"
        className="pl-input-affix__btn"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? "Hide" : "Show"}
        aria-pressed={shown}
        tabIndex={-1}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {shown ? (
            <>
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </>
          ) : (
            <>
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </>
          )}
        </svg>
      </button>
    </span>
  );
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

/** An option for `DropdownSelect`. `label` defaults to `value`. */
export type DropdownSelectOption = {
  value: string;
  label?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
};

/** A themed, popover-backed single-select. Unlike the native `Select` — whose
 *  *open* option list is OS-drawn and ignores our tokens — the option list here is
 *  a Radix-portaled popover (the same `.pl-menu` surface as `Menu`), so it follows
 *  `--pl-*` in any theme and matches the console in dark mode. Radix owns keyboard
 *  nav, type-ahead, and collision-aware positioning; the list announces as a menu
 *  of single-select (radio) items.
 *
 *  Controlled via `value` / `onValueChange` (the DS convention — cf. `Combobox`,
 *  `RadioGroup`), with an `options` array. The trigger reuses the `.pl-select`
 *  closed-control styling, so it sits inside a `FormField` like the native one.
 *  Pass `name` to mirror the value into a hidden input for native form submission.
 *  Keep the native `Select` for plain forms where OS chrome is acceptable. (#274) */
export function DropdownSelect({
  value,
  onValueChange,
  options,
  placeholder = "Select…",
  disabled,
  align = "start",
  id,
  name,
  className,
  "aria-label": ariaLabel,
}: {
  value?: string;
  onValueChange?: (value: string) => void;
  options: DropdownSelectOption[];
  /** Shown (muted) when nothing is selected. */
  placeholder?: ReactNode;
  disabled?: boolean;
  align?: "start" | "center" | "end";
  id?: string;
  /** When set, mirrors `value` into a hidden input so the control submits in a form. */
  name?: string;
  className?: string;
  "aria-label"?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  // On touch/pen, open on the trailing click instead of Radix's pointerdown toggle, so a single
  // tap doesn't open-then-immediately-close the menu (protoAgent#4534). Mouse/keyboard unchanged.
  const touchTrigger = useTouchTriggerProps({ open, setOpen, disabled });
  return (
    <RDropdown.Root open={open} onOpenChange={setOpen} modal={false}>
      <RDropdown.Trigger asChild disabled={disabled} {...touchTrigger}>
        <button
          type="button"
          id={id}
          className={cx("pl-input", "pl-select", "pl-dropselect", className)}
          aria-label={ariaLabel}
        >
          <span className={cx("pl-dropselect__value", selected == null && "pl-dropselect__value--placeholder")}>
            {selected ? selected.label ?? selected.value : placeholder}
          </span>
          <svg className="pl-dropselect__caret" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M4 6l4 4 4-4" />
          </svg>
        </button>
      </RDropdown.Trigger>
      {/* Disabled mirrors native <select disabled>: a disabled control isn't submitted. */}
      {name != null && <input type="hidden" name={name} value={value ?? ""} disabled={disabled} />}
      <RDropdown.Portal>
        <RDropdown.Content
          className="pl-menu pl-dropselect__menu"
          align={align}
          sideOffset={4}
          collisionPadding={8}
          loop
        >
          <RDropdown.RadioGroup value={value} onValueChange={(v) => onValueChange?.(v)}>
            {options.map((o) => (
              <RDropdown.RadioItem
                key={o.value}
                className="pl-menu__item pl-dropselect__item"
                value={o.value}
                disabled={o.disabled}
              >
                <span className="pl-dropselect__check" aria-hidden>
                  <RDropdown.ItemIndicator>
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3.5 8.5L6.5 11.5L12.5 4.5" />
                    </svg>
                  </RDropdown.ItemIndicator>
                </span>
                {o.icon != null && (
                  <span className="pl-menu__icon" aria-hidden>
                    {o.icon}
                  </span>
                )}
                <span className="pl-menu__label">{o.label ?? o.value}</span>
              </RDropdown.RadioItem>
            ))}
          </RDropdown.RadioGroup>
        </RDropdown.Content>
      </RDropdown.Portal>
    </RDropdown.Root>
  );
}

/** Type-or-pick text input (datalist-backed). Unlike `Select`, free text is always
 *  valid — `options` are suggestions, not a membership constraint. The native
 *  `<datalist>` gives keyboard-accessible, zero-popover-state autocomplete; its id is
 *  generated so callers don't manage it. Controlled via `value` / `onValueChange`;
 *  the rest of the input attributes (id, name, placeholder, disabled, aria-*, data-*)
 *  spread onto the input. (#240) */
export function Combobox({
  value,
  options,
  onValueChange,
  className,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "list"> & {
  value?: string;
  options: string[];
  onValueChange?: (value: string) => void;
}) {
  const listId = useId();
  return (
    <>
      <input
        {...rest}
        className={cx("pl-input", "pl-combobox", className)}
        value={value ?? ""}
        list={listId}
        onChange={(e) => onValueChange?.(e.target.value)}
      />
      <datalist id={listId}>
        {/* de-dupe so duplicate suggestions don't trip React's key warning (or render twice) */}
        {[...new Set(options)].map((opt) => (
          <option key={opt} value={opt} />
        ))}
      </datalist>
    </>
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

/** Single-thumb range slider. Controlled via `value` / `onValueChange` (the DS
 *  convention — cf. `Switch`, `RadioGroup`). Built on Radix Slider, so the thumb is a
 *  real `role="slider"` with full keyboard support out of the box: arrow keys move by
 *  `step`, PageUp/PageDown by a larger step, Home/End jump to `min`/`max`. `label`
 *  renders a visible, associated label; when there is no visible label pass `ariaLabel`
 *  for the accessible name. `showValue` adds a live readout, and `formatValue` formats
 *  both that readout and the thumb's `aria-valuetext`. (#643) */
export function Slider({
  value,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  label,
  ariaLabel,
  showValue,
  formatValue,
  size = "md",
  disabled,
  className,
  id,
  name,
}: {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: ReactNode;
  /** Accessible name used when there is no visible `label`. */
  ariaLabel?: string;
  /** Render a visible value readout next to the label. */
  showValue?: boolean;
  /** Format the readout and the thumb's `aria-valuetext` (e.g. "70%"). */
  formatValue?: (value: number) => string;
  size?: "md" | "sm";
  disabled?: boolean;
  className?: string;
  id?: string;
  /** When set, mirrors `value` into a hidden input so the control submits in a form. */
  name?: string;
}) {
  const labelId = useId();
  const hasLabel = label != null;
  const display = formatValue ? formatValue(value) : String(value);
  return (
    <div className={cx("pl-slider", size === "sm" && "pl-slider--sm", disabled && "pl-slider--disabled", className)}>
      {(hasLabel || showValue) && (
        <div className="pl-slider__header">
          {hasLabel && (
            <span className="pl-slider__label" id={labelId}>
              {label}
            </span>
          )}
          {showValue && <span className="pl-slider__value">{display}</span>}
        </div>
      )}
      <RSlider.Root
        className="pl-slider__root"
        id={id}
        name={name}
        value={[value]}
        onValueChange={([next]) => onValueChange(next)}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
      >
        <RSlider.Track className="pl-slider__track">
          <RSlider.Range className="pl-slider__range" />
        </RSlider.Track>
        {/* aria-labelledby wins over Radix's auto aria-label; aria-valuetext is set only
            when formatValue is given, so default sliders keep a bare aria-valuenow. */}
        <RSlider.Thumb
          className="pl-slider__thumb"
          aria-label={hasLabel ? undefined : ariaLabel}
          aria-labelledby={hasLabel ? labelId : undefined}
          aria-valuetext={formatValue ? display : undefined}
        />
      </RSlider.Root>
    </div>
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

type RadioCardCtx = {
  name?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
};
const RadioCardContext = createContext<RadioCardCtx | null>(null);

/** Groups RadioCards — a single-select set of pressable cards (icon + title + blurb),
 *  laid out in an auto-fit grid (`min` is the column floor; a 2-card set lands side by
 *  side). Owns the selected `value` + change handler, like RadioGroup. */
export function RadioCardGroup({
  value,
  onValueChange,
  name,
  disabled,
  min = "200px",
  className,
  children,
}: {
  value?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  disabled?: boolean;
  min?: string;
  className?: string;
  children: ReactNode;
}) {
  // Native radios group by `name` — fall back to a stable generated one so arrow-key
  // navigation + single-select work even when the caller omits it.
  const autoName = useId();
  return (
    <div
      className={cx("pl-radiocard-group", className)}
      role="radiogroup"
      style={{ "--pl-radiocard-min": min } as CSSProperties}
    >
      <RadioCardContext.Provider value={{ name: name || autoName, value, onValueChange, disabled }}>
        {children}
      </RadioCardContext.Provider>
    </div>
  );
}

/** A single selectable card. Reads selection from the enclosing RadioCardGroup. Any of
 *  `icon` / `title` / `blurb` are optional, so it covers icon-led tiles and plain
 *  title+blurb choices alike. */
export function RadioCard({
  value,
  icon,
  title,
  blurb,
  action,
  disabled,
  className,
}: {
  value: string;
  icon?: ReactNode;
  title?: ReactNode;
  blurb?: ReactNode;
  /** Independent action outside the radio label. The caller owns its disabled state. */
  action?: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  const ctx = useContext(RadioCardContext);
  const isDisabled = disabled || ctx?.disabled;
  const selected = ctx?.value === value;
  // A real radio input (visually hidden) drives the card — native arrow-key navigation,
  // roving focus, and form submission via the group's `name`. The card is its label.
  const cardClass = cx("pl-radiocard", selected && "pl-radiocard--selected", isDisabled && "pl-radiocard--disabled", className);
  const content = (
    <>
      <input
        type="radio"
        className="pl-radiocard__input"
        name={ctx?.name}
        value={value}
        checked={selected}
        disabled={isDisabled}
        onChange={() => ctx?.onValueChange?.(value)}
      />
      {icon != null && <span className="pl-radiocard__icon">{icon}</span>}
      {title != null && <span className="pl-radiocard__title">{title}</span>}
      {blurb != null && <span className="pl-radiocard__blurb">{blurb}</span>}
    </>
  );
  // Preserve the original label-only DOM when no independent action is supplied.
  if (action == null) return <label className={cardClass}>{content}</label>;
  return (
    <div className={cx(cardClass, "pl-radiocard--with-action")}>
      <label className="pl-radiocard__hit">{content}</label>
      <div className="pl-radiocard__action">{action}</div>
    </div>
  );
}

/** Inline rename: a text label that flips to an input in place — Enter commits,
 *  Esc cancels, blur commits (or cancels via `commitOnBlur={false}`). Uncontrolled
 *  by default (double-click / Enter to edit); pass `editing` + `onEditingChange` to
 *  drive it from a host (e.g. a paired trigger). The input is `font: inherit`, so the
 *  flip is visually seamless. The canonical inline-edit control — TabBar renders this. */
export function EditableText({
  value,
  onCommit,
  onCancel,
  validate,
  commitOnBlur = true,
  editing: editingProp,
  onEditingChange,
  placeholder,
  className,
  inputClassName,
  "aria-label": ariaLabel,
}: {
  value: string;
  onCommit: (next: string) => void;
  onCancel?: () => void;
  /** Optional inline validity — a falsy result blocks commit (stays in edit). */
  validate?: (v: string) => boolean;
  /** Blur commits (default) or cancels. */
  commitOnBlur?: boolean;
  /** Controlled edit state. Omit for uncontrolled (double-click to edit). */
  editing?: boolean;
  onEditingChange?: (editing: boolean) => void;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  "aria-label"?: string;
}) {
  const [uncontrolled, setUncontrolled] = useState(false);
  const editing = editingProp ?? uncontrolled;
  const setEditing = (v: boolean) => {
    if (editingProp === undefined) setUncontrolled(v);
    onEditingChange?.(v);
  };
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  // Composition (IME) lifecycle is tracked explicitly — `:focus-within` and a bare
  // keydown are NOT reliable composition guards. `composing` mirrors
  // compositionstart/compositionend; `nativeEvent.isComposing` is the per-event
  // authority, and we honor either. `finalized` ends a session exactly once — the
  // keyboard path *then* a trailing blur must not double-fire onCommit /
  // onEditingChange. `pendingBlur` defers a blur that lands mid-composition so we
  // never commit a half-formed IME draft.
  const composingRef = useRef(false);
  const finalizedRef = useRef(false);
  const pendingBlurRef = useRef(false);
  // Reset the draft (and the per-session guards) each time editing (re)starts, so a
  // fresh session always commits/cancels normally.
  useEffect(() => {
    if (editing) {
      setDraft(value);
      composingRef.current = false;
      finalizedRef.current = false;
      pendingBlurRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  const invalid = validate ? !validate(draft.trim()) : false;
  const commit = () => {
    if (finalizedRef.current) return; // session already ended (e.g. Enter, then blur)
    // Finalize from the input's live DOM value, not the render-captured `draft`.
    // Some engines fire the final IME `input` event *after* compositionend, so a
    // blur deferred through compositionend would otherwise commit the pre-final
    // draft (saving wrong text, or discarding a real rename as "unchanged"). The
    // DOM node always holds the settled value by finalize time.
    const next = (inputRef.current?.value ?? draft).trim();
    if (validate && !validate(next)) return; // stay in edit while invalid — session stays live
    finalizedRef.current = true;
    if (next && next !== value) onCommit(next);
    setEditing(false);
  };
  const cancel = () => {
    if (finalizedRef.current) return; // session already ended (e.g. Escape, then blur)
    finalizedRef.current = true;
    setDraft(value);
    onCancel?.();
    setEditing(false);
  };

  if (!editing) {
    return (
      <span
        className={cx("pl-editable", className)}
        tabIndex={0}
        role="button"
        aria-label={ariaLabel}
        onDoubleClick={() => setEditing(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === "F2") {
            e.preventDefault();
            setEditing(true);
          }
        }}
      >
        {value || placeholder}
      </span>
    );
  }
  return (
    <input
      ref={inputRef}
      className={cx("pl-editable__input", invalid && "pl-editable__input--invalid", inputClassName)}
      autoFocus
      value={draft}
      placeholder={placeholder}
      aria-label={ariaLabel}
      aria-invalid={invalid || undefined}
      onChange={(e) => setDraft(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      onCompositionStart={() => {
        composingRef.current = true;
      }}
      onCompositionEnd={() => {
        composingRef.current = false;
        // A blur that arrived mid-composition was deferred — finalize it now that the
        // composition has closed. commit() reads the input's live DOM value (which
        // already holds the final composed text) rather than the `draft` state, whose
        // final IME `input` event may not have fired yet.
        if (pendingBlurRef.current) {
          pendingBlurRef.current = false;
          if (commitOnBlur) commit();
          else cancel();
        }
      }}
      onBlur={() => {
        // Never commit/cancel off a blur while a composition is open — that would
        // finalize a partial IME draft. Defer to onCompositionEnd instead.
        if (composingRef.current) {
          pendingBlurRef.current = true;
          return;
        }
        if (commitOnBlur) commit();
        else cancel();
      }}
      onKeyDown={(e) => {
        // While composing, Enter/Escape belong to the IME (confirm/cancel the
        // candidate), not to the edit session. Honor both the per-event flag and the
        // tracked lifecycle, since some engines fire only one of them.
        if (e.nativeEvent.isComposing || composingRef.current) return;
        if (e.key === "Enter") {
          e.preventDefault();
          commit();
        } else if (e.key === "Escape") {
          e.preventDefault();
          cancel();
        }
      }}
    />
  );
}
