import { useId } from "react";

export type WeatherFx =
  | "none"
  | "rain"
  | "snow"
  | "snow-heavy"
  | "frost"
  | "blizzard";

export type CharacterReaction = "good" | "bad" | null;

export interface CharacterStats {
  health: number;
  warmth: number;
  food: number;
  energy: number;
  morale: number;
  reputation: number;
}

export interface CharacterProps {
  stats: CharacterStats;
  night: boolean;
  coat: boolean;
  blanket: boolean;
  dog: boolean;
  weatherFx: WeatherFx;
  injured: boolean;
  size?: number;
  reaction?: CharacterReaction;
}

interface DerivedState {
  criticalHealth: boolean;
  lowHealth: boolean;
  freezing: boolean;
  cold: boolean;
  starving: boolean;
  hungry: boolean;
  exhausted: boolean;
  tired: boolean;
  lowMorale: boolean;
  hopeful: boolean;
  highMorale: boolean;
  thriving: boolean;
}

const clampStat = (v: number): number =>
  Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 50;

function deriveState(
  raw: CharacterStats,
  night: boolean,
  injured: boolean,
): DerivedState {
  const health = clampStat(raw.health);
  const warmth = clampStat(raw.warmth);
  const food = clampStat(raw.food);
  const energy = clampStat(raw.energy);
  const morale = clampStat(raw.morale);

  const criticalHealth = health < 25;
  const lowHealth = health < 40;
  const freezing = warmth < 22;
  const cold = warmth < 35;
  const starving = food < 18;
  const hungry = food < 35;
  const exhausted = energy < 20;
  const tired = energy < 35;
  const lowMorale = morale < 30;
  const hopeful = morale >= 65;
  const highMorale = morale >= 75;
  const thriving =
    !night &&
    !injured &&
    health >= 65 &&
    warmth >= 50 &&
    food >= 50 &&
    energy >= 50 &&
    morale >= 65;

  return {
    criticalHealth,
    lowHealth,
    freezing,
    cold,
    starving,
    hungry,
    exhausted,
    tired,
    lowMorale,
    hopeful,
    highMorale,
    thriving,
  };
}

