import { tokens } from '@xerobi/tokens'

const { duration, easing } = tokens.motion
const seconds = (ms = 0) => ms / 1000
type Bezier = [number, number, number, number]

/** motion/react and GSAP take seconds; the tokens are milliseconds. */
export const transition = {
  enter: { duration: seconds(duration.enteringScreen), ease: easing.easeOut as Bezier },
  exit: { duration: seconds(duration.leavingScreen), ease: easing.easeIn as Bezier },
  move: { duration: seconds(duration.standard), ease: easing.easeInOut as Bezier },
}
