# RiskBadge

Shows how risky an agent's action is (low, medium, high) before the person lets it run. Used on its own and inside plan steps and confirmation dialogs.

```tsx
import { RiskBadge } from "agent-transparency-kit";

<RiskBadge risk="high" />
```

## Props

| Prop        | Type                          | Notes                                         |
| ----------- | ----------------------------- | --------------------------------------------- |
| `risk`      | `"low" \| "medium" \| "high"` | Required. From `RiskLevel` in `src/types.ts`. |
| `className` | `string`                      | Optional, for layout (margins, alignment).    |

The label comes from `riskBadge.{low,medium,high}` in `src/i18n/*.json` through `useLocale`, so the badge follows the active locale with no extra props.

## Design notes

- Risk is never color alone: each level has a text label **and** its own icon shape (circle with check, triangle, octagon). The shapes still differ in grayscale and for color-blind readers.
- The icons are not directional, so they do not flip in RTL.
- It is not interactive and has no role: the label is plain text, read in place by screen readers. The icon is `aria-hidden`.
- A transparent border shows up in Windows forced-colors mode, where the background fill is removed.
- The label wraps in narrow containers; the icon does not shrink.

## Human-AI guidelines (Amershi et al., CHI 2019)

- **G16, Convey the consequences of user actions**: the badge states up front how much is at stake if the person approves an action the agent proposes.
- **G9, Support efficient correction**: a visible risk level tells the person which steps deserve a closer look before approving.

## Screenshots

| EN | ID | AR (RTL) |
| -- | -- | -------- |
| _todo_ | _todo_ | _todo_ |

Take them from the Storybook stories `All Risk Levels`, `Indonesian` and `Arabic (RTL)`.
