# Code style

Every code style rule of this repo, in brief. This guide is the source of truth: the files below put it into practice, so if one of them disagrees with the guide, the guide wins.

Where code goes, the cache rule and ownership checks are architecture, not style. They're in [`CLAUDE.md`](../CLAUDE.md).

## Where each rule is enforced

| Rules                           | Enforced by                                                                                                                         | Checked in CI            |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| [Written rules](#written-rules) | Claude, while coding ([`.claude/rules/code-style.md`](../.claude/rules/code-style.md)) and in reviews ([`REVIEW.md`](../REVIEW.md)) | No                       |
| [Formatting](#formatting)       | Prettier and [`.editorconfig`](../.editorconfig)                                                                                    | API only                 |
| [Compiler](#compiler)           | TypeScript, through each app's `tsconfig`                                                                                           | Yes, in the build        |
| [Lint](#lint)                   | oxlint: [API config](../apps/api/.oxlintrc.json), [web config](../apps/web/.oxlintrc.json)                                          | Yes, except for warnings |

`packages/types` has no lint or format check.

## Written rules

These need judgment, so no tool checks them (except for one component per file).

- **No comments that explain what the code does.** Rename or extract instead. A one-line comment is fine for a constraint the code can't show.
- **One React component per file, named after the component.** `FeedFilterForm` lives in `FeedFilterForm.tsx`. Pages differ: `FeedPage` lives in `pages/Feed.page.tsx`. Lint checks the "one per file" part, but not the name.
- **A component that lays out form controls ends in `Form`.** `FeedFilterForm`, not `FeedFilterControls`.
- **A helper about one feature's domain lives in that feature's `utils`,** even when other features import it. `shared/utils` is for helpers that belong to no feature.

## Formatting

- Single quotes, trailing commas everywhere, and Prettier's defaults for the rest.
- 2-space indent, LF line endings, UTF-8, no trailing spaces, a newline at the end of the file.
- `pnpm format` formats the whole repo.

## Compiler

- `strict` is on in both apps, and a `switch` case can't fall through.
- **Web:** no unused variables or parameters.
- **Web:** types are imported with `import type`.
- **Web:** no syntax that TypeScript has to turn into code: no `enum`, no `namespace` with code in it, no constructor parameter properties.

## Lint

All rules are errors unless marked as a warning. Names omit the `typescript/` and `react/` prefixes. Lines marked **Web** don't apply to the API. For details and examples, look a name up in the [oxlint rule list](https://oxc.rs/docs/guide/usage/linter/rules.html).

### Type safety

- Don't use `any`: `no-explicit-any` (a warning in the API).
- Don't let an `any` value spread: don't assign, pass, call, return or read from one. `no-unsafe-assignment`, `no-unsafe-argument`, `no-unsafe-call`, `no-unsafe-return`, `no-unsafe-member-access`
- Don't use `{}`, `Function`, `String` and the like as types; name the real shape. `no-empty-object-type`, `no-generated-empty-object-type`, `no-unsafe-function-type`, `no-wrapper-object-types`
- Don't silence the compiler without a reason: a `@ts-expect-error` needs a description of 10 or more characters, and `@ts-ignore` is banned. `ban-ts-comment`
- Use enum members, not raw values, and don't mix or repeat values in an enum. `no-unsafe-enum-assignment`, `no-unsafe-enum-comparison`, `no-mixed-enums`, `no-duplicate-enum-values`, `prefer-literal-enum-member`
- Don't pass a plain object where a class instance is expected. `no-unsafe-class-instance-assignment`
- Don't give a class and an interface the same name. `no-unsafe-declaration-merging`
- A getter's type must fit its setter's. `related-getter-setter-pairs`
- Use `void` only as a return type or a generic argument (a warning in the web's `*api.ts` files). `no-invalid-void-type`

### Null and undefined

- Don't use `!` to claim a value is there; handle the missing case. `no-non-null-assertion`, `no-extra-non-null-assertion`, `no-non-null-asserted-optional-chain`, `no-non-null-asserted-nullish-coalescing`
- Don't use the result of `a?.b` where `undefined` would crash. `no-unsafe-optional-chaining`
- Don't check for a case the types already rule out. `no-unnecessary-condition`
- **Web:** use `?.` and `??` instead of `&&` chains and `||`. `prefer-optional-chain`, `prefer-nullish-coalescing`
- **Web:** no `!` next to `=`, and no `as` just to drop `null`. `no-confusing-non-null-assertion`, `non-nullable-type-assertion-style`

### Promises and errors

- Await, return or handle every promise. `no-floating-promises`, `no-misused-promises`
- Await only promises, and mark a function `async` only if it awaits. `await-thenable`, `require-await`
- Inside `try`, write `return await`, so the `catch` runs. `return-await`
- Don't pass an async function to `new Promise`. `no-async-promise-executor`
- Throw and reject with `Error` objects only. `only-throw-error`, `prefer-promise-reject-errors`
- Treat a caught error as `unknown`, and keep it as the `cause` when you throw a new one. `use-unknown-in-catch-callback-variable`, `preserve-caught-error`
- Don't catch an error only to rethrow it, don't overwrite it, and don't return or throw from `finally`. `no-useless-catch`, `no-ex-assign`, `no-unsafe-finally`

### Strings, numbers and comparisons

- Put only strings in `${…}`; convert other values first. `restrict-template-expressions`
- Use `+` on two numbers or two strings, never a mix. `restrict-plus-operands`
- Don't turn an object into `[object Object]`. `no-base-to-string`
- Use unary minus on numbers only, and no number literals that lose precision. `no-unsafe-unary-minus`, `no-loss-of-precision`
- Don't compare with `NaN` or `-0`, and compare `typeof` only with real type names. `use-isnan`, `no-compare-neg-zero`, `valid-typeof`
- Don't compare a boolean with `true` or `false`. `no-unnecessary-boolean-literal-compare`
- Regular expressions are valid, with no empty classes, control characters, repeated spaces, split-up characters or useless backreferences. `no-invalid-regexp`, `no-empty-character-class`, `no-control-regex`, `no-regex-spaces`, `no-misleading-character-class`, `no-useless-backreference`
- No unusual whitespace characters and no `\8` or `\9` escapes. `no-irregular-whitespace`, `no-nonoctal-decimal-escape`

### Modern syntax

- `const` by default, `let` when it changes, never `var`. `prefer-const`, `no-var`
- Rest and spread instead of `arguments` and `.apply()`. `prefer-rest-params`, `prefer-spread`
- ES modules, not `require`, `namespace` or `/// <reference>`. `no-require-imports`, `no-namespace`, `prefer-namespace-keyword`, `triple-slash-reference`
- `[a, b]`, not `new Array(a, b)`. `no-array-constructor`
- `as const` instead of repeating a literal as its type. `prefer-as-const`
- Give `reduce` a type argument instead of casting its start value. `prefer-reduce-type-parameter`
- **Web:** use the method that says what you mean: `find`, `includes`, `startsWith`, `endsWith`, `RegExp.exec`, and `for…of` when you don't need the index. `prefer-find`, `prefer-includes`, `prefer-string-starts-ends-with`, `prefer-regexp-exec`, `prefer-for-of`
- **Web:** `a.b`, not `a['b']`. `dot-notation`

### How types are written

- Merge overloads that one signature can express. `unified-signatures`
- Return `this` as the type of a method that returns `this`. `prefer-return-this-type`
- **Web:** `interface` for object shapes, `T[]` for arrays, `Record<K, V>` for maps, and a function type instead of an interface with one call signature. `consistent-type-definitions`, `array-type`, `consistent-indexed-object-style`, `prefer-function-type`
- **Web:** assert with `value as T`, not `<T>value`, and put type arguments on the constructor: `new Map<string, Note>()`. `consistent-type-assertions`, `consistent-generic-constructors`
- **Web:** keep overloads next to each other. `adjacent-overload-signatures`
- **Web:** use a `readonly` field instead of a getter that returns a literal, and no classes that only hold static members. `class-literal-property-style`, `no-extraneous-class`

### No dead or redundant code

- No unused variables, expressions, labels or private members. `no-unused-vars`, `no-unused-expressions`, `no-unused-labels`, `no-unused-private-class-members`
- No variable that never gets a value, and no value or default that is never used. `no-unassigned-vars`, `no-useless-assignment`, `no-useless-default-assignment`
- No empty blocks or empty destructuring. `no-empty`, `no-empty-static-block`, `no-empty-pattern`
- No constructors, escapes, `!!` or templates that do nothing. `no-useless-constructor`, `no-useless-escape`, `no-extra-boolean-cast`, `no-unnecessary-template-expression`
- No assertions, conversions, type arguments, generics or constraints that change nothing. `no-unnecessary-type-assertion`, `no-unnecessary-type-conversion`, `no-unnecessary-type-arguments`, `no-unnecessary-type-parameters`, `no-unnecessary-type-constraint`
- No repeated or swallowed members in a union. `no-duplicate-type-constituents`, `no-redundant-type-constituents`
- Don't use the result of a `void` function as a value, and don't write `void` where it does nothing. `no-confusing-void-expression`, `no-meaningless-void-operator`
- No `debugger`. `no-debugger`
- **Web:** no empty functions, no types the compiler already infers from a literal, and no leftover TSLint comments. `no-empty-function`, `no-inferrable-types`, `ban-tslint-comment`

### Likely bugs

- No conditions that are always the same, and no assignment inside a condition. `no-constant-condition`, `no-constant-binary-expression`, `no-cond-assign`
- No repeated `if` or `case` conditions, no fall-through, and braces around a `case` that declares a variable. `no-dupe-else-if`, `no-duplicate-case`, `no-fallthrough`, `no-case-declarations`
- A `for` loop must move towards its end, and a generator must `yield`. `for-direction`, `require-yield`
- Don't loop over an array with `for…in`, `delete` from one, or leave holes in one. `no-for-in-array`, `no-array-delete`, `no-sparse-arrays`
- Don't `delete` variables or computed keys. `no-delete-var`, `no-dynamic-delete`
- Don't spread what doesn't spread well, such as a string, a promise or a class instance. `no-misused-spread`
- Don't assign a variable to itself, overwrite a global, or reuse a name like `undefined`. `no-self-assign`, `no-global-assign`, `no-shadow-restricted-names`
- Don't detach a method from its object, and don't store `this` in a variable. `unbound-method`, `no-this-alias`
- Don't call `hasOwnProperty` and the like on the object itself. `no-prototype-builtins`
- Don't run strings as code. `no-implied-eval`
- Don't define `new` or `constructor` wrongly in an interface or a class. `no-misused-new`
- Don't use deprecated APIs. `no-deprecated`
- **Web:** no line break that joins two statements by accident. `no-unexpected-multiline`

### React

All of these are **web** rules.

- One component per file. `no-multi-comp`
- A component file exports only components, so fast refresh works. `only-export-components`
- Call hooks at the top level, never in a condition or a loop. `rules-of-hooks`
- List every dependency of an effect or a memo (a warning). `exhaustive-deps`
- Rendering has no side effects: don't call `Math.random()` or `Date.now()`, change outside variables, or touch `ref.current`. `purity`, `globals`, `refs`
- Don't mutate props, state or what a hook returns. `immutability`
- Don't set state during render without a condition, or directly in an effect. `set-state-in-render`, `set-state-in-effect`
- Don't define a component inside another one. `static-components`
- Catch a child's render errors with an error boundary, not `try`/`catch` around JSX. `error-boundaries`
- Keep memoization correct: a plain callback in `useMemo`, and dependencies that match what the code uses. `use-memo`, `preserve-manual-memoization`
- Avoid libraries and syntax that the React Compiler can't optimize (both are warnings). `incompatible-library`, `unsupported-syntax`

### Exceptions

The shadcn files in `apps/web/src/shared/components/ui`, and `use-mobile.ts` that comes with them, are generated. They may hold several components, and some other rules are only warnings there. The `overrides` in the web config list them.

## Changing a rule

1. Use lint if oxlint has the rule. Add it to the app's `.oxlintrc.json`: a rule is on only once it's listed there.
2. Otherwise, add it to `.claude/rules/code-style.md`, in one or two sentences.
3. Update this guide in the same commit.
