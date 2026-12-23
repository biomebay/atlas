import { createEffect, onCleanup } from "solid-js";

type AnimatedNumberProps = {
  value: number | null | undefined;
  fallback: string;
  disabled?: boolean;
  class?: string;
};

export const AnimatedNumber = (props: AnimatedNumberProps) => {
  let element: HTMLSpanElement | undefined;
  let frame = 0;
  let displayed = 0;
  let hasValue = false;

  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  const write = (text: string) => {
    if (!element) return;
    const textNode = element.firstChild;
    if (textNode?.nodeType === Node.TEXT_NODE) {
      (textNode as Text).data = text;
      return;
    }
    element.textContent = text;
  };

  createEffect(() => {
    const target = props.value;
    const elementNow = element;
    if (!elementNow) return;

    if (target == null) {
      stop();
      displayed = 0;
      hasValue = false;
      write(props.fallback);
      return;
    }

    if (
      props.disabled ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (hasValue && displayed === target)
    ) {
      stop();
      displayed = target;
      hasValue = true;
      write(String(target));
      return;
    }

    stop();
    const from = hasValue ? displayed : 0;
    hasValue = true;
    write(String(from));

    const started = performance.now();
    const duration = 700;
    const step = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - (1 - progress) ** 3;
      displayed = Math.round(from + (target - from) * eased);
      write(String(displayed));
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      } else {
        frame = 0;
        displayed = target;
        write(String(target));
      }
    };
    frame = requestAnimationFrame(step);
  });

  onCleanup(stop);

  return (
    <span ref={element} class={props.class}>
      {props.fallback}
    </span>
  );
};
