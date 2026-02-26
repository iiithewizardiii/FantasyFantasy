import type { ShPlayerBuilding, ShBuildingType, ShPlayerDefense, ShDefenseType, ShSiege } from "@shared/schema";

interface CastleMapProps {
  buildings: ShPlayerBuilding[];
  buildingTypes: ShBuildingType[];
  defenses: ShPlayerDefense[];
  defenseTypes: ShDefenseType[];
  castleTier: number;
  castleTierName: string;
  activeSiege: ShSiege | null;
}

const BUILDING_INFO: Record<string, { slot: number; icon: string; bg: string; border: string }> = {
  "great-hall":   { slot: 0, icon: "🏛", bg: "#3b0764", border: "#7c3aed" },
  "barracks":     { slot: 1, icon: "⚔️", bg: "#450a0a", border: "#dc2626" },
  "watchtower":   { slot: 2, icon: "🗼", bg: "#1e293b", border: "#475569" },
  "arcane-tower": { slot: 3, icon: "🔮", bg: "#172554", border: "#3b82f6" },
  "smithy":       { slot: 4, icon: "🔨", bg: "#431407", border: "#f97316" },
  "quarry":       { slot: 5, icon: "⛏️", bg: "#14532d", border: "#22c55e" },
  "lumber-mill":  { slot: 6, icon: "🪵", bg: "#14532d", border: "#22c55e" },
  "iron-mine":    { slot: 7, icon: "⚒️", bg: "#14532d", border: "#22c55e" },
  "herb-garden":  { slot: 8, icon: "🌿", bg: "#14532d", border: "#22c55e" },
  "sawmill":      { slot: 9, icon: "🪚", bg: "#431407", border: "#f97316" },
};

const SLOT_POS = [
  { x: 146, y: 155 },
  { x: 278, y: 155 },
  { x: 410, y: 155 },
  { x: 542, y: 155 },
  { x: 674, y: 155 },
  { x: 146, y: 425 },
  { x: 278, y: 425 },
  { x: 410, y: 425 },
  { x: 542, y: 425 },
  { x: 674, y: 425 },
];

const DEF_SLOTS: Record<string, Array<{ x: number; y: number }>> = {
  north: [{ x: 220, y: 44 }, { x: 410, y: 44 }, { x: 600, y: 44 }],
  south: [{ x: 220, y: 536 }, { x: 410, y: 536 }, { x: 600, y: 536 }],
  west:  [{ x: 44, y: 195 }, { x: 44, y: 290 }, { x: 44, y: 385 }],
  east:  [{ x: 776, y: 195 }, { x: 776, y: 290 }, { x: 776, y: 385 }],
};

const KEEP_CX = 410;
const KEEP_CY = 290;

