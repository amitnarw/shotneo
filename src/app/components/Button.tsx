import {
  forwardRef,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";

/**
 * The shared button. Renders a native <button> by default and a native
 * <a> when `href` is given, so CTA links keep real link semantics (hash
 * routing, open-in-new-tab) while sharing one look and interaction model.
 * Only the supplied orange primary style exists today; `variant` is the
 * seam for future styles. Styling lives in the `.btn` rules in styles.css
 * (class-based, so the legacy element/.button rules cannot override it).
 */

type CommonProps = {
  children?: ReactNode;
  className?: string;
  /** Visual style. Only the orange primary exists today. */
  variant?: "primary";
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
  const { children, className, variant = "primary" } = props;
  const classes = ["btn", `btn-${variant}`, className].filter(Boolean).join(" ");

  if ("href" in props && typeof props.href === "string") {
    const { href, ...rest } = props as ButtonLinkProps;
    return (
      <a
        {...rest}
        href={href}
        className={classes}
        ref={ref as Ref<HTMLAnchorElement>}
      >
        {children}
      </a>
    );
  }

  const { type = "button", ...rest } = props as ButtonProps;
  return (
    <button
      {...rest}
      type={type}
      className={classes}
      ref={ref as Ref<HTMLButtonElement>}
    >
      {children}
    </button>
  );
});

export default Button;
