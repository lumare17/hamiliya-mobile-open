import { useId } from "react";
import { Platform } from "react-native";
import Svg, {
  Defs,
  Image,
  Mask,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

/** The sample icon supplies the alpha mask for the gradient. */
export function GoldSymbol({
  size,
  light = false,
  instanceId,
  strength,
}: {
  size: number;
  light?: boolean;
  instanceId?: string;
  strength?: number;
}) {
  const generated = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = instanceId ?? `goldMark${generated}`;
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 417 418"
      testID="gold-symbol"
      accessible={false}
      aria-hidden
      pointerEvents="none"
    >
      <Defs>
        <Mask
          id={`${id}Mask`}
          x={0}
          y={0}
          width={417}
          height={418}
          maskUnits="userSpaceOnUse"
          maskType="alpha"
        >
          <Image
            href={
              Platform.OS === "web"
                ? "/launch-symbol.png"
                : require("../../assets/images/hamiliya-symbol.png")
            }
            width={417}
            height={418}
            preserveAspectRatio="xMidYMid meet"
          />
        </Mask>
        <RadialGradient
          id={`${id}Gold`}
          cx={light ? "76%" : "28%"}
          cy={light ? "72%" : "24%"}
          r="82%"
        >
          <Stop offset="0%" stopColor="#FFE9B1" />
          <Stop offset="42%" stopColor="#E7C577" />
          <Stop offset="72%" stopColor="#E9C47A" />
          <Stop offset="100%" stopColor="#D8B66D" />
        </RadialGradient>
      </Defs>
      <Rect width={417} height={418} fill="#6F6658" mask={`url(#${id}Mask)`} />
      <Rect
        width={417}
        height={418}
        fill={`url(#${id}Gold)`}
        opacity={strength ?? (light ? 1 : 0.42)}
        mask={`url(#${id}Mask)`}
      />
    </Svg>
  );
}