function polygon(cx: number, cy: number, r: number, sides: number, rotate = 0): string {
  return Array.from({ length: sides }, (_, i) => {
    const a = rotate + (i * 2 * Math.PI) / sides - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
}

function Keep({ tier, tierName, siegeActive }: { tier: number; tierName: string; siegeActive: boolean }) {
  const r = [0, 38, 50, 62, 74][Math.min(tier, 4)];
  const sides = tier >= 3 ? 8 : tier >= 2 ? 6 : 4;
  const pts = polygon(KEEP_CX, KEEP_CY, r, sides, tier === 1 ? Math.PI / 4 : 0);
  const towerR = tier >= 4 ? 16 : tier >= 3 ? 12 : 0;
  const towerDist = r + towerR - 2;
  const glowId = `keep-glow`;

  return (
    <g>
      <defs>
        <filter id={glowId} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={siegeActive ? "8" : "4"} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {tier >= 3 && [0, 1, 2, 3].map(i => {
        const a = (i * Math.PI / 2) - Math.PI / 4;
        const tx = KEEP_CX + towerDist * Math.cos(a);
        const ty = KEEP_CY + towerDist * Math.sin(a);
        return <circle key={i} cx={tx} cy={ty} r={towerR} fill="#4c1d95" stroke="#8b5cf6" strokeWidth="1.5" />;
      })}
      <polygon
        points={pts}
        fill={siegeActive ? "#7f1d1d" : "#3b0764"}
        stroke={siegeActive ? "#ef4444" : "#8b5cf6"}
        strokeWidth="2"
        filter={`url(#${glowId})`}
        className={siegeActive ? "animate-pulse" : ""}
      />
      <line x1={KEEP_CX} y1={KEEP_CY - r - 16} x2={KEEP_CX} y2={KEEP_CY - r + 2} stroke="#d4a217" strokeWidth="1.5" />
      <polygon
        points={`${KEEP_CX},${KEEP_CY - r - 15} ${KEEP_CX + 11},${KEEP_CY - r - 8} ${KEEP_CX},${KEEP_CY - r - 1}`}
        fill={siegeActive ? "#ef4444" : "#a855f7"}
      />
      <text x={KEEP_CX} y={KEEP_CY + 5} textAnchor="middle" fill="white" fontSize="10" fontWeight="bold" opacity="0.9">
        {tierName}
      </text>
      <text x={KEEP_CX} y={KEEP_CY + 17} textAnchor="middle" fill="#c4b5fd" fontSize="8">
        Tier {tier}
      </text>
    </g>
  );
}

function BuildingSlot({
  buildingType,
  playerBuilding,
  pos,
}: {
  buildingType: ShBuildingType;
  playerBuilding: ShPlayerBuilding | undefined;
  pos: { x: number; y: number };
}) {
  const info = BUILDING_INFO[buildingType.slug];
  const { x, y } = pos;
  const W = 88, H = 66;

  if (!playerBuilding) {
    return (
      <g opacity="0.45">
        <rect x={x - W / 2} y={y - H / 2} width={W} height={H} rx="6" fill="#1c1917" stroke="#44403c" strokeDasharray="4,3" strokeWidth="1" />
        <text x={x} y={y - 8} textAnchor="middle" fontSize="18" opacity="0.3">+</text>
        <text x={x} y={y + 10} textAnchor="middle" fontSize="8" fill="#78716c">
          {buildingType.name}
        </text>
        <title>{buildingType.name} — Not built</title>
      </g>
    );
  }

  const isConstructing = playerBuilding.isConstructing;

  return (
    <g>
      <rect
        x={x - W / 2} y={y - H / 2} width={W} height={H} rx="6"
        fill={info?.bg ?? "#1c1917"}
        stroke={isConstructing ? "#fbbf24" : (info?.border ?? "#44403c")}
        strokeWidth={isConstructing ? "1.5" : "1"}
        strokeDasharray={isConstructing ? "5,3" : undefined}
        className={isConstructing ? "animate-pulse" : undefined}
      />
      <text x={x} y={y - 9} textAnchor="middle" fontSize="20">{info?.icon ?? "🏗"}</text>
      <text x={x} y={y + 8} textAnchor="middle" fontSize="8" fill="white" fontWeight="600">
        {buildingType.name}
      </text>
      <text x={x} y={y + 19} textAnchor="middle" fontSize="8" fill="rgba(255,255,255,0.6)">
        {isConstructing ? "Building..." : `Level ${playerBuilding.level}`}
      </text>
      <title>
        {buildingType.name}
        {isConstructing ? " — Under Construction" : ` — Level ${playerBuilding.level}`}
      </title>
    </g>
  );
}

function DefenseSlot({
  defenseType,
  defense,
  pos,
  isHorizontal,
}: {
  defenseType: ShDefenseType;
  defense: ShPlayerDefense | undefined;
  pos: { x: number; y: number };
  isHorizontal: boolean;
}) {
  const { x, y } = pos;
  const W = isHorizontal ? 56 : 44;
  const H = isHorizontal ? 36 : 46;
  const catColor: Record<string, string> = {
    passive: "#334155",
    manned: "#1e3a5f",
    consumable: "#78350f",
  };
  const catIcon: Record<string, string> = {
    passive: "🛡️",
    manned: "🏹",
    consumable: "🔥",
  };
  const catBorder: Record<string, string> = {
    passive: "#64748b",
    manned: "#3b82f6",
    consumable: "#f59e0b",
  };

  if (!defense) {
    return (
      <g opacity="0.35">
        <rect x={x - W / 2} y={y - H / 2} width={W} height={H} rx="4"
          fill="none" stroke="#44403c" strokeDasharray="3,2" strokeWidth="1" />
        <title>{defenseType.name} — Not placed</title>
      </g>
    );
  }

  const cat = defenseType.category;
  const hpPct = Math.max(0, Math.min(100, defense.currentHp));
  const hpColor = hpPct > 60 ? "#22c55e" : hpPct > 30 ? "#f59e0b" : "#ef4444";

  return (
    <g>
      <rect x={x - W / 2} y={y - H / 2} width={W} height={H} rx="4"
        fill={catColor[cat] ?? "#334155"}
        stroke={catBorder[cat] ?? "#64748b"}
        strokeWidth="1.5"
      />
      <text x={x} y={y - (isHorizontal ? 3 : 5)} textAnchor="middle" fontSize={isHorizontal ? "14" : "16"}>
        {catIcon[cat] ?? "🛡️"}
      </text>
      {isHorizontal && (
        <text x={x} y={y + 11} textAnchor="middle" fontSize="7" fill="white">
          {defenseType.name.split(" ").slice(-1)[0]}
        </text>
      )}
      {!isHorizontal && (
        <>
          <text x={x} y={y + 10} textAnchor="middle" fontSize="7" fill="white">
            {defenseType.name.split(" ")[0]}
          </text>
          <rect x={x - 14} y={y + 15} width={28} height={4} rx="2" fill="#1c1917" />
          <rect x={x - 14} y={y + 15} width={Math.max(2, 28 * hpPct / 100)} height={4} rx="2" fill={hpColor} />
        </>
      )}
      {isHorizontal && (
        <>
          <rect x={x - 20} y={y + 14} width={40} height={3} rx="1.5" fill="#1c1917" />
          <rect x={x - 20} y={y + 14} width={Math.max(2, 40 * hpPct / 100)} height={3} rx="1.5" fill={hpColor} />
        </>
      )}
      <title>{defenseType.name} — HP: {defense.currentHp}%</title>
    </g>
  );
}

function SiegeLayer({ siege }: { siege: ShSiege }) {
  const isWarning = siege.status === "warning";
  const isActive = siege.status === "active";

  const enemies = [
    { x: 330, yStart: 650, yEnd: 510, delay: "0s" },
    { x: 390, yStart: 660, yEnd: 515, delay: "0.3s" },
    { x: 450, yStart: 650, yEnd: 505, delay: "0.6s" },
    { x: 355, yStart: 655, yEnd: 520, delay: "0.9s" },
    { x: 465, yStart: 645, yEnd: 508, delay: "1.2s" },
  ];

  const projectiles = [
    { x: 220, y: 70, delay: "0.5s" },
    { x: 410, y: 70, delay: "1.2s" },
    { x: 600, y: 70, delay: "2.1s" },
  ];

  return (
    <g>
      <style>{`
        @keyframes enemyMarch {
          0%   { transform: translateY(0px); opacity: 1; }
          85%  { transform: translateY(-140px); opacity: 1; }
          100% { transform: translateY(-140px); opacity: 0; }
        }
        @keyframes projectileFly {
          0%   { transform: translateY(0px); opacity: 1; }
          80%  { transform: translateY(120px); opacity: 0.6; }
          100% { transform: translateY(140px); opacity: 0; }
        }
        @keyframes wallPulse {
          0%, 100% { opacity: 0.15; }
          50%       { opacity: 0.45; }
        }
        @keyframes outcomeFade {
          0%   { opacity: 1; }
          70%  { opacity: 1; }
          100% { opacity: 0; }
        }
      `}</style>

      {/* Red wall overlays — warning + active */}
      {(isWarning || isActive) && (
        <rect
          x="15" y="15" width="790" height="550"
          fill="none"
          stroke="#ef4444"
          strokeWidth="8"
          rx="8"
          style={{ animation: "wallPulse 1.5s ease-in-out infinite" }}
        />
      )}

      {/* Warning badge */}
      {isWarning && (
        <g>
          <rect x="290" y="246" width="240" height="48" rx="8" fill="#7f1d1d" stroke="#ef4444" strokeWidth="2" opacity="0.95" />
          <text x="410" y="267" textAnchor="middle" fill="#fca5a5" fontSize="11" fontWeight="bold">⚠ SIEGE INCOMING</text>
          <text x="410" y="284" textAnchor="middle" fill="#fca5a5" fontSize="9" opacity="0.8">Prepare your defenses!</text>
        </g>
      )}

      {/* Active siege — enemy march from south */}
      {isActive && enemies.map((e, i) => (
        <g key={i} style={{ animationName: "enemyMarch", animationDuration: "3s", animationDelay: e.delay, animationIterationCount: "infinite", animationTimingFunction: "linear" }}>
          <circle cx={e.x} cy={e.yStart} r="10" fill="#7f1d1d" stroke="#ef4444" strokeWidth="1.5" opacity="0.9" />
          <text x={e.x} y={e.yStart + 4} textAnchor="middle" fontSize="10">💀</text>
        </g>
      ))}

      {/* Active siege — projectile return fire from north wall defenses */}
      {isActive && projectiles.map((p, i) => (
        <g key={i} style={{ animationName: "projectileFly", animationDuration: "1.8s", animationDelay: p.delay, animationIterationCount: "infinite", animationTimingFunction: "ease-in" }}>
          <circle cx={p.x} cy={p.y} r="3" fill="#fbbf24" opacity="0.9" />
        </g>
      ))}

      {/* Active battle label */}
      {isActive && (
        <g>
          <rect x="278" y="248" width="264" height="44" rx="8" fill="#7f1d1d" stroke="#ef4444" strokeWidth="2" opacity="0.97" />
          <text x="410" y="267" textAnchor="middle" fill="#fca5a5" fontSize="12" fontWeight="bold">⚔ UNDER SIEGE!</text>
          <text x="410" y="283" textAnchor="middle" fill="#fca5a5" fontSize="9" opacity="0.8">
            Siege Level {siege.siegeLevel}
          </text>
        </g>
      )}

      {/* Outcome overlay for just-resolved siege */}
      {siege.status === "resolved" && siege.outcome && (() => {
        const outcomes: Record<string, { icon: string; color: string; label: string }> = {
          flawless:      { icon: "⭐", color: "#854d0e", label: "Flawless Victory!" },
          victory:       { icon: "🛡", color: "#14532d", label: "Victory!" },
          pyrrhic:       { icon: "⚠️", color: "#78350f", label: "Pyrrhic Victory" },
          defeat:        { icon: "💔", color: "#7f1d1d", label: "Defeat" },
          catastrophic:  { icon: "💀", color: "#450a0a", label: "Catastrophic Defeat" },
        };
        const o = outcomes[siege.outcome] ?? outcomes.defeat;
        return (
          <g style={{ animation: "outcomeFade 5s ease-in-out forwards" }}>
            <rect x="0" y="0" width="820" height="580" fill="black" opacity="0.5" />
            <rect x="280" y="232" width="260" height="116" rx="12" fill={o.color} stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
            <text x="410" y="280" textAnchor="middle" fontSize="36">{o.icon}</text>
            <text x="410" y="308" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">{o.label}</text>
            <text x="410" y="327" textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize="9">Siege Level {siege.siegeLevel}</text>
          </g>
        );
      })()}
    </g>
  );
}

export function CastleMap({
  buildings,
  buildingTypes,
  defenses,
  defenseTypes,
  castleTier,
  castleTierName,
  activeSiege,
}: CastleMapProps) {
  const playerBuildingByTypeId = new Map(buildings.map(b => [b.buildingTypeId, b]));
  const isSiegeActive = activeSiege?.status === "active";
  const isSiegeWarning = activeSiege?.status === "warning";
  const anySiege = isSiegeActive || isSiegeWarning;

  const defensesByPosition: Record<string, ShPlayerDefense[]> = { north: [], south: [], east: [], west: [] };
  defenses.forEach(d => {
    const pos = d.position as string;
    if (defensesByPosition[pos]) defensesByPosition[pos].push(d);
  });

  const defenseTypeMap = new Map(defenseTypes.map(dt => [dt.id, dt]));

  const WALL_OUTER = "#1c1917";
  const WALL_INNER = "#292524";
  const COURTYARD_FILL = "#211e1c";
  const BATTLEMENT = "#44403c";

  function renderWallDefenses(position: string, isHorizontal: boolean) {
    const slots = DEF_SLOTS[position] ?? [];
    const placedDefenses = defensesByPosition[position] ?? [];
    return slots.map((slot, i) => {
      const placed = placedDefenses[i];
      const dt = placed ? defenseTypeMap.get(placed.defenseTypeId) : defenseTypes[0];
      if (!dt) return null;
      return (
        <DefenseSlot
          key={`${position}-${i}`}
          defenseType={dt}
          defense={placed}
          pos={slot}
          isHorizontal={isHorizontal}
        />
      );
    });
  }

  return (
    <div className="w-full rounded-xl overflow-hidden border border-stone-700 bg-stone-950 shadow-2xl">
      <svg
        viewBox="0 0 820 580"
        width="100%"
        style={{ display: "block", maxHeight: "620px" }}
        aria-label="Castle Map"
      >
        {/* === CASTLE BODY === */}
        {/* Outer walls fill */}
        <rect x="10" y="10" width="800" height="560" rx="8" ry="8" fill={WALL_OUTER} stroke="#57534e" strokeWidth="2" />

        {/* Corner battlement towers */}
        {([
          [10, 10], [760, 10], [10, 510], [760, 510]
        ] as [number, number][]).map(([tx, ty], i) => (
          <rect key={i} x={tx} y={ty} width="50" height="60" rx="4" fill={BATTLEMENT} stroke="#78716c" strokeWidth="1.5" />
        ))}

        {/* Battlement crenellations — N wall top */}
        {[60, 100, 140, 180, 220, 260, 300, 340, 380, 420, 460, 500, 540, 580, 620, 660, 700].map((bx, i) => (
          <rect key={`nbt-${i}`} x={bx} y={10} width={22} height={18} rx="2" fill={BATTLEMENT} />
        ))}
        {/* S wall */}
        {[60, 100, 140, 180, 220, 260, 300, 340, 380, 420, 460, 500, 540, 580, 620, 660, 700].map((bx, i) => (
          <rect key={`sbt-${i}`} x={bx} y={552} width={22} height={18} rx="2" fill={BATTLEMENT} />
        ))}
        {/* W wall */}
        {[80, 130, 180, 230, 280, 330, 380, 430, 480].map((by, i) => (
          <rect key={`wbt-${i}`} x={10} y={by} width={18} height={22} rx="2" fill={BATTLEMENT} />
        ))}
        {/* E wall */}
        {[80, 130, 180, 230, 280, 330, 380, 430, 480].map((by, i) => (
          <rect key={`ebt-${i}`} x={792} y={by} width={18} height={22} rx="2" fill={BATTLEMENT} />
        ))}

        {/* Wall direction labels */}
        <text x="410" y="26" textAnchor="middle" fill="#78716c" fontSize="9" fontWeight="bold" letterSpacing="3">NORTH</text>
        <text x="410" y="570" textAnchor="middle" fill="#78716c" fontSize="9" fontWeight="bold" letterSpacing="3">SOUTH</text>
        <text x="28" y="294" textAnchor="middle" fill="#78716c" fontSize="9" fontWeight="bold" transform="rotate(-90,28,294)" letterSpacing="3">WEST</text>
        <text x="792" y="294" textAnchor="middle" fill="#78716c" fontSize="9" fontWeight="bold" transform="rotate(90,792,294)" letterSpacing="3">EAST</text>

        {/* Courtyard */}
        <rect x="80" y="80" width="660" height="420" rx="4" fill={COURTYARD_FILL} stroke="#3c3532" strokeWidth="1" />

        {/* Inner courtyard road lines */}
        <line x1="80" y1="290" x2="740" y2="290" stroke="#3c3532" strokeWidth="1" strokeDasharray="8,6" opacity="0.4" />
        <line x1="410" y1="80" x2="410" y2="500" stroke="#3c3532" strokeWidth="1" strokeDasharray="8,6" opacity="0.4" />

        {/* Courtyard outer path ring */}
        <rect x="100" y="100" width="620" height="380" rx="6" fill="none" stroke="#3c3532" strokeWidth="1" strokeDasharray="6,8" opacity="0.3" />

        {/* === SIEGE WALL HIGHLIGHT === */}
        {anySiege && (
          <rect x="80" y="490" width="660" height="10" rx="2" fill="#ef4444" opacity="0.4">
            <animate attributeName="opacity" values="0.2;0.6;0.2" dur="1.5s" repeatCount="indefinite" />
          </rect>
        )}

        {/* === DEFENSE SLOTS === */}
        <g>
          {renderWallDefenses("north", true)}
          {renderWallDefenses("south", true)}
          {renderWallDefenses("west", false)}
          {renderWallDefenses("east", false)}
        </g>

        {/* === BUILDING SLOTS === */}
        {buildingTypes.map(bt => {
          const info = BUILDING_INFO[bt.slug];
          if (!info) return null;
          const pos = SLOT_POS[info.slot];
          if (!pos) return null;
          const playerBuilding = playerBuildingByTypeId.get(bt.id);
          return (
            <BuildingSlot
              key={bt.id}
              buildingType={bt}
              playerBuilding={playerBuilding}
              pos={pos}
            />
          );
        })}

        {/* === CENTRAL KEEP === */}
        <Keep tier={castleTier} tierName={castleTierName} siegeActive={isSiegeActive} />

        {/* === SIEGE LAYER === */}
        {activeSiege && <SiegeLayer siege={activeSiege} />}

        {/* === LEGEND === */}
        <g transform="translate(92, 500)">
          <rect x="0" y="0" width="280" height="22" rx="3" fill="rgba(0,0,0,0.4)" />
          <rect x="6" y="6" width="10" height="10" rx="2" fill="#3b0764" stroke="#7c3aed" strokeWidth="1" />
          <text x="20" y="15" fill="#a78bfa" fontSize="8">Support</text>
          <rect x="70" y="6" width="10" height="10" rx="2" fill="#450a0a" stroke="#dc2626" strokeWidth="1" />
          <text x="84" y="15" fill="#fca5a5" fontSize="8">Military</text>
          <rect x="138" y="6" width="10" height="10" rx="2" fill="#14532d" stroke="#22c55e" strokeWidth="1" />
          <text x="152" y="15" fill="#86efac" fontSize="8">Gathering</text>
          <rect x="208" y="6" width="10" height="10" rx="2" fill="#431407" stroke="#f97316" strokeWidth="1" />
          <text x="222" y="15" fill="#fdba74" fontSize="8">Refining</text>
        </g>
        <g transform="translate(450, 500)">
          <rect x="0" y="0" width="280" height="22" rx="3" fill="rgba(0,0,0,0.4)" />
          <rect x="6" y="6" width="10" height="10" rx="2" fill="#334155" stroke="#64748b" strokeWidth="1" />
          <text x="20" y="15" fill="#94a3b8" fontSize="8">Passive</text>
          <rect x="68" y="6" width="10" height="10" rx="2" fill="#1e3a5f" stroke="#3b82f6" strokeWidth="1" />
          <text x="82" y="15" fill="#93c5fd" fontSize="8">Manned</text>
          <rect x="138" y="6" width="10" height="10" rx="2" fill="#78350f" stroke="#f59e0b" strokeWidth="1" />
          <text x="152" y="15" fill="#fcd34d" fontSize="8">Consumable</text>
          <rect x="218" y="6" width="10" height="10" rx="2" fill="#1c1917" stroke="#44403c" strokeWidth="1" strokeDasharray="3,2" />
          <text x="232" y="15" fill="#78716c" fontSize="8">Empty</text>
        </g>
      </svg>
    </div>
  );
}
