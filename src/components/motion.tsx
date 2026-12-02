import { animate, motion, useReducedMotion, type HTMLMotionProps, type Variants } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { EASE_OUT, fmt } from '../lib/format';

const rise: Variants = {
  hidden: { opacity: 0, y: 28, filter: 'blur(6px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.8, ease: EASE_OUT } },
};

/** Reveals its <Item> children one after another. */
export function Seq({
  children,
  delay = 0.15,
  gap = 0.24,
  className,
  style,
}: { children: ReactNode; delay?: number; gap?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <motion.div
      className={className}
      style={style}
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: gap, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  );
}

export function Item(props: HTMLMotionProps<'div'>) {
  return <motion.div variants={rise} {...props} />;
}

/** Animated number that counts up from 0. */
/** Lingers on the last digits, so the final number "lands" instead of snapping. */
const BUILD_UP = [0.12, 0.7, 0.18, 1] as const;

/**
 * Animated number: counts up slowly (default 2.8s), then pops when it reaches the value.
 * Duration scales a little with the size of the number so big totals feel big.
 */
export function CountUp({ value, duration, delay = 0.6 }: { value: number; duration?: number; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) {
      el.textContent = fmt(value);
      return;
    }
    const seconds = duration ?? Math.min(3.6, 2.2 + Math.log10(Math.max(10, value)) * 0.35);
    const controls = animate(0, value, {
      duration: seconds,
      delay,
      ease: BUILD_UP,
      onUpdate: (v) => {
        el.textContent = fmt(Math.round(v));
      },
      onComplete: () => {
        animate(el, { scale: [1, 1.12, 1] }, { duration: 0.45, ease: 'easeOut' });
      },
    });
    return () => controls.stop();
  }, [value, duration, delay, reduce]);

  return (
    <span ref={ref} className="tabular" style={{ display: 'inline-block', transformOrigin: 'left bottom' }}>
      {reduce ? fmt(value) : '0'}
    </span>
  );
}

