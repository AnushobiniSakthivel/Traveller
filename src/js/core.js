import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import MotionPathPlugin from 'gsap/MotionPathPlugin';
import DrawSVGPlugin from 'gsap/DrawSVGPlugin';
import SplitText from 'gsap/SplitText';
import CustomEase from 'gsap/CustomEase';
import Observer from 'gsap/Observer';
import Draggable from 'gsap/Draggable';
import InertiaPlugin from 'gsap/InertiaPlugin';
import ScrollToPlugin from 'gsap/ScrollToPlugin';
import Lenis from 'lenis';

gsap.registerPlugin(
  ScrollTrigger, MotionPathPlugin, DrawSVGPlugin, SplitText,
  CustomEase, Observer, Draggable, InertiaPlugin, ScrollToPlugin
);

/* signature eases — the "house" motion curves */
CustomEase.create('travel',  'M0,0 C0.16,0.02 0.11,1 1,1');
CustomEase.create('coast',   'M0,0 C0.25,0.46 0,1 1,1');
CustomEase.create('arrive',  'M0,0 C0.66,0 0.06,1 1,1');
CustomEase.create('brake',   'M0,0 C0.3,1.2 0.4,1 1,1');

export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isTouch = window.matchMedia('(hover: none)').matches;

/* ── smooth scroll ── */
export const lenis = new Lenis({
  duration: 1.15,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: !reduced,
  syncTouch: false,
  touchMultiplier: 1.7,
  wheelMultiplier: 1.0,
  autoRaf: false
});

lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

/* scroll velocity, normalised — used for skew / speed effects */
export const velo = { raw: 0, norm: 0, dir: 1 };
lenis.on('scroll', ({ velocity, direction }) => {
  velo.raw = velocity;
  velo.dir = direction || 1;
});
gsap.ticker.add(() => {
  velo.norm += (gsap.utils.clamp(-1, 1, velo.raw / 55) - velo.norm) * 0.09;
});

export function scrollTo(target, offset = 0) {
  lenis.scrollTo(target, { offset, duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) });
}

export { gsap, ScrollTrigger, MotionPathPlugin, DrawSVGPlugin, SplitText, Observer, Draggable };