function capitalize(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

export function describeMood(
  stats: CharacterStats,
  night: boolean,
  injured: boolean,
): string {
  const d = deriveState(stats, night, injured);
  const health = clampStat(stats.health);
  const warmth = clampStat(stats.warmth);
  const food = clampStat(stats.food);
  const energy = clampStat(stats.energy);
  const morale = clampStat(stats.morale);
  const reputation = clampStat(stats.reputation);

  if (night) {
    const nightIssues: { label: string; score: number }[] = [];
    if (injured) nightIssues.push({ label: "hurt", score: 96 });
    else if (d.criticalHealth) nightIssues.push({ label: "very weak", score: 92 });
    if (d.freezing) nightIssues.push({ label: "freezing", score: 90 - warmth * 0.1 });
    else if (d.cold) nightIssues.push({ label: "cold", score: 70 - warmth * 0.1 });
    if (d.starving) nightIssues.push({ label: "starving", score: 88 - food * 0.1 });
    else if (d.hungry) nightIssues.push({ label: "hungry", score: 66 - food * 0.1 });

    nightIssues.sort((a, b) => b.score - a.score);
    if (nightIssues.length >= 2) {
      return `Sleeping, ${nightIssues[0].label} and ${nightIssues[1].label}`;
    }
    if (nightIssues.length === 1) {
      return `Sleeping, ${nightIssues[0].label}`;
    }
    if (d.lowMorale) return "Restless sleep";
    if (warmth >= 45 && food >= 45 && health >= 60) {
      return "Sleeping peacefully";
    }
    return "Sleeping";
  }

  const issues: { label: string; score: number; isMorale?: boolean }[] = [];
  if (injured) {
    issues.push({ label: "injured", score: 95 });
  }
  if (d.criticalHealth) {
    issues.push({ label: "very weak", score: 92 - health * 0.1 });
  } else if (d.lowHealth && !injured) {
    issues.push({ label: "unwell", score: 64 - health * 0.1 });
  }
  if (d.freezing) {
    issues.push({ label: "freezing", score: 90 - warmth * 0.1 });
  } else if (d.cold) {
    issues.push({ label: "cold", score: 68 - warmth * 0.1 });
  }
  if (d.starving) {
    issues.push({ label: "starving", score: 88 - food * 0.1 });
  } else if (d.hungry) {
    issues.push({ label: "hungry", score: 66 - food * 0.1 });
  }
  if (d.exhausted) {
    issues.push({ label: "exhausted", score: 80 - energy * 0.1 });
  } else if (d.tired) {
    issues.push({ label: "tired", score: 60 - energy * 0.1 });
  }
  if (d.lowMorale) {
    issues.push({
      label: "discouraged",
      score: 55 - morale * 0.1,
      isMorale: true,
    });
  }

  issues.sort((a, b) => b.score - a.score);

  if (issues.length >= 2) {
    return `${capitalize(issues[0].label)} and ${issues[1].label}`;
  }
  if (issues.length === 1) {
    const only = issues[0];
    if (d.hopeful && !only.isMorale) {
      return `${capitalize(only.label)} but hopeful`;
    }
    return capitalize(only.label);
  }

  if (d.thriving) {
    if (reputation >= 75 && morale >= 80) return "Thriving and proud";
    return "Feeling great";
  }
  if (d.hopeful) return "Hopeful";
  if (morale >= 45 && health >= 55 && warmth >= 40 && food >= 40 && energy >= 40) {
    return "Holding steady";
  }
  return "Hanging in there";
}

const WEATHER_LABELS: Record<WeatherFx, string> = {
  none: "",
  rain: "in rain",
  snow: "in snow",
  "snow-heavy": "in heavy snow",
  frost: "in bitter frost",
  blizzard: "in a blizzard",
};

const RAIN_STREAKS = [
  { x: 14, y: 4, len: 14, delay: 0, dur: 0.72 },
  { x: 32, y: 10, len: 16, delay: 0.24, dur: 0.68 },
  { x: 50, y: 2, len: 13, delay: 0.48, dur: 0.76 },
  { x: 74, y: 8, len: 15, delay: 0.14, dur: 0.7 },
  { x: 96, y: 4, len: 16, delay: 0.36, dur: 0.66 },
  { x: 118, y: 12, len: 14, delay: 0.56, dur: 0.74 },
  { x: 24, y: 18, len: 12, delay: 0.62, dur: 0.72 },
  { x: 86, y: 16, len: 13, delay: 0.28, dur: 0.68 },
  { x: 128, y: 6, len: 15, delay: 0.1, dur: 0.74 },
];

const SNOW_FLAKES = [
  { x: 16, y: 8, r: 2.1, delay: 0, dur: 3.4 },
  { x: 38, y: 4, r: 1.6, delay: 0.9, dur: 3.9 },
  { x: 64, y: 10, r: 2.3, delay: 1.7, dur: 3.2 },
  { x: 88, y: 6, r: 1.8, delay: 0.4, dur: 3.7 },
  { x: 112, y: 12, r: 2.2, delay: 2.1, dur: 3.5 },
  { x: 128, y: 6, r: 1.6, delay: 1.2, dur: 4.0 },
  { x: 26, y: 14, r: 1.7, delay: 2.6, dur: 3.6 },
];

const SNOW_EXTRA = [
  { x: 10, y: 14, r: 2.0, delay: 0.5, dur: 2.8 },
  { x: 48, y: 6, r: 2.4, delay: 1.3, dur: 2.5 },
  { x: 76, y: 12, r: 1.8, delay: 0.2, dur: 2.9 },
  { x: 102, y: 4, r: 2.3, delay: 1.9, dur: 2.6 },
  { x: 122, y: 16, r: 1.9, delay: 0.8, dur: 2.7 },
  { x: 56, y: 16, r: 1.5, delay: 2.2, dur: 3.0 },
];

const BLIZZARD_FLAKES = [
  { x: 6, y: 10, r: 2.2, delay: 0, dur: 1.25 },
  { x: 22, y: 4, r: 1.7, delay: 0.25, dur: 1.15 },
  { x: 40, y: 16, r: 2.4, delay: 0.52, dur: 1.3 },
  { x: 58, y: 6, r: 1.8, delay: 0.14, dur: 1.1 },
  { x: 76, y: 14, r: 2.3, delay: 0.7, dur: 1.25 },
  { x: 94, y: 4, r: 1.9, delay: 0.36, dur: 1.18 },
  { x: 112, y: 12, r: 2.1, delay: 0.88, dur: 1.28 },
  { x: 14, y: 34, r: 1.8, delay: 0.44, dur: 1.2 },
  { x: 48, y: 28, r: 2.0, delay: 0.96, dur: 1.15 },
  { x: 84, y: 30, r: 1.7, delay: 0.6, dur: 1.22 },
];

const FROST_STARS = [
  { x: 18, y: 26, delay: 0 },
  { x: 122, y: 34, delay: 0.9 },
  { x: 24, y: 92, delay: 1.6 },
  { x: 118, y: 82, delay: 0.5 },
  { x: 70, y: 10, delay: 1.2 },
];

const CHARACTER_CSS = `
.chr-wrap{display:inline-flex;align-items:center;justify-content:center;position:relative;flex-shrink:0;user-select:none}
.chr-svg{display:block;width:100%;height:100%;overflow:visible}

@keyframes chrBreathe{
  0%,100%{transform:translateY(0)}
  50%{transform:translateY(-1.6px)}
}
@keyframes chrBreatheSlow{
  0%,100%{transform:translateY(0)}
  50%{transform:translateY(-1.1px)}
}
@keyframes chrShiver{
  0%,100%{transform:translateX(0)}
  20%{transform:translateX(-1.7px)}
  40%{transform:translateX(1.6px)}
  60%{transform:translateX(-1.4px)}
  80%{transform:translateX(1.5px)}
}
@keyframes chrShiverMild{
  0%,100%{transform:translateX(0)}
  25%{transform:translateX(-0.9px)}
  75%{transform:translateX(0.9px)}
}
@keyframes chrBounce{
  0%,100%{transform:translateY(0)}
  45%{transform:translateY(-3.6px)}
  70%{transform:translateY(-0.4px)}
}
@keyframes chrBreath{
  0%{opacity:0;transform:translate(0,0) scale(0.55)}
  25%{opacity:0.72;transform:translate(5px,-2px) scale(0.9)}
  75%{opacity:0.42;transform:translate(13px,-6px) scale(1.22)}
  100%{opacity:0;transform:translate(17px,-8px) scale(1.38)}
}
@keyframes chrZzz{
  0%{opacity:0;transform:translate(0,4px) scale(0.75)}
  25%{opacity:0.95;transform:translate(3px,-2px) scale(0.95)}
  80%{opacity:0.7;transform:translate(8px,-12px) scale(1.08)}
  100%{opacity:0;transform:translate(11px,-17px) scale(1.15)}
}
@keyframes chrSweat{
  0%{opacity:0;transform:translateY(-2px)}
  20%{opacity:0.95;transform:translateY(0)}
  80%{opacity:0.85;transform:translateY(5px)}
  100%{opacity:0;transform:translateY(8px)}
}
@keyframes chrRumble{
  0%,100%{opacity:0.35;transform:translateX(0)}
  25%{opacity:0.9;transform:translateX(-1.2px)}
  50%{opacity:0.6;transform:translateX(1.2px)}
  75%{opacity:0.9;transform:translateX(-0.8px)}
}
@keyframes chrYawn{
  0%,65%,100%{transform:scaleY(0.45)}
  80%,90%{transform:scaleY(1.1)}
}
@keyframes chrWag{
  0%,100%{transform:rotate(-16deg)}
  50%{transform:rotate(20deg)}
}
@keyframes chrSparkle{
  0%,100%{opacity:0.2;transform:scale(0.65)}
  50%{opacity:1;transform:scale(1.15)}
}
@keyframes chrFrost{
  0%,100%{opacity:0.25;transform:scale(0.75)}
  50%{opacity:0.92;transform:scale(1.1)}
}
@keyframes chrRain{
  0%{opacity:0;transform:translate(0,0)}
  15%{opacity:0.85}
  85%{opacity:0.75}
  100%{opacity:0;transform:translate(-10px,106px)}
}
@keyframes chrDrip{
  0%{opacity:0;transform:translateY(0)}
  20%{opacity:0.9;transform:translateY(1px)}
  85%{opacity:0.75;transform:translateY(11px)}
  100%{opacity:0;transform:translateY(15px)}
}
@keyframes chrSnow{
  0%{opacity:0;transform:translate(0,0)}
  15%{opacity:0.9}
  50%{transform:translate(7px,56px)}
  85%{opacity:0.85}
  100%{opacity:0;transform:translate(-4px,112px)}
}
@keyframes chrBliz{
  0%{opacity:0;transform:translate(0,0)}
  12%{opacity:0.95}
  85%{opacity:0.8}
  100%{opacity:0;transform:translate(46px,92px)}
}
@keyframes chrReactPop{
  0%{opacity:0;transform:scale(0.3) translateY(6px)}
  22%{opacity:1;transform:scale(1.15) translateY(-2px)}
  38%{opacity:1;transform:scale(0.98) translateY(0)}
  78%{opacity:1;transform:scale(1) translateY(-2px)}
  100%{opacity:0;transform:scale(0.88) translateY(-7px)}
}
@keyframes chrRecoil{
  0%,100%{transform:translateY(0)}
  25%{transform:translateY(2.2px)}
  60%{transform:translateY(-0.6px)}
}

.chr-breathe{animation:chrBreathe 3.4s ease-in-out infinite}
.chr-breathe-slow{animation:chrBreatheSlow 5s ease-in-out infinite}
.chr-shiver{animation:chrShiver 0.28s linear infinite}
.chr-shiver-mild{animation:chrShiverMild 0.45s linear infinite}
.chr-bounce{animation:chrBounce 1.5s ease-in-out infinite}
.chr-breath-puff{animation:chrBreath 2.7s ease-out infinite}
.chr-zzz-item{animation:chrZzz 2.6s ease-out infinite}
.chr-sweat-drop{animation:chrSweat 2.1s ease-in infinite}
.chr-rumble{animation:chrRumble 1.9s ease-in-out infinite}
.chr-yawn{animation:chrYawn 4.4s ease-in-out infinite}
.chr-wag{animation:chrWag 0.55s ease-in-out infinite}
.chr-wag-slow{animation:chrWag 1.3s ease-in-out infinite}
.chr-sparkle{animation:chrSparkle 2.2s ease-in-out infinite}
.chr-frost-star{animation:chrFrost 3s ease-in-out infinite}
.chr-rain{animation:chrRain linear infinite}
.chr-drip{animation:chrDrip 1.7s ease-in infinite}
.chr-snow{animation:chrSnow linear infinite}
.chr-bliz{animation:chrBliz linear infinite}
.chr-react-badge{animation:chrReactPop 1.6s ease-out forwards}
.chr-recoil{animation:chrRecoil 0.55s ease-out 1}

@media (prefers-reduced-motion: reduce){
  .chr-wrap,.chr-wrap *{animation:none!important;transition:none!important}
  .chr-react-badge{opacity:1!important;transform:none!important}
  .chr-zzz-item{opacity:0.85!important}
  .chr-breath-puff{opacity:0.5!important}
  .chr-sweat-drop{opacity:0.9!important}
  .chr-weather-fx{opacity:0.55!important}
}
`;

export function Character({
  stats,
  night,
  coat,
  blanket,
  dog,
  weatherFx,
  injured,
  size = 120,
  reaction = null,
}: CharacterProps) {
  const uid = useId().replace(/:/g, "");
  const d = deriveState(stats, night, injured);
  const morale = clampStat(stats.morale);
  const mood = describeMood(stats, night, injured);

  // Build concise spoken aria-label from mood + key visual modifiers
  const extras: string[] = [];
  if (coat && blanket) extras.push("wearing a coat and blanket");
  else if (coat) extras.push("wearing a coat");
  else if (blanket) extras.push("wrapped in a blanket");
  if (dog) extras.push("with a dog");
  const wLabel = WEATHER_LABELS[weatherFx];
  if (wLabel) extras.push(wLabel);
  if (reaction === "good") extras.push("pleased");
  else if (reaction === "bad") extras.push("startled");
  const ariaLabel = extras.length ? `${mood}, ${extras.join(", ")}` : mood;

  // Color palette reactive to health & warmth
  const isPale = d.lowHealth || injured;
  const skinBase =
    d.freezing && isPale
      ? "#cbd4e2"
      : d.freezing
        ? "#d6d9e8"
        : isPale
          ? "#e0d4c8"
          : d.cold
            ? "#e6c7b8"
            : "#f2c6a0";
  const skinShade =
    d.freezing && isPale
      ? "#aebacc"
      : d.freezing
        ? "#b8bfd4"
        : isPale
          ? "#c4b6a8"
          : d.cold
            ? "#cca798"
            : "#d9a47c";

  const showBreath =
    d.cold || d.freezing || weatherFx === "frost" || weatherFx === "blizzard";
  const showSweat = !night && (d.lowHealth || injured);
  const showBandage = injured || d.criticalHealth;
  const showHungerPose = !night && d.hungry;
  const showSnowOnBody =
    weatherFx === "snow" ||
    weatherFx === "snow-heavy" ||
    weatherFx === "blizzard";
  const showFrostGlow =
    d.freezing || weatherFx === "frost" || weatherFx === "blizzard";

  // Motion classes
  const bodyMotionClass = d.freezing
    ? "chr-shiver"
    : d.cold && !night
      ? "chr-shiver-mild"
      : d.thriving
        ? "chr-bounce"
        : reaction === "bad"
          ? "chr-recoil"
          : "";

  const breatheClass =
    night || d.tired || d.exhausted ? "chr-breathe-slow" : "chr-breathe";

  // Posture transforms
  const personX = dog ? 58 : 70;
  const personY = night ? 4 : 0;
  const limpAngle = !night && (injured || d.criticalHealth) ? -4 : 0;
  const headTilt = night
    ? 8
    : d.exhausted
      ? 6
      : d.tired
        ? 4
        : d.lowMorale
          ? 3
          : d.thriving
            ? -2
            : 0;
  const headDrop = night ? 2 : d.tired || d.exhausted ? 1.8 : 0;

  // Arm pose selection
  const hugSelf = !night && d.freezing;
  const chillArms = !night && d.cold && !d.freezing && !showHungerPose;
  const sleeveColor = coat ? "#b86032" : "#4e7c96";
  const sleeveStroke = coat ? 7.6 : 6;
  const armHandColor = coat ? "#b86032" : skinBase;

  // Gradient & clip IDs scoped per instance
  const frostGlowId = `chr-fg-${uid}`;
  const nightGlowId = `chr-ng-${uid}`;
  const coatGradId = `chr-cg-${uid}`;
  const shirtGradId = `chr-sg-${uid}`;
  const weatherClipId = `chr-wc-${uid}`;

  return (
    <div
      className="chr-wrap"
      role="img"
      aria-label={ariaLabel}
      style={{ width: size, height: size }}
    >
      <style>{CHARACTER_CSS}</style>
      <svg
        className="chr-svg"
        viewBox="0 0 140 140"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id={frostGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#7cc4ff" stopOpacity="0.28" />
            <stop offset="70%" stopColor="#7cc4ff" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#7cc4ff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={nightGlowId} cx="50%" cy="45%" r="50%">
            <stop offset="0%" stopColor="#6c82d6" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#6c82d6" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={coatGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#cc703d" />
            <stop offset="100%" stopColor="#994b24" />
          </linearGradient>
          <linearGradient id={shirtGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#5b8ca8" />
            <stop offset="100%" stopColor="#3d647c" />
          </linearGradient>
          <clipPath id={weatherClipId}>
            <rect x="0" y="0" width="140" height="140" rx="10" />
          </clipPath>
        </defs>

        {/* Ambient mood / weather backdrop glow */}
        {showFrostGlow && (
          <ellipse cx={personX} cy="72" rx="48" ry="52" fill={`url(#${frostGlowId})`} />
        )}
        {night && !showFrostGlow && (
          <ellipse cx={personX} cy="74" rx="46" ry="50" fill={`url(#${nightGlowId})`} />
        )}

        {/* Frost crystals */}
        {(weatherFx === "frost" || weatherFx === "blizzard") && (
          <g className="chr-weather-fx">
            {FROST_STARS.map((pt, i) => (
              <g key={i} transform={`translate(${pt.x}, ${pt.y})`}>
                <path
                  className="chr-frost-star"
                  style={{ animationDelay: `${pt.delay}s` }}
                  d="M0,-4.2 L1,-1 L4.2,0 L1,1 L0,4.2 L-1,1 L-4.2,0 L-1,-1 Z"
                  fill="#bfe3ff"
                />
              </g>
            ))}
          </g>
        )}

        {/* Companion Dog */}
        {dog && (
          <g transform="translate(106, 122)">
            <ellipse cx="0" cy="2.5" rx="14" ry="3.2" fill="rgba(0,0,0,0.42)" />
            <g className={d.freezing ? "chr-shiver-mild" : ""}>
              {night ? (
                /* Curled sleeping dog */
                <g>
                  <ellipse cx="1" cy="-5" rx="12" ry="6.8" fill="#c78d52" stroke="#5c3a1d" strokeWidth="1" />
                  <path d="M 8 -7 Q 14 -10 12 -3 Q 9 0 5 -2" fill="none" stroke="#b57a40" strokeWidth="3.2" strokeLinecap="round" />
                  <circle cx="-6" cy="-7" r="5.6" fill="#d39a5f" stroke="#5c3a1d" strokeWidth="0.9" />
                  <ellipse cx="-9.5" cy="-5.2" rx="3.2" ry="2.2" fill="#ecd0ab" />
                  <circle cx="-11.5" cy="-5.5" r="1.2" fill="#231815" />
                  <ellipse cx="-3.5" cy="-8.5" rx="2.3" ry="3.6" transform="rotate(20 -3.5 -8.5)" fill="#8a5629" />
                  <path d="M -8.2 -8 Q -6.8 -6.6 -5.4 -8" fill="none" stroke="#2c1d16" strokeWidth="1.1" strokeLinecap="round" />
                </g>
              ) : (
                /* Sitting friendly dog */
                <g>
                  {/* Wagging tail */}
                  <g transform="translate(9, -6)">
                    <path
                      className={
                        d.freezing
                          ? ""
                          : d.thriving || reaction === "good"
                            ? "chr-wag"
                            : "chr-wag-slow"
                      }
                      d="M 0 0 Q 6 -5 5 -11"
                      fill="none"
                      stroke="#b57a40"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </g>
                  {/* Body */}
                  <path
                    d="M -6 -16 Q 1 -17 8 -10 Q 11 -4 9 1 L -9 1 Q -10 -7 -6 -16 Z"
                    fill="#c78d52"
                    stroke="#5c3a1d"
                    strokeWidth="1"
                  />
                  {/* Cream chest */}
                  <path d="M -6 -12 Q -2 -10 -2 -2 L -7 -1 Q -8 -7 -6 -12 Z" fill="#ecd0ab" />
                  {/* Paws */}
                  <ellipse cx="-6.5" cy="1" rx="3" ry="1.8" fill="#ecd0ab" />
                  <ellipse cx="-1" cy="1" rx="2.8" ry="1.7" fill="#ecd0ab" />
                  {/* Red collar accent */}
                  <path d="M -7.5 -14 Q -3 -12 1 -14" fill="none" stroke="#d9534f" strokeWidth="2.2" strokeLinecap="round" />
                  {/* Head */}
                  <circle cx="-4" cy="-20.5" r="6.4" fill="#d39a5f" stroke="#5c3a1d" strokeWidth="1" />
                  {/* Floppy ear */}
                  <ellipse cx="0.8" cy="-19.5" rx="2.5" ry="4.4" transform="rotate(-14 0.8 -19.5)" fill="#8a5629" />
                  {/* Snout */}
                  <ellipse cx="-8.8" cy="-19" rx="3.4" ry="2.4" fill="#ecd0ab" />
                  <circle cx="-11.2" cy="-19.6" r="1.4" fill="#231815" />
                  {/* Eye */}
                  <circle cx="-6.2" cy="-21.6" r="1.3" fill="#1e1512" />
                  <circle cx="-6.6" cy="-22.1" r="0.45" fill="#fff" />
                </g>
              )}
            </g>
          </g>
        )}

        {/* Main Character */}
        <g transform={`translate(${personX}, ${personY})`}>
          {/* Ground shadow */}
          <ellipse cx="0" cy="124.5" rx={blanket ? 24 : 20} ry="4.4" fill="rgba(0,0,0,0.44)" />

          <g className={bodyMotionClass}>
            <g transform={limpAngle ? `rotate(${limpAngle} 0 120)` : undefined}>
              {/* Back blanket drape when awake */}
              {blanket && !night && (
                <path
                  d="M -18 66 Q -24 85 -22 104 Q 0 109 22 104 Q 24 85 18 66 Z"
                  fill="#6e2e38"
                  stroke="#4a1d24"
                  strokeWidth="1.1"
                />
              )}

              {/* Legs & Shoes */}
              <g>
                {night ? (
                  /* Relaxed tucked legs for sleeping */
                  <g>
                    <rect x="-11.5" y="95" width="10" height="22" rx="4.5" fill="#2d394d" stroke="#1b2330" strokeWidth="1" />
                    <rect x="1.5" y="95" width="10" height="22" rx="4.5" fill="#2d394d" stroke="#1b2330" strokeWidth="1" />
                    <path d="M -13.5 117 Q -13.5 114 -7 114 L -1.5 114 L -1.5 121.5 Q -1.5 123 -3.5 123 L -12 123 Q -14 123 -13.5 117 Z" fill="#465266" />
                    <path d="M 1.5 114 L 7 114 Q 13.5 114 13.5 117 Q 14 123 12 123 L 3.5 123 Q 1.5 123 1.5 121.5 Z" fill="#465266" />
                    <path d="M -13 121.6 L -2 121.6 M 2 121.6 L 13 121.6" stroke="#d2dae6" strokeWidth="1.5" strokeLinecap="round" />
                  </g>
                ) : (
                  <g>
                    {/* Left leg */}
                    <rect x="-11" y="92" width="9.5" height="25" rx="4.5" fill="#2e3a4f" stroke="#1c2433" strokeWidth="1" />
                    {/* Right leg (slightly favored/bent if injured) */}
                    <g transform={injured ? "translate(6, 94) rotate(-7) translate(-6, -94)" : undefined}>
                      <rect x="1.5" y="92" width="9.5" height="25" rx="4.5" fill="#2e3a4f" stroke="#1c2433" strokeWidth="1" />
                      {injured && (
                        /* Leg bandage wrap */
                        <g>
                          <rect x="1.2" y="102" width="10.2" height="7" rx="1.8" fill="#f2ece1" stroke="#c8bda9" strokeWidth="0.9" />
                          <path d="M 2 104.5 L 10.6 106.5 M 2 107.2 L 10.6 105" stroke="#d5cab7" strokeWidth="0.8" />
                        </g>
                      )}
                      {/* Right shoe */}
                      <path
                        d="M 1.5 115 L 7 115 Q 13.5 115 13.8 118.2 L 13.8 121.5 Q 13.8 123 11.8 123 L 3 123 Q 1.2 123 1.2 121.2 Z"
                        fill="#475368"
                        stroke="#232a36"
                        strokeWidth="1"
                      />
                      <line x1="2.2" y1="121.5" x2="12.8" y2="121.5" stroke="#d8e0ea" strokeWidth="1.5" strokeLinecap="round" />
                    </g>
                    {/* Left shoe */}
                    <path
                      d="M -13.8 118.2 Q -13.5 115 -7 115 L -1.5 115 L -1.2 121.2 Q -1.2 123 -3 123 L -11.8 123 Q -13.8 123 -13.8 121.5 Z"
                      fill="#475368"
                      stroke="#232a36"
                      strokeWidth="1"
                    />
                    <line x1="-12.8" y1="121.5" x2="-2.2" y2="121.5" stroke="#d8e0ea" strokeWidth="1.5" strokeLinecap="round" />
                  </g>
                )}
              </g>

              {/* Upper Body (breathing layer) */}
              <g className={breatheClass}>
                {/* Torso: Coat or T-shirt */}
                {coat ? (
                  <g>
                    {/* Warm winter parka */}
                    <path
                      d="M -16.5 63 Q -17.5 60 -10 59.5 L 10 59.5 Q 17.5 60 16.5 63 L 18 98 Q 18 101 14 101 L -14 101 Q -18 101 -18 98 Z"
                      fill={`url(#${coatGradId})`}
                      stroke="#592a12"
                      strokeWidth="1.2"
                    />
                    {/* Puffer quilting lines */}
                    <path d="M -16 74 L 16 74 M -16.8 86 L 16.8 86" stroke="rgba(64,26,10,0.28)" strokeWidth="1.1" />
                    {/* Zipper */}
                    <line x1="0" y1="64" x2="0" y2="100.5" stroke="#5a2e16" strokeWidth="1.4" />
                    <rect x="-1.2" y="66.5" width="2.4" height="3.6" rx="0.8" fill="#e8c87d" />
                    {/* Pockets */}
                    <path d="M -13.5 89 L -6.5 92 M 13.5 89 L 6.5 92" stroke="#613018" strokeWidth="1.5" strokeLinecap="round" />
                    {/* Fleece collar */}
                    <path
                      d="M -12.5 60.5 Q 0 68 12.5 60.5 Q 10.5 55.5 0 57.5 Q -10.5 55.5 -12.5 60.5 Z"
                      fill="#5a3c2b"
                      stroke="#3b261a"
                      strokeWidth="1"
                    />
                  </g>
                ) : (
                  <g>
                    {/* T-shirt */}
                    <path
                      d="M -14.5 64 Q -15.5 61.5 -9 61 L 9 61 Q 15.5 61.5 14.5 64 L 13 94 Q 13 96 10 96 L -10 96 Q -13 96 -13 94 Z"
                      fill={`url(#${shirtGradId})`}
                      stroke="#243e4f"
                      strokeWidth="1.1"
                    />
                    {/* Crew neckline */}
                    <path d="M -5.8 61.3 Q 0 66.5 5.8 61.3" fill="none" stroke="#85b4ce" strokeWidth="1.6" strokeLinecap="round" />
                  </g>
                )}

                {/* Blanket wrap when sleeping (tucked snugly around body) */}
                {blanket && night && (
                  <g>
                    <path
                      d="M -18 65 Q 0 71 18 65 Q 22 86 19 109 Q 0 114 -19 109 Q -22 86 -18 65 Z"
                      fill="#8d3c49"
                      stroke="#541f28"
                      strokeWidth="1.2"
                    />
                    <path d="M -19.2 79 Q 0 83 19.2 79" fill="none" stroke="#e4c28f" strokeWidth="2.4" opacity="0.85" />
                    <path d="M -19.8 94 Q 0 98 19.8 94" fill="none" stroke="#d0886b" strokeWidth="2" opacity="0.7" />
                  </g>
                )}

                {/* Arms & Hands */}
                <g>
                  {night ? (
                    /* Resting tucked arms */
                    <g>
                      <path d="M -14.5 67 Q -20 77 -7 81" fill="none" stroke={coat ? sleeveColor : skinBase} strokeWidth={sleeveStroke} strokeLinecap="round" />
                      <path d="M 14.5 67 Q 20 77 7 81" fill="none" stroke={coat ? sleeveColor : skinBase} strokeWidth={sleeveStroke} strokeLinecap="round" />
                      <circle cx="-6" cy="81" r="3.4" fill={skinBase} />
                      <circle cx="6" cy="81" r="3.4" fill={skinBase} />
                    </g>
                  ) : hugSelf ? (
                    /* Hugging self when freezing */
                    <g>
                      <path d="M -15 67 Q -22 76 -4 81" fill="none" stroke={armHandColor} strokeWidth={sleeveStroke} strokeLinecap="round" />
                      <path d="M 15 67 Q 22 76 4 77.5" fill="none" stroke={armHandColor} strokeWidth={sleeveStroke} strokeLinecap="round" />
                      <circle cx="-3" cy="81" r="3.5" fill={skinBase} />
                      <circle cx="3" cy="77.5" r="3.5" fill={skinBase} />
                    </g>
                  ) : showHungerPose ? (
                    /* Left hand resting on stomach for hunger */
                    <g>
                      <path d="M -15 67 Q -22 78 -3 84.5" fill="none" stroke={armHandColor} strokeWidth={sleeveStroke} strokeLinecap="round" />
                      <circle cx="-2" cy="84.5" r="3.6" fill={skinBase} stroke={skinShade} strokeWidth="0.7" />
                      <path
                        d={d.cold ? "M 15 67 Q 21 77 10 82" : "M 15 67 Q 20 79 18 90"}
                        fill="none"
                        stroke={armHandColor}
                        strokeWidth={sleeveStroke}
                        strokeLinecap="round"
                      />
                      <circle cx={d.cold ? 9.5 : 18} cy={d.cold ? 82 : 91} r="3.4" fill={skinBase} />
                      {/* Hunger stomach rumble lines */}
                      <g className="chr-rumble">
                        <path d="M -19 85 Q -21 87 -19 89" fill="none" stroke="#f5c754" strokeWidth="1.4" strokeLinecap="round" />
                        <path d="M -22.5 84 Q -24.5 87 -22.5 90" fill="none" stroke="#f5c754" strokeWidth="1.2" strokeLinecap="round" opacity="0.75" />
                      </g>
                    </g>
                  ) : chillArms ? (
                    /* Arms tucked close when chilly */
                    <g>
                      <path d="M -15 67 Q -21 77 -9 82" fill="none" stroke={armHandColor} strokeWidth={sleeveStroke} strokeLinecap="round" />
                      <path d="M 15 67 Q 21 77 9 82" fill="none" stroke={armHandColor} strokeWidth={sleeveStroke} strokeLinecap="round" />
                      <circle cx="-8.5" cy="82" r="3.4" fill={skinBase} />
                      <circle cx="8.5" cy="82" r="3.4" fill={skinBase} />
                    </g>
                  ) : d.thriving || reaction === "good" ? (
                    /* Cheerful open arms */
                    <g>
                      <path d="M -15 67 Q -23 76 -21.5 86" fill="none" stroke={armHandColor} strokeWidth={sleeveStroke} strokeLinecap="round" />
                      <path d="M 15 67 Q 23 75 22 84" fill="none" stroke={armHandColor} strokeWidth={sleeveStroke} strokeLinecap="round" />
                      <circle cx="-21.5" cy="87" r="3.5" fill={skinBase} />
                      <circle cx="22.2" cy="85" r="3.5" fill={skinBase} />
                    </g>
                  ) : (
                    /* Natural relaxed arms */
                    <g>
                      <path d="M -15 67 Q -20 79 -18 90.5" fill="none" stroke={armHandColor} strokeWidth={sleeveStroke} strokeLinecap="round" />
                      <path d="M 15 67 Q 20 79 18 90.5" fill="none" stroke={armHandColor} strokeWidth={sleeveStroke} strokeLinecap="round" />
                      <circle cx="-18" cy="91.5" r="3.4" fill={skinBase} />
                      <circle cx="18" cy="91.5" r="3.4" fill={skinBase} />
                    </g>
                  )}

                  {/* Forearm bandage when injured & arms visible */}
                  {injured && !night && !hugSelf && !chillArms && (
                    <rect
                      x="15.2"
                      y="79"
                      width="6.4"
                      height="5.2"
                      rx="1.5"
                      transform="rotate(8 18 81)"
                      fill="#f2ece1"
                      stroke="#c8bda9"
                      strokeWidth="0.8"
                    />
                  )}
                </g>

                {/* T-shirt short sleeves layered cleanly over upper arm junctions */}
                {!coat && !(blanket && night) && (
                  <g>
                    <path d="M -13.5 62.5 L -21.5 72.5 L -15 76 L -11.5 68.5 Z" fill="#4e7c96" stroke="#243e4f" strokeWidth="1" strokeLinejoin="round" />
                    <path d="M 13.5 62.5 L 21.5 72.5 L 15 76 L 11.5 68.5 Z" fill="#4e7c96" stroke="#243e4f" strokeWidth="1" strokeLinejoin="round" />
                  </g>
                )}

                {/* Blanket shawl drape across shoulders when awake (leaves lower hands visible) */}
                {blanket && !night && (
                  <g>
                    <path
                      d="M -17.5 62 Q -8 69.5 0 68.5 Q 8 69.5 17.5 62 Q 20.8 68.5 19.2 75.5 Q 0 79 -19.2 75.5 Q -20.8 68.5 -17.5 62 Z"
                      fill="#8d3c49"
                      stroke="#541f28"
                      strokeWidth="1.1"
                    />
                    <path d="M -18.2 71.5 Q 0 75 18.2 71.5" fill="none" stroke="#e4c28f" strokeWidth="1.9" opacity="0.85" />
                  </g>
                )}

                {/* Snow dusting on shoulders */}
                {showSnowOnBody && (
                  <g fill="#f0f7ff" opacity={weatherFx === "snow" ? 0.72 : 0.92}>
                    <ellipse cx="-14.5" cy="61.5" rx="4.5" ry="1.8" />
                    <ellipse cx="14.5" cy="61.5" rx="4.5" ry="1.8" />
                  </g>
                )}

                {/* Rain drips off shoulders */}
                {weatherFx === "rain" && (
                  <g className="chr-weather-fx">
                    <path
                      className="chr-drip"
                      style={{ animationDelay: "0.2s" }}
                      d="M -18 71 Q -19.5 74.5 -18 76 Q -16.5 74.5 -18 71 Z"
                      fill="#8ec5ff"
                    />
                    <path
                      className="chr-drip"
                      style={{ animationDelay: "0.95s" }}
                      d="M 18 70 Q 19.5 73.5 18 75 Q 16.5 73.5 18 70 Z"
                      fill="#8ec5ff"
                    />
                  </g>
                )}

                {/* Neck */}
                <rect x="-4.5" y="53" width="9" height="10" rx="4" fill={skinShade} />

                {/* Head Group */}
                <g transform={`translate(0, ${headDrop}) rotate(${headTilt} 0 56)`}>
                  {/* Ears */}
                  <circle cx="-16" cy="41.5" r="3.6" fill={skinShade} />
                  <circle cx="16" cy="41.5" r="3.6" fill={skinShade} />

                  {/* Head shape */}
                  <ellipse
                    cx="0"
                    cy="40"
                    rx="16.5"
                    ry="17.5"
                    fill={skinBase}
                    stroke="rgba(18,22,34,0.38)"
                    strokeWidth="1.2"
                  />

                  {/* Subtle cool blue overlay tint when cold/freezing */}
                  {(d.cold || d.freezing) && (
                    <ellipse
                      cx="0"
                      cy="40"
                      rx="16.5"
                      ry="17.5"
                      fill="#74b9ff"
                      opacity={d.freezing ? 0.2 : 0.1}
                    />
                  )}

                  {/* Hair */}
                  <path
                    d={
                      weatherFx === "blizzard"
                        ? "M -17 38 C -18 22, -7 17.5, 2 18 C 12 18, 20 22, 18 37 C 15 30, 10 26.5, 4 27 C -2 27.5, -7 29.5, -11 28.5 C -14.5 29, -15.8 33, -17 38 Z"
                        : "M -17 38 C -18 22, -8 18, 0 18.2 C 10 18, 18 22.5, 17 38 C 15 30.5, 10 26.8, 4 27 C -2 27.2, -6.5 29.5, -10.5 28.5 C -14 29, -15.5 33, -17 38 Z"
                    }
                    fill="#2b2226"
                  />
                  {/* Hair tuft & soft highlight */}
                  <path
                    d={
                      weatherFx === "blizzard"
                        ? "M -1 19 Q 8 15 15 21"
                        : "M -4 19.5 Q 2 16 7 20"
                    }
                    fill="none"
                    stroke="#2b2226"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M -9 23.5 Q -1 20.5 7 23"
                    fill="none"
                    stroke="#4a3b42"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    opacity="0.7"
                  />

                  {/* Snow landing on hair */}
                  {showSnowOnBody && (
                    <g fill="#f4f9ff" opacity={weatherFx === "snow" ? 0.8 : 0.95}>
                      <ellipse cx="-5" cy="19.5" rx="4.2" ry="1.6" />
                      <ellipse cx="6" cy="20.2" rx="3.4" ry="1.4" />
                      {weatherFx !== "snow" && <circle cx="0.5" cy="18.5" r="1.7" />}
                    </g>
                  )}

                  {/* Rain drip off hair */}
                  {weatherFx === "rain" && (
                    <path
                      className="chr-drip chr-weather-fx"
                      style={{ animationDelay: "0.55s" }}
                      d="M -14 33 Q -15.4 36.2 -14 37.5 Q -12.6 36.2 -14 33 Z"
                      fill="#8ec5ff"
                    />
                  )}

                  {/* Forehead / cheek bandage when injured or critical health */}
                  {showBandage && (
                    <g transform="translate(-7.5, 31) rotate(-14)">
                      <rect x="-4.5" y="-2" width="9" height="4" rx="1.6" fill="#f3e6d0" stroke="#bfa98b" strokeWidth="0.7" />
                      <rect x="-1.6" y="-1.7" width="3.2" height="3.4" rx="0.5" fill="#e2cfb2" />
                    </g>
                  )}

                  {/* Cheeks: chilly, rosy, or sunken */}
                  {d.cold || d.freezing ? (
                    <g>
                      <ellipse cx="-9.5" cy="45.5" rx="3.2" ry="1.9" fill="#8bb9eb" opacity="0.45" />
                      <ellipse cx="9.5" cy="45.5" rx="3.2" ry="1.9" fill="#8bb9eb" opacity="0.45" />
                      <circle cx="0" cy="44.5" r="1.8" fill="#d97b8a" opacity="0.55" />
                    </g>
                  ) : d.thriving || (d.hopeful && !isPale) ? (
                    <g>
                      <ellipse cx="-9.8" cy="45.5" rx="3.2" ry="1.8" fill="#f08078" opacity="0.34" />
                      <ellipse cx="9.8" cy="45.5" rx="3.2" ry="1.8" fill="#f08078" opacity="0.34" />
                    </g>
                  ) : null}

                  {/* Sunken cheeks when hungry/starving */}
                  {(d.starving || (d.hungry && !d.thriving)) && !night && (
                    <g stroke={skinShade} strokeWidth="1.2" fill="none" strokeLinecap="round" opacity={d.starving ? 0.9 : 0.55}>
                      <path d="M -12.5 44.5 Q -10 47.2 -11.5 50" />
                      <path d="M 12.5 44.5 Q 10 47.2 11.5 50" />
                    </g>
                  )}

                  {/* Eyebrows (morale + condition reactive) */}
                  <g fill="none" stroke="#2c2226" strokeWidth="1.5" strokeLinecap="round">
                    {night ? (
                      <>
                        <path d="M -9.2 35.8 Q -6.2 34.8 -3.4 35.8" opacity="0.75" />
                        <path d="M 3.4 35.8 Q 6.2 34.8 9.2 35.8" opacity="0.75" />
                      </>
                    ) : d.lowMorale || d.freezing || d.starving || injured || d.criticalHealth || reaction === "bad" ? (
                      /* Worried / sad brows */
                      <>
                        <path d="M -9.8 36.2 Q -6.4 34.6 -3.2 33.4" />
                        <path d="M 3.2 33.4 Q 6.4 34.6 9.8 36.2" />
                      </>
                    ) : d.thriving || d.highMorale || reaction === "good" ? (
                      /* Cheerful lifted brows */
                      <>
                        <path d="M -9.5 34.8 Q -6.2 32.4 -3.2 34.4" />
                        <path d="M 3.2 34.4 Q 6.2 32.4 9.5 34.8" />
                      </>
                    ) : (
                      /* Calm neutral brows */
                      <>
                        <path d="M -9.2 35.2 Q -6.2 34.2 -3.4 35.2" />
                        <path d="M 3.4 35.2 Q 6.2 34.2 9.2 35.2" />
                      </>
                    )}
                  </g>

                  {/* Eyes */}
                  <g>
                    {night ? (
                      /* Peaceful closed eyes */
                      <g fill="none" stroke="#261e22" strokeWidth="1.7" strokeLinecap="round">
                        <path d="M -9.2 40.5 Q -6.2 43.4 -3.2 40.5" />
                        <path d="M 3.2 40.5 Q 6.2 43.4 9.2 40.5" />
                      </g>
                    ) : reaction === "bad" ? (
                      /* Brief wince */
                      <g fill="none" stroke="#261e22" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M -8.6 38.8 L -4.2 40.8 L -8.6 42.6" />
                        <path d="M 8.6 38.8 L 4.2 40.8 L 8.6 42.6" />
                      </g>
                    ) : reaction === "good" || (d.thriving && morale >= 82) ? (
                      /* Joyful smiling eye arcs */
                      <g fill="none" stroke="#261e22" strokeWidth="1.8" strokeLinecap="round">
                        <path d="M -9.2 41.2 Q -6.2 37.6 -3.2 41.2" />
                        <path d="M 3.2 41.2 Q 6.2 37.6 9.2 41.2" />
                      </g>
                    ) : (
                      /* Expressive open eyes */
                      <g>
                        {/* Under-eye tired shadows */}
                        {(d.tired || d.exhausted || d.criticalHealth) && (
                          <g fill="none" stroke="#786b82" strokeWidth="1.1" strokeLinecap="round" opacity="0.55">
                            <path d="M -8.6 44 Q -6.2 45.2 -3.8 44" />
                            <path d="M 3.8 44 Q 6.2 45.2 8.6 44" />
                          </g>
                        )}
                        <circle cx="-6.2" cy="40.6" r="2.4" fill="#1f1a1e" />
                        <circle cx="6.2" cy="40.6" r="2.4" fill="#1f1a1e" />
                        {/* Eye catchlights */}
                        <circle cx="-7" cy="39.7" r="0.85" fill="#ffffff" />
                        <circle cx="5.4" cy="39.7" r="0.85" fill="#ffffff" />
                        {/* Heavy drooping eyelids when tired/exhausted */}
                        {(d.tired || d.exhausted) && (
                          <g>
                            <rect
                              x="-9.2"
                              y="37.4"
                              width="6"
                              height={d.exhausted ? 3.5 : 2.6}
                              rx="1"
                              fill={skinBase}
                            />
                            <rect
                              x="3.2"
                              y="37.4"
                              width="6"
                              height={d.exhausted ? 3.5 : 2.6}
                              rx="1"
                              fill={skinBase}
                            />
                            <line
                              x1="-9"
                              y1={d.exhausted ? 40.9 : 40}
                              x2="-3.4"
                              y2={d.exhausted ? 40.9 : 40}
                              stroke="#261e22"
                              strokeWidth="1.3"
                              strokeLinecap="round"
                            />
                            <line
                              x1="3.4"
                              y1={d.exhausted ? 40.9 : 40}
                              x2="9"
                              y2={d.exhausted ? 40.9 : 40}
                              stroke="#261e22"
                              strokeWidth="1.3"
                              strokeLinecap="round"
                            />
                          </g>
                        )}
                      </g>
                    )}
                  </g>

                  {/* Mouth */}
                  <g>
                    {night ? (
                      d.freezing ? (
                        <path
                          d="M -4.2 50 Q -2.2 48.8 0 50 Q 2.2 51.2 4.2 50"
                          fill="none"
                          stroke="#593535"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                        />
                      ) : (
                        <path
                          d="M -3 49.6 Q 0 51.2 3 49.6"
                          fill="none"
                          stroke="#593535"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      )
                    ) : reaction === "bad" ? (
                      <path
                        d="M -4.6 50.8 Q -2.2 48.6 0 50.6 Q 2.2 52.2 4.6 49.6"
                        fill="none"
                        stroke="#593535"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    ) : reaction === "good" || d.thriving ? (
                      <g>
                        <path
                          d="M -5.4 48.4 Q 0 54.4 5.4 48.4 Z"
                          fill="#7d3339"
                          stroke="#4d2024"
                          strokeWidth="1"
                          strokeLinejoin="round"
                        />
                        <path d="M -3.6 49.1 L 3.6 49.1" stroke="#fff7f2" strokeWidth="1.2" strokeLinecap="round" />
                      </g>
                    ) : d.freezing ? (
                      /* Chattering mouth */
                      <path
                        d="M -5 50.2 Q -3.3 48.6 -1.7 50.2 Q 0 51.8 1.7 50.2 Q 3.3 48.6 5 50.2"
                        fill="none"
                        stroke="#4c3948"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    ) : d.exhausted ? (
                      /* Yawn */
                      <g transform="translate(0, 50.2)">
                        <ellipse className="chr-yawn" cx="0" cy="0" rx="3.1" ry="3.8" fill="#6b3238" stroke="#421e22" strokeWidth="0.9" />
                      </g>
                    ) : d.lowMorale || d.criticalHealth || injured || d.starving ? (
                      /* Sad frown */
                      <path
                        d="M -4.8 51.6 Q 0 47.6 4.8 51.6"
                        fill="none"
                        stroke="#593535"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    ) : d.cold || d.hungry || d.tired ? (
                      /* Slight worried mouth */
                      <path
                        d="M -4 50.4 Q 0 49.1 4 50.4"
                        fill="none"
                        stroke="#593535"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    ) : morale >= 55 ? (
                      /* Warm smile */
                      <path
                        d="M -4.8 48.8 Q 0 52.8 4.8 48.8"
                        fill="none"
                        stroke="#593535"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                      />
                    ) : (
                      /* Gentle neutral */
                      <path
                        d="M -3.8 49.6 Q 0 51.2 3.8 49.6"
                        fill="none"
                        stroke="#593535"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    )}
                  </g>

                  {/* Sweat drop on temple when low health or injured */}
                  {showSweat && (
                    <g transform="translate(12.2, 33.5)">
                      <path
                        className="chr-sweat-drop"
                        d="M 0 -3.4 Q 2.6 0.4 2.2 2.2 A 2.2 2.2 0 1 1 -2.2 2.2 Q -2.6 0.4 0 -3.4 Z"
                        fill="#7cc9ff"
                        stroke="#3a7ab8"
                        strokeWidth="0.7"
                      />
                    </g>
                  )}

                  {/* Cold breath puff */}
                  {showBreath && (
                    <g transform="translate(8, 49.5)">
                      <g className="chr-breath-puff">
                        <circle cx="3" cy="0" r="2.6" fill="#e6f4ff" opacity="0.78" />
                        <circle cx="7.2" cy="-1.2" r="3.4" fill="#d9efff" opacity="0.65" />
                        <circle cx="10.8" cy="-0.2" r="2.2" fill="#e6f4ff" opacity="0.55" />
                      </g>
                    </g>
                  )}
                </g>
              </g>
            </g>
          </g>

          {/* Sleeping Zzz */}
          {night && (
            <g
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fontWeight="700"
              fill="#d6e2ff"
            >
              <g transform="translate(13, 29)">
                <text className="chr-zzz-item" style={{ animationDelay: "0s" }} fontSize="9.5">
                  z
                </text>
              </g>
              <g transform="translate(19, 21)">
                <text className="chr-zzz-item" style={{ animationDelay: "0.85s" }} fontSize="11.5">
                  z
                </text>
              </g>
              <g transform="translate(25, 13)">
                <text className="chr-zzz-item" style={{ animationDelay: "1.7s" }} fontSize="13.5">
                  Z
                </text>
              </g>
            </g>
          )}

          {/* Happy sparkles when thriving */}
          {d.thriving && !reaction && (
            <g>
              <g transform="translate(-25, 26)">
                <path
                  className="chr-sparkle"
                  style={{ animationDelay: "0s" }}
                  d="M0,-4.5 L1.2,-1.2 L4.5,0 L1.2,1.2 L0,4.5 L-1.2,1.2 L-4.5,0 L-1.2,-1.2 Z"
                  fill="#f8d463"
                />
              </g>
              <g transform="translate(26, 22)">
                <path
                  className="chr-sparkle"
                  style={{ animationDelay: "0.8s" }}
                  d="M0,-3.8 L1,-1 L3.8,0 L1,1 L0,3.8 L-1,1 L-3.8,0 L-1,-1 Z"
                  fill="#7ee2c6"
                />
              </g>
              <g transform="translate(22, 46)">
                <path
                  className="chr-sparkle"
                  style={{ animationDelay: "1.4s" }}
                  d="M0,-2.8 L0.8,-0.8 L2.8,0 L0.8,0.8 L0,2.8 L-0.8,0.8 L-2.8,0 L-0.8,-0.8 Z"
                  fill="#f8d463"
                />
              </g>
            </g>
          )}
        </g>

        {/* Weather Particles Layer (clipped cleanly to viewBox) */}
        <g clipPath={`url(#${weatherClipId})`}>
          {weatherFx === "rain" && (
            <g className="chr-weather-fx" stroke="#8ec5ff" strokeWidth="1.4" strokeLinecap="round">
              {RAIN_STREAKS.map((r, i) => (
                <line
                  key={i}
                  className="chr-rain"
                  x1={r.x}
                  y1={r.y}
                  x2={r.x - 2.4}
                  y2={r.y + r.len}
                  style={{ animationDuration: `${r.dur}s`, animationDelay: `${r.delay}s` }}
                />
              ))}
            </g>
          )}

          {(weatherFx === "snow" || weatherFx === "snow-heavy") && (
            <g className="chr-weather-fx" fill="#eef6ff">
              {(weatherFx === "snow-heavy"
                ? [...SNOW_FLAKES, ...SNOW_EXTRA]
                : SNOW_FLAKES
              ).map((f, i) => (
                <circle
                  key={i}
                  className="chr-snow"
                  cx={f.x}
                  cy={f.y}
                  r={f.r}
                  style={{ animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` }}
                />
              ))}
            </g>
          )}

          {weatherFx === "blizzard" && (
            <g className="chr-weather-fx">
              {BLIZZARD_FLAKES.map((f, i) => (
                <g
                  key={i}
                  className="chr-bliz"
                  style={{ animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` }}
                >
                  <line
                    x1={f.x - 5}
                    y1={f.y - 3}
                    x2={f.x + 2}
                    y2={f.y + 1.5}
                    stroke="#d9efff"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    opacity="0.7"
                  />
                  <circle cx={f.x + 2} cy={f.y + 1.5} r={f.r} fill="#ffffff" />
                </g>
              ))}
            </g>
          )}
        </g>

        {/* Brief Reaction Flash Overlay */}
        {reaction && (
          <g key={reaction} transform="translate(114, 26)">
            <g className="chr-react-badge">
              {reaction === "good" ? (
                /* Thumbs-up + golden spark flash */
                <g>
                  <circle cx="0" cy="0" r="14" fill="rgba(22, 48, 42, 0.9)" stroke="#6ee7b7" strokeWidth="1.8" />
                  {/* Radiating spark ticks */}
                  <g stroke="#f8d463" strokeWidth="1.6" strokeLinecap="round">
                    <line x1="0" y1="-18.5" x2="0" y2="-15.5" />
                    <line x1="14" y1="-12" x2="11.5" y2="-10" />
                    <line x1="-14" y1="-12" x2="-11.5" y2="-10" />
                    <line x1="17" y1="2" x2="14.2" y2="1.5" />
                  </g>
                  {/* Stylized thumbs-up */}
                  <rect x="-7.5" y="-1" width="4" height="8.5" rx="1.2" fill="#5ec7b3" />
                  <path
                    d="M -2.5 -0.5 L 0 -6.8 Q 1.2 -8.2 2.6 -7.2 Q 3.6 -6.2 2.8 -3 L 2.2 -1.2 L 6.2 -1.2 Q 7.8 -1.2 7.5 0.6 L 6.6 5.8 Q 6.2 7.5 4.4 7.5 L -2.5 7.5 Z"
                    fill="#f8d463"
                    stroke="#7a5812"
                    strokeWidth="0.9"
                    strokeLinejoin="round"
                  />
                </g>
              ) : (
                /* Bad reaction: sweat drop + alert stress ticks */
                <g>
                  <circle cx="0" cy="0" r="14" fill="rgba(48, 22, 26, 0.9)" stroke="#ff7a72" strokeWidth="1.8" />
                  <g stroke="#ff9b93" strokeWidth="1.6" strokeLinecap="round">
                    <line x1="-14" y1="-11" x2="-11" y2="-8.5" />
                    <line x1="14" y1="-11" x2="11" y2="-8.5" />
                  </g>
                  <path
                    d="M 0 -8.2 Q 6.4 -0.4 5.5 3.6 A 5.5 5.5 0 1 1 -5.5 3.6 Q -6.4 -0.4 0 -8.2 Z"
                    fill="#7cc9ff"
                    stroke="#2b6cb0"
                    strokeWidth="1.1"
                  />
                  <path d="M -2 2.2 Q -2.2 4.6 -0.2 5.4" fill="none" stroke="#e6f5ff" strokeWidth="1.2" strokeLinecap="round" />
                </g>
              )}
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}

export default Character;
