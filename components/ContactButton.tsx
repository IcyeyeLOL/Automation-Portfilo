import type { ComponentPropsWithoutRef } from "react";
import styles from "./ContactButton.module.css";

type ContactButtonProps = Pick<
  ComponentPropsWithoutRef<"a">,
  "aria-current" | "className" | "onClick"
>;

export default function ContactButton({ className, ...props }: ContactButtonProps) {
  return (
    <a
      {...props}
      href="#contact"
      className={className ? `${styles.button} ${className}` : styles.button}
    >
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
      Contact me
    </a>
  );
}
