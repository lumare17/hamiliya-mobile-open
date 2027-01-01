import Svg, { Path, Rect } from "react-native-svg";
import { colors as c } from "./theme";

// Familiar track controls: a filled triangle and a stop bar, unlike navigation.
export function MusicTransportIcon({
  direction,
}: {
  direction: "previous" | "next";
}) {
  const previous = direction === "previous";
  return (
    <Svg width={25} height={25} viewBox="0 0 24 24" aria-hidden>
      <Path
        d={previous ? "M18 5 7 12l11 7V5Z" : "M6 5v14l11-7L6 5Z"}
        fill={c.ink}
      />
      <Rect
        x={previous ? 4 : 18}
        y={5}
        width={2}
        height={14}
        rx={0.8}
        fill={c.ink}
      />
    </Svg>
  );
}
