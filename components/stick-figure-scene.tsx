"use client";

import { useEffect, useState, type ReactNode } from "react";
import type {
  ScoreResult,
  SemanticMatch,
  SemanticSceneId,
} from "@/lib/scoring";

type Mood = "happy" | "excited" | "sad" | "flat" | "worried" | "sleep";
type ArmPose =
  | "sides"
  | "up"
  | "ear"
  | "clap"
  | "point"
  | "shield"
  | "hip"
  | "watch"
  | "plate"
  | "binoculars";
type LegPose = "stand" | "walk" | "jump";

type SceneKey =
  | "listening"
  | "neutral"
  | "celebrate"
  | SemanticSceneId;

interface SceneContent {
  key: SceneKey;
  caption: string;
  phrase?: string;
}

const stroke = {
  stroke: "currentColor",
  strokeWidth: 4.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  fill: "none",
};
const thin = { ...stroke, strokeWidth: 2.5 };

const GROUND = 196;
// Enlarges each figure ~50% around its feet so characters fill the stage
// without overflowing the 240-high viewBox.
const SCALE = 1.5;

function scaleAround(x: number, extra?: string) {
  const t = `translate(${x} ${GROUND}) scale(${SCALE}) translate(${-x} ${-GROUND})`;
  return extra ? `${extra} ${t}` : t;
}

/* Soft accent palettes per scene — kept minimal: one accent per scene. */
const accent = {
  sky: "stroke-sky-500 dark:stroke-sky-400",
  amber: "stroke-amber-500 dark:stroke-amber-400",
  emerald: "stroke-emerald-500 dark:stroke-emerald-400",
  rose: "stroke-rose-500 dark:stroke-rose-400",
};
const accentText = {
  sky: "fill-sky-600 dark:fill-sky-400",
  amber: "fill-amber-600 dark:fill-amber-400",
  emerald: "fill-emerald-600 dark:fill-emerald-400",
  rose: "fill-rose-600 dark:fill-rose-400",
};

function Face({ x, y, mood }: { x: number; y: number; mood: Mood }) {
  if (mood === "sleep") {
    return (
      <g>
        <path d={`M ${x - 7} ${y - 2} q 3 3 5.5 0`} {...thin} />
        <path d={`M ${x + 1.5} ${y - 2} q 3 3 5.5 0`} {...thin} />
        <circle cx={x} cy={y + 5} r={1.2} fill="currentColor" />
      </g>
    );
  }
  return (
    <g>
      <circle cx={x - 4.5} cy={y - 3} r={1.7} fill="currentColor" />
      <circle cx={x + 4.5} cy={y - 3} r={1.7} fill="currentColor" />
      {mood === "happy" && (
        <path d={`M ${x - 5} ${y + 3} q 5 5 10 0`} {...thin} />
      )}
      {mood === "excited" && (
        <ellipse cx={x} cy={y + 5} rx={3.5} ry={4.5} fill="currentColor" />
      )}
      {mood === "sad" && (
        <path d={`M ${x - 5} ${y + 7} q 5 -5 10 0`} {...thin} />
      )}
      {mood === "flat" && (
        <path d={`M ${x - 4} ${y + 5} L ${x + 4} ${y + 5}`} {...thin} />
      )}
      {mood === "worried" && (
        <path
          d={`M ${x - 5} ${y + 5} q 2.5 -3.5 5 0 q 2.5 3.5 5 0`}
          {...thin}
        />
      )}
    </g>
  );
}

