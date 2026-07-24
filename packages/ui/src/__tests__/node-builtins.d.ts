// Minimal ambient types for the node builtins theming.test.tsx uses. The package
// tsconfig pins `types` to react/react-dom (no @types/node — the runtime suites
// are plain `node --test` files), but a .tsx suite IS typechecked, so the few
// signatures it needs are declared here. If @types/node is ever added to this
// package, delete this file — the declarations would collide.
declare module "node:test" {
  export function describe(name: string, fn: () => void | Promise<void>): void;
  export function it(name: string, fn: () => void | Promise<void>): void;
  export function beforeEach(fn: () => void | Promise<void>): void;
  export function afterEach(fn: () => void | Promise<void>): void;
}

declare module "node:assert/strict" {
  interface StrictAssert {
    (value: unknown, message?: string): void;
    ok(value: unknown, message?: string): void;
    equal(actual: unknown, expected: unknown, message?: string): void;
    notEqual(actual: unknown, expected: unknown, message?: string): void;
    deepEqual(actual: unknown, expected: unknown, message?: string): void;
    match(value: string, regExp: RegExp, message?: string): void;
  }
  const assert: StrictAssert;
  export default assert;
}
