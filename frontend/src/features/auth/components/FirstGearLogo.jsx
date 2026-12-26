import { Link } from "react-router-dom";

import {
  motion as Motion,
  useReducedMotion,
} from "motion/react";

import LogoArtwork from "./FirstGearLogoArtwork.jsx";

export * from "./FirstGearLogoArtwork.jsx";

export function FirstGearLogo({
  link = true,
  ...props
}) {
  const reduceMotion = useReducedMotion();

  if (!link) {
    return <LogoArtwork {...props} />;
  }

  return (
    <Link
      to="/"
      aria-label="Go to FirstGear homepage"
      title="Go to homepage"
      className="relative z-20 inline-flex max-w-full cursor-pointer rounded-xl"
    >
      <Motion.div
        whileHover={
          reduceMotion
            ? undefined
            : { scale: 1.04 }
        }
        whileTap={
          reduceMotion
            ? undefined
            : { scale: 0.96 }
        }
        transition={{ duration: 0.18 }}
        className="pointer-events-none inline-flex items-center"
      >
        <LogoArtwork {...props} />
      </Motion.div>
    </Link>
  );
}

export default FirstGearLogo;