function Arms({
  x,
  sh,
  pose,
  flip,
}: {
  x: number;
  sh: number;
  pose: ArmPose;
  flip: boolean;
}) {
  const f = flip ? -1 : 1;
  switch (pose) {
    case "up":
      return (
        <>
          <path d={`M ${x} ${sh} L ${x - 15} ${sh - 26}`} {...stroke} />
          <path d={`M ${x} ${sh} L ${x + 15} ${sh - 26}`} {...stroke} />
        </>
      );
    case "ear":
      return (
        <path
          d={`M ${x} ${sh} L ${x + 12 * f} ${sh + 8} L ${x + 14 * f} ${sh - 13}`}
          {...stroke}
        />
      );
    case "clap":
      return (
        <>
          <path
            d={`M ${x} ${sh} L ${x - 12} ${sh - 16}`}
            {...stroke}
            className="anim-clap-left"
          />
          <path
            d={`M ${x} ${sh} L ${x - 3} ${sh - 19}`}
            {...stroke}
            className="anim-clap-right"
          />
        </>
      );
    case "point":
      return <path d={`M ${x} ${sh} L ${x + 18 * f} ${sh + 6}`} {...stroke} />;
    case "shield":
      return (
        <>
          <path d={`M ${x} ${sh} L ${x - 9} ${sh - 10}`} {...stroke} />
          <path d={`M ${x} ${sh} L ${x + 9} ${sh - 10}`} {...stroke} />
        </>
      );
    case "hip":
      return (
        <path
          d={`M ${x} ${sh} L ${x - 13} ${sh + 9} L ${x - 6} ${sh + 14}`}
          {...stroke}
        />
      );
    case "watch":
      return (
        <>
          <path
            d={`M ${x} ${sh} L ${x + 11} ${sh + 4} L ${x + 9} ${sh - 8}`}
            {...stroke}
          />
          <circle cx={x + 9} cy={sh - 8} r={3.5} {...thin} />
        </>
      );
    case "plate":
      return (
        <>
          <path d={`M ${x} ${sh} L ${x + 18 * f} ${sh - 4}`} {...stroke} />
          <path d={`M ${x} ${sh} L ${x + 14 * f} ${sh + 10}`} {...stroke} />
        </>
      );
    case "binoculars":
      return (
        <>
          <path d={`M ${x} ${sh} L ${x - 11} ${sh - 9}`} {...stroke} />
          <path d={`M ${x} ${sh} L ${x + 2} ${sh - 12}`} {...stroke} />
        </>
      );
    default:
      return (
        <>
          <path d={`M ${x} ${sh} L ${x - 13} ${sh + 16}`} {...stroke} />
          <path d={`M ${x} ${sh} L ${x + 13} ${sh + 16}`} {...stroke} />
        </>
      );
  }
}

function Person({
  x,
  mood = "happy",
  arms = "sides",
  legs = "stand",
  flip = false,
  lean = 0,
  className,
}: {
  x: number;
  mood?: Mood;
  arms?: ArmPose;
  legs?: LegPose;
  flip?: boolean;
  lean?: number;
  className?: string;
}) {
  const hy = GROUND - 76;
  const neck = GROUND - 64;
  const hip = GROUND - 36;
  const sh = GROUND - 58;

  const legsPaths =
    legs === "walk" ? (
      <>
        <path d={`M ${x} ${hip} L ${x - 16} ${GROUND}`} {...stroke} />
        <path d={`M ${x} ${hip} L ${x + 13} ${GROUND}`} {...stroke} />
      </>
    ) : legs === "jump" ? (
      <>
        <path d={`M ${x} ${hip} L ${x - 14} ${GROUND - 6}`} {...stroke} />
        <path d={`M ${x} ${hip} L ${x + 15} ${GROUND - 9}`} {...stroke} />
      </>
    ) : (
      <>
        <path d={`M ${x} ${hip} L ${x - 10} ${GROUND}`} {...stroke} />
        <path d={`M ${x} ${hip} L ${x + 10} ${GROUND}`} {...stroke} />
      </>
    );

  return (
    <g
      className={className}
      transform={scaleAround(
        x,
        lean !== 0 ? `rotate(${lean} ${x} ${GROUND})` : undefined
      )}
    >
      <path d={`M ${x} ${neck} L ${x} ${hip}`} {...stroke} />
      {legsPaths}
      <Arms x={x} sh={sh} pose={arms} flip={flip} />
      <circle cx={x} cy={hy} r={13.5} {...stroke} />
      <Face x={x} y={hy} mood={mood} />
    </g>
  );
}

