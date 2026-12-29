import {
  forwardRef,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";

/**
 * The shared button. Renders a native <button> by default and a native <a>
 * when `href` is given, so CTA links keep real link semantics (hash routing,
 * open-in-new-tab) while sharing one look and interaction model.
 *
 * `primary` is the orange pressable recipe (.btn/.btn-primary in styles.css);
 * `sun`, `paper`, `ink`, `green` and `orange` are Sticker Tile pills
 * (.sticker-btn) for marketing surfaces and tone-specific actions. Styling is class-based, so
 * legacy element/.button rules cannot override it.
 */

type CommonProps = {
  children?: ReactNode;
  className?: string;
  /** Visual style: orange primary or a Sticker Tile pill tone. */
  variant?: "primary" | "sun" | "paper" | "ink" | "green" | "orange";
  /** Sticker Tile pill size. Ignored by the primary variant. */
  size?: "sm" | "md" | "lg";
};

const STICKER_TONE: Record<Exclude<NonNullable<CommonProps["variant"]>, "primary">, string> = {
  sun: "yellow",
  paper: "paper",
  ink: "ink",
  green: "green",
  orange: "orange",
};

export type ButtonProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color"> & {
    href?: undefined;
  };

export type ButtonLinkProps = CommonProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "color"> & {
    href: string;
  };

const Button = forwardRef<
  HTMLButtonElement | HTMLAnchorElement,
  ButtonProps | ButtonLinkProps
>(function Button(props, ref) {
  const { children, className, variant = "primary", size, ...rest } = props;
  const classes =
    variant === "primary"
      ? ["btn", "btn-primary", className].filter(Boolean).join(" ")
      : ["sticker-btn", size ? `sticker-btn-${size}` : "", className]
          .filter(Boolean)
          .join(" ");
  const tone =
    variant === "primary"
      ? {}
      : ({ "data-tone": STICKER_TONE[variant] } as Record<string, string>);

  if ("href" in rest && typeof rest.href === "string") {
    const { href, ...anchorRest } = rest as ButtonLinkProps;
    return (
      <a
        {...anchorRest}
        {...tone}
        href={href}
        className={classes}
        ref={ref as Ref<HTMLAnchorElement>}
      >
        {children}
      </a>
    );
  }

  const { type = "button", ...buttonRest } = rest as ButtonProps;
  return (
    <button
      {...buttonRest}
      {...tone}
      type={type}
      className={classes}
      ref={ref as Ref<HTMLButtonElement>}
    >
      {children}
    </button>
  );
});

export default Button;