function Bubble({
  x,
  y,
  w,
  lines,
  tailTo,
  accentClass = accent.sky,
}: {
  x: number;
  y: number;
  w: number;
  lines: string[];
  tailTo: { x: number; y: number };
  accentClass?: string;
}) {
  const h = lines.length * 19 + 12;
  const cx = x + w / 2;
  const ty = y + h;
  const dir = tailTo.x > cx ? 1 : -1;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={14}
        className={`fill-background ${accentClass}`}
        strokeWidth={2.5}
      />
      <path
        d={`M ${cx + dir * 10} ${ty - 1} L ${tailTo.x} ${tailTo.y} L ${
          cx + dir * 24
        } ${ty - 1}`}
        className={`fill-background ${accentClass}`}
        strokeWidth={2.5}
      />
      {lines.map((line, i) => (
        <text
          key={i}
          x={cx}
          y={y + 22 + i * 19}
          textAnchor="middle"
          fontSize={13}
          fontWeight={600}
          className="fill-foreground"
        >
          {line}
        </text>
      ))}
    </g>
  );
}

function FloatText({
  x,
  y,
  children,
  delay = 0,
  size = 15,
  colorClass = accentText.amber,
}: {
  x: number;
  y: number;
  children: string;
  delay?: number;
  size?: number;
  colorClass?: string;
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontWeight={600}
      fontStyle="italic"
      className={`anim-float ${colorClass}`}
      style={{ animationDelay: `${delay}s` }}
    >
      {children}
    </text>
  );
}

function Confetti({
  x,
  y,
  color,
  delay,
}: {
  x: number;
  y: number;
  color: string;
  delay: number;
}) {
  return (
    <rect
      x={x}
      y={y}
      width={7}
      height={7}
      rx={1.5}
      fill={color}
      className="anim-float"
      style={{ animationDelay: `${delay}s` }}
    />
  );
}

function SceneFrame({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 420 240"
      className="mx-auto h-auto w-full max-w-xl text-foreground"
      role="img"
      aria-label="Stick figure visualization of your answer"
    >
      <line
        x1={24}
        y1={GROUND}
        x2={396}
        y2={GROUND}
        {...thin}
        strokeDasharray="1 9"
      />
      {children}
    </svg>
  );
}

/* ---------------- Standard Scenes ---------------- */

function ListeningScene({ recording }: { recording: boolean }) {
  return (
    <SceneFrame>
      <Person x={175} arms="ear" mood="happy" lean={6} />
      <Person x={262} arms="sides" mood="happy" />
      <Bubble
        x={92}
        y={22}
        w={210}
        lines={[recording ? "Listening..." : "Ready when you are!"]}
        tailTo={{ x: 182, y: 100 }}
      />
    </SceneFrame>
  );
}

function NeutralScene() {
  return (
    <SceneFrame>
      <Person x={175} arms="sides" mood="flat" />
      <Person x={262} arms="point" mood="happy" flip />
      <Bubble
        x={80}
        y={22}
        w={170}
        lines={["Noted. Keep going!"]}
        tailTo={{ x: 262, y: 100 }}
        accentClass={accent.emerald}
      />
    </SceneFrame>
  );
}

function CelebrateScene() {
  return (
    <SceneFrame>
      <g className="anim-jump">
        <Person x={172} arms="up" legs="jump" mood="excited" />
      </g>
      <Person x={266} arms="clap" legs="stand" mood="happy" />
      <path
        d="M 236 106 q -6 -4 -8 -10"
        {...thin}
        className={accent.emerald}
      />
      <path
        d="M 228 114 q -8 -2 -12 -6"
        {...thin}
        className={accent.emerald}
      />
      <Confetti x={110} y={92} color="#14b8a6" delay={0} />
      <Confetti x={210} y={70} color="#f59e0b" delay={0.35} />
      <Confetti x={320} y={96} color="#10b981" delay={0.7} />
      <Confetti x={140} y={140} color="#f43f5e" delay={1.05} />
      <Confetti x={300} y={140} color="#14b8a6" delay={1.4} />
      <Bubble
        x={120}
        y={16}
        w={180}
        lines={["Woohoo! Nailed it!"]}
        tailTo={{ x: 182, y: 96 }}
        accentClass={accent.emerald}
      />
    </SceneFrame>
  );
}

/* ---------------- Semantic Literal-Error Scenes ---------------- */

function OpenLightScene() {
  return (
    <SceneFrame>
      <g className="anim-pry">
        <Person x={148} arms="plate" legs="stand" mood="worried" lean={7} />
      </g>
      {/* Hanging giant light bulb being pried open like a jar/door */}
      <line x1={276} y1={14} x2={276} y2={76} {...thin} />
      <rect
        x={262}
        y={76}
        width={28}
        height={14}
        rx={3}
        className="fill-muted stroke-foreground"
        strokeWidth={2.5}
      />
      {/* Left half of bulb */}
      <path
        d="M 276 90 C 248 90 242 122 258 142 L 274 142 L 274 90 Z"
        className={`fill-amber-200/70 dark:fill-amber-400/30 ${accent.amber}`}
        strokeWidth={3}
      />
      {/* Right half swinging open */}
      <g className="anim-pry">
        <path
          d="M 282 90 C 310 90 316 122 300 142 L 284 142 L 284 90 Z"
          className={`fill-amber-200/70 dark:fill-amber-400/30 ${accent.amber}`}
          strokeWidth={3}
        />
      </g>
      <FloatText x={224} y={120} delay={0} colorClass={accentText.rose}>
        creak!
      </FloatText>
      <FloatText x={312} y={108} delay={0.6} size={17} colorClass={accentText.amber}>
        ?!
      </FloatText>
      <Bubble
        x={64}
        y={16}
        w={196}
        lines={['Pry "open" a light bulb?!']}
        tailTo={{ x: 158, y: 92 }}
        accentClass={accent.rose}
      />
    </SceneFrame>
  );
}

function CloseLightScene() {
  return (
    <SceneFrame>
      <g className="anim-pry">
        <Person x={152} arms="plate" legs="stand" mood="worried" lean={9} />
      </g>
      {/* Hanging bulb + heavy door being slammed onto it */}
      <line x1={278} y1={14} x2={278} y2={76} {...thin} />
      <circle
        cx={278}
        cy={116}
        r={24}
        className={`fill-amber-200/60 dark:fill-amber-400/25 ${accent.amber}`}
        strokeWidth={3}
      />
      {/* Hinged cover swinging shut */}
      <g className="anim-wobble">
        <rect
          x={236}
          y={94}
          width={24}
          height={44}
          rx={4}
          className={`fill-background ${accent.rose}`}
          strokeWidth={3}
        />
        <circle cx={254} cy={116} r={2.5} fill="currentColor" />
      </g>
      <FloatText x={212} y={136} delay={0.2} colorClass={accentText.rose}>
        slam!
      </FloatText>
      <Bubble
        x={66}
        y={16}
        w={198}
        lines={['Shut a bulb like a door?!']}
        tailTo={{ x: 162, y: 92 }}
        accentClass={accent.rose}
      />
    </SceneFrame>
  );
}

function DrinkMedicineScene() {
  return (
    <SceneFrame>
      <Person x={152} arms="watch" legs="stand" mood="worried" lean={-7} />
      {/* Giant bottle labeled MED tilted to gulp */}
      <g className="anim-chug">
        <rect
          x={216}
          y={82}
          width={42}
          height={68}
          rx={8}
          className={`fill-sky-100/80 dark:fill-sky-900/40 ${accent.sky}`}
          strokeWidth={3}
        />
        <rect
          x={227}
          y={68}
          width={20}
          height={14}
          rx={3}
          className={`fill-background ${accent.sky}`}
          strokeWidth={2.5}
        />
        {/* Medical cross */}
        <path d="M 237 104 L 237 124 M 227 114 L 247 114" className={accent.rose} strokeWidth={3.5} strokeLinecap="round" />
        <text
          x={237}
          y={140}
          textAnchor="middle"
          fontSize={10}
          fontWeight={700}
          className="fill-foreground"
        >
          MED
        </text>
      </g>
      <FloatText x={274} y={102} delay={0} colorClass={accentText.sky}>
        gulp!
      </FloatText>
      <FloatText x={286} y={126} delay={0.7} size={14} colorClass={accentText.amber}>
        chug!
      </FloatText>
      <Bubble
        x={76}
        y={16}
        w={202}
        lines={['Guzzle medicine like juice?!']}
        tailTo={{ x: 158, y: 90 }}
        accentClass={accent.rose}
      />
    </SceneFrame>
  );
}

function MakeHomeworkScene() {
  return (
    <SceneFrame>
      <Person x={144} arms="plate" legs="stand" mood="worried" lean={6} />
      {/* Hammer swinging down onto a stack of homework */}
      <g className="anim-hammer">
        <line x1={192} y1={116} x2={236} y2={98} {...stroke} />
        <rect
          x={230}
          y={84}
          width={24}
          height={15}
          rx={3}
          transform="rotate(-22 242 91)"
          className={`fill-amber-400/70 ${accent.amber}`}
          strokeWidth={2.5}
        />
      </g>
      {/* Workbench & HW stack */}
      <rect
        x={238}
        y={136}
        width={74}
        height={32}
        rx={4}
        className="fill-muted stroke-foreground"
        strokeWidth={2.5}
      />
      <text
        x={275}
        y={156}
        textAnchor="middle"
        fontSize={13}
        fontWeight={700}
        className="fill-foreground"
      >
        HW
      </text>
      <line x1={246} y1={168} x2={246} y2={GROUND} {...stroke} />
      <line x1={304} y1={168} x2={304} y2={GROUND} {...stroke} />
      <FloatText x={262} y={120} delay={0.1} colorClass={accentText.amber}>
        bang!
      </FloatText>
      <Bubble
        x={58}
        y={16}
        w={202}
        lines={['Hammering homework?!']}
        tailTo={{ x: 150, y: 92 }}
        accentClass={accent.rose}
      />
    </SceneFrame>
  );
}

function BigRainScene() {
  return (
    <SceneFrame>
      <Person x={148} arms="shield" legs="stand" mood="worried" />
      {/* Tiny umbrella */}
      <path
        d="M 118 82 Q 148 56 178 82 Z"
        className={`fill-teal-500/20 ${accent.sky}`}
        strokeWidth={2.5}
      />
      <line x1={148} y1={82} x2={148} y2={112} {...thin} />
      {/* Cloud */}
      <path
        d="M 244 58 Q 244 40 264 40 Q 278 28 298 40 Q 320 40 320 58 Z"
        className="fill-muted stroke-foreground"
        strokeWidth={2.5}
      />
      {/* One giant comical boulder-sized raindrop */}
      <g className="anim-drop">
        <path
          d="M 282 74 C 254 114 252 152 282 154 C 312 152 310 114 282 74 Z"
          className={`fill-sky-300/60 dark:fill-sky-500/35 ${accent.sky}`}
          strokeWidth={3}
        />
        <text
          x={282}
          y={132}
          textAnchor="middle"
          fontSize={12}
          fontWeight={700}
          className={accentText.sky}
        >
          DROP!
        </text>
      </g>
      <Bubble
        x={52}
        y={16}
        w={184}
        lines={['One GIANT raindrop?!']}
        tailTo={{ x: 150, y: 88 }}
        accentClass={accent.rose}
      />
    </SceneFrame>
  );
}

function GoHomeScene() {
  return (
    <SceneFrame>
      <g className="anim-wobble">
        <Person x={144} arms="point" legs="walk" mood="worried" />
      </g>
      {/* Street signpost literally labeled "TO HOME" */}
      <line x1={290} y1={86} x2={290} y2={GROUND} {...stroke} />
      <rect
        x={236}
        y={92}
        width={108}
        height={36}
        rx={6}
        className={`fill-amber-100/70 dark:fill-amber-950/50 ${accent.amber}`}
        strokeWidth={2.5}
      />
      <text
        x={290}
        y={115}
        textAnchor="middle"
        fontSize={13}
        fontWeight={700}
        className="fill-foreground"
      >
        TO HOME
      </text>
      <FloatText x={228} y={82} delay={0.2} colorClass={accentText.rose}>
        {'extra "to"?'}
      </FloatText>
      <Bubble
        x={56}
        y={16}
        w={200}
        lines={['Where is "TO HOME"?!']}
        tailTo={{ x: 150, y: 92 }}
        accentClass={accent.rose}
      />
    </SceneFrame>
  );
}

function VeryLikeScene() {
  return (
    <SceneFrame>
      <Person x={148} arms="up" legs="stand" mood="worried" />
      {/* Wobbling stack: heavy "VERY" block crushed onto "LIKE" */}
      <g className="anim-wobble">
        <rect
          x={238}
          y={128}
          width={88}
          height={34}
          rx={8}
          className={`fill-emerald-100/70 dark:fill-emerald-950/50 ${accent.emerald}`}
          strokeWidth={2.5}
        />
        <text
          x={282}
          y={150}
          textAnchor="middle"
          fontSize={13}
          fontWeight={700}
          className="fill-foreground"
        >
          LIKE (verb)
        </text>
        <rect
          x={248}
          y={84}
          width={68}
          height={32}
          rx={8}
          transform="rotate(-7 282 100)"
          className={`fill-rose-100/80 dark:fill-rose-950/60 ${accent.rose}`}
          strokeWidth={2.5}
        />
        <text
          x={282}
          y={104}
          textAnchor="middle"
          fontSize={13}
          fontWeight={700}
          transform="rotate(-7 282 100)"
          className={accentText.rose}
        >
          VERY!
        </text>
      </g>
      <FloatText x={324} y={102} delay={0.1} colorClass={accentText.amber}>
        wobble!
      </FloatText>
      <Bubble
        x={56}
        y={16}
        w={198}
        lines={['Stack "VERY" on a verb?!']}
        tailTo={{ x: 152, y: 90 }}
        accentClass={accent.rose}
      />
    </SceneFrame>
  );
}

function BinocularsScene() {
  return (
    <SceneFrame>
      <Person x={150} arms="binoculars" legs="stand" mood="worried" flip />
      <g transform={scaleAround(150)} className={accent.sky}>
        <circle cx={140} cy={GROUND - 79} r={5.5} {...thin} />
        <circle cx={151} cy={GROUND - 79} r={5.5} {...thin} />
        <path
          d={`M 124 ${GROUND - 79} L 74 ${GROUND - 79}`}
          {...thin}
          strokeDasharray="3 6"
        />
        <text
          x={62}
          y={GROUND - 74}
          fontSize={16}
          fontWeight={700}
          className={accentText.sky}
        >
          ?
        </text>
      </g>
      <g transform={scaleAround(204)}>
        <circle cx={204} cy={GROUND - 8} r={6.5} {...stroke} />
        <Face x={204} y={GROUND - 8} mood="sleep" />
        <path d={`M 211 ${GROUND - 7} L 232 ${GROUND - 5}`} {...stroke} />
        <path
          d={`M 232 ${GROUND - 5} L 242 ${GROUND - 1}`}
          {...thin}
          className={accent.emerald}
        />
        <path
          d={`M 218 ${GROUND - 6} L 220 ${GROUND - 12}`}
          {...thin}
          className={accent.emerald}
        />
      </g>
      <FloatText x={212} y={GROUND - 26} delay={0}>
        z
      </FloatText>
      <FloatText x={224} y={GROUND - 40} delay={0.8} size={18}>
        z
      </FloatText>
      <FloatText x={238} y={GROUND - 56} delay={1.6} size={21}>
        z
      </FloatText>
      <Bubble
        x={196}
        y={16}
        w={206}
        lines={["The baby is RIGHT HERE!"]}
        tailTo={{ x: 158, y: 102 }}
        accentClass={accent.amber}
      />
    </SceneFrame>
  );
}

function FallbackScene({ phrase }: { phrase: string }) {
  return (
    <SceneFrame>
      <g className="anim-wobble">
        <Person x={156} arms="ear" mood="worried" />
      </g>
      <path
        d={`M 166 ${GROUND - 88} q 6 -6 10 1`}
        {...thin}
        className={accent.amber}
      />
      <FloatText x={188} y={GROUND - 84} delay={0} size={18} colorClass={accentText.amber}>
        ?
      </FloatText>
      {/* Empty dashed frame where natural meaning should click together */}
      <g transform={scaleAround(302)} className={accent.sky}>
        <rect
          x={266}
          y={GROUND - 78}
          width={72}
          height={56}
          rx={8}
          {...thin}
          strokeDasharray="5 6"
        />
        <path
          d={`M 288 ${GROUND - 44} L 300 ${GROUND - 58} L 314 ${GROUND - 44}`}
          {...thin}
        />
        <circle cx={322} cy={GROUND - 64} r={4} {...thin} />
        <path
          d={`M 246 ${GROUND - 50} L 266 ${GROUND - 50}`}
          {...thin}
          strokeDasharray="3 5"
        />
      </g>
      <Bubble
        x={64}
        y={16}
        w={212}
        lines={[`${phrase}... let's rephrase!`]}
        tailTo={{ x: 162, y: 98 }}
        accentClass={accent.amber}
      />
    </SceneFrame>
  );
}

/* ---------------- Scene selection ---------------- */

function selectScene(
  phase: "idle" | "recording" | "review",
  result: ScoreResult | null,
  activeMatch: SemanticMatch | null
): SceneContent {
  if (phase === "recording") {
    return {
      key: "listening",
      caption: "The figures are all ears — speak clearly and naturally.",
    };
  }
  if (phase !== "review" || !result) {
    return {
      key: "listening",
      caption: "The figures are waiting for your answer.",
    };
  }

  if (result.wordCount === 0) {
    return {
      key: "listening",
      caption:
        "We didn't catch any words. Try speaking a little louder and closer to the microphone.",
    };
  }

  // Whenever a semantic sceneId is returned, transition reliably into that animated scene.
  const sceneId = activeMatch?.sceneId ?? result.sceneId;
  if (sceneId) {
    return {
      key: sceneId,
      phrase: activeMatch?.matchedText ?? result.phrasesMissed[0] ?? "Hmm",
      caption: activeMatch?.literalMeaning ?? "Let's refine that phrasing.",
    };
  }

  if (result.score >= 80) {
    return {
      key: "celebrate",
      caption: "Your meaning came across perfectly — the figures are celebrating!",
    };
  }

  return {
    key: "neutral",
    caption: "Good effort — tighten the phrasing for a higher score.",
  };
}

function renderScene(scene: SceneContent, recording: boolean) {
  switch (scene.key) {
    case "celebrate":
      return <CelebrateScene />;
    case "open-light":
      return <OpenLightScene />;
    case "close-light":
      return <CloseLightScene />;
    case "drink-medicine":
      return <DrinkMedicineScene />;
    case "make-homework":
      return <MakeHomeworkScene />;
    case "big-rain":
      return <BigRainScene />;
    case "go-home":
      return <GoHomeScene />;
    case "very-like":
      return <VeryLikeScene />;
    case "cut-down-on":
      return <BinocularsScene />;
    case "unnatural-fallback":
      return <FallbackScene phrase={scene.phrase ?? "Hmm"} />;
    case "neutral":
      return <NeutralScene />;
    default:
      return <ListeningScene recording={recording} />;
  }
}

export function StickFigureScene({
  phase,
  result,
}: {
  phase: "idle" | "recording" | "review";
  result: ScoreResult | null;
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    setSelectedIdx(0);
  }, [result]);

  const matches: SemanticMatch[] =
    phase === "review" && result
      ? result.semanticMatches && result.semanticMatches.length > 0
        ? result.semanticMatches
        : result.semanticMatch
          ? [result.semanticMatch]
          : []
      : [];

  const activeMatch =
    matches.length > 0 ? matches[selectedIdx] ?? matches[0] : null;
  const scene = selectScene(phase, result, activeMatch);

  return (
    <div className="flex w-full flex-col gap-3">
      {matches.length > 1 ? (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {matches.map((match, idx) => (
            <button
              key={match.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                idx === selectedIdx
                  ? "border-teal-600 bg-teal-600 text-white"
                  : "border-border/60 bg-background/70 text-muted-foreground hover:text-foreground"
              }`}
            >
              {idx + 1}. {match.matchedText ?? match.id}
            </button>
          ))}
        </div>
      ) : null}

      <div className="rounded-2xl border border-border/60 bg-muted/30 p-3 sm:p-5">
        {renderScene(scene, phase === "recording")}
      </div>

      {activeMatch ? (
        <div className="rounded-xl border border-border/60 bg-background/85 p-2.5 text-xs shadow-sm">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="inline-flex shrink-0 items-center rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
              Literal Meaning
            </span>
            <span className="font-medium text-foreground">
              {activeMatch.literalMeaning}
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
            <span className="inline-flex shrink-0 items-center rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              Natural English
            </span>
            <span className="font-medium text-foreground">
              {activeMatch.naturalCorrection}
            </span>
          </div>
        </div>
      ) : (
        <p className="text-center text-sm leading-relaxed text-muted-foreground">
          {scene.caption}
        </p>
      )}
    </div>
  );
}
