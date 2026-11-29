
import { useState, useId } from "react";
import { motion } from "motion/react";
import { Orbit, MousePointer2 } from "lucide-react";

const COLORS = [
  "#A78BFA",
  "#5EEAD4",
  "#60A5FA",
  "#FDBA74",
  "#F472B6",
  "#86EFAC",
  "#FDE68A",
  "#67E8F9",
  "#C4B5FD",
];

const formatMoney = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value ?? 0);

export default function MoneyOrbit({
  categories = [],
  totalExpenses = 0,
}) {
  const [selected, setSelected] = useState(null);
  const uid = useId().replace(/:/g, "");

  const activeCategory =
    categories.find(
      (item) => item.category === selected
    ) || categories[0];

  const maxAmount = Math.max(
    ...categories.map((item) => item.amount),
    1
  );

  const planets = categories.map((item, index) => {
    const angle =
      (index / categories.length) * Math.PI * 2
      - Math.PI / 2;

    return {
      ...item,
      x: 350 + Math.cos(angle) * 245,
      y: 250 + Math.sin(angle) * 175,
      radius: 30 * Math.sqrt(item.amount / maxAmount),
      color: COLORS[index % COLORS.length],
    };
  });

  return (
    <section className="money-orbit-panel">

      <div className="orbit-header">
        <div>
          <span className="section-kicker">
            <Orbit size={15} /> FINANCIAL VISUALIZATION
          </span>

          <h2>Your Spending Universe</h2>

          <p>
            Explore the categories shaping your
            recorded financial activity.
          </p>
        </div>

        <div className="orbit-interaction-hint">
          <MousePointer2 size={14} />
          SELECT A PLANET
        </div>
      </div>

      {categories.length === 0 ? (
        <div className="orbit-empty">
          No recorded expenses for this period.
        </div>
      ) : (
        <>
          <div className="orbit-visual">

            <svg
              viewBox="0 0 700 510"
              width="100%"
              aria-label="Interactive spending universe"
            >
              <defs>

                <radialGradient id={`${uid}-core`}>
                  <stop
                    offset="0%"
                    stopColor="#286D80"
                  />
                  <stop
                    offset="65%"
                    stopColor="#18304B"
                  />
                  <stop
                    offset="100%"
                    stopColor="#0A1021"
                  />
                </radialGradient>

                <radialGradient id={`${uid}-halo`}>
                  <stop
                    offset="0%"
                    stopColor="#5EEAD4"
                    stopOpacity="0.22"
                  />
                  <stop
                    offset="100%"
                    stopColor="#5EEAD4"
                    stopOpacity="0"
                  />
                </radialGradient>

                {planets.map((planet, index) => (
                  <radialGradient
                    key={planet.category}
                    id={`${uid}-planet-${index}`}
                    cx="30%"
                    cy="25%"
                    r="85%"
                  >
                    <stop
                      offset="0%"
                      stopColor="#FFFFFF"
                    />
                    <stop
                      offset="25%"
                      stopColor={planet.color}
                    />
                    <stop
                      offset="100%"
                      stopColor="#111827"
                    />
                  </radialGradient>
                ))}

              </defs>

              {/* Central atmospheric glow */}

              <circle
                cx="350"
                cy="250"
                r="160"
                fill={`url(#${uid}-halo)`}
              />

              {/* Decorative orbital paths */}

              {[105, 150, 195, 245].map(
                (radius, index) => (
                  <ellipse
                    key={radius}
                    cx="350"
                    cy="250"
                    rx={radius}
                    ry={radius * 175 / 245}
                    fill="none"
                    stroke="#7DD3FC"
                    strokeOpacity={0.12 + index * 0.025}
                    strokeDasharray="4 8"
                  />
                )
              )}

              {/* Central financial sphere */}

              <motion.g
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8 }}
              >
                <circle
                  cx="350"
                  cy="250"
                  r="88"
                  fill={`url(#${uid}-core)`}
                  stroke="#5EEAD4"
                  strokeOpacity="0.7"
                />

                <circle
                  cx="350"
                  cy="250"
                  r="99"
                  fill="none"
                  stroke="#5EEAD4"
                  strokeOpacity="0.18"
                />

                <text
                  x="350"
                  y="225"
                  textAnchor="middle"
                  fill="#A5C9D8"
                  fontSize="11"
                  letterSpacing="2"
                >
                  TOTAL EXPENSES
                </text>

                <text
                  x="350"
                  y="258"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="23"
                  fontWeight="700"
                >
                  {formatMoney(totalExpenses)}
                </text>

                <text
                  x="350"
                  y="282"
                  textAnchor="middle"
                  fill="#5EEAD4"
                  fontSize="10"
                  letterSpacing="2"
                >
                  RECORDED SPENDING
                </text>

              </motion.g>

              {/* Interactive spending planets */}

              {planets.map((planet, index) => {
                const isActive =
                  activeCategory?.category === planet.category;

                return (
                  <motion.g
                    key={planet.category}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{
                      delay: index * 0.08,
                      duration: 0.5,
                    }}
                    onClick={() =>
                      setSelected(planet.category)
                    }
                    onKeyDown={(event) => {
                      if (
                        event.key === "Enter" ||
                        event.key === " "
                      ) {
                        event.preventDefault();
                        setSelected(planet.category);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isActive}
                    aria-label={
                      `${planet.category}: ${
                        formatMoney(planet.amount)
                      }`
                    }
                    style={{ cursor: "pointer" }}
                  >

                    <title>
                      {planet.category}:{" "}
                      {formatMoney(planet.amount)}
                    </title>

                    <circle
                      cx={planet.x}
                      cy={planet.y}
                      r={Math.max(planet.radius + 12, 22)}
                      fill={planet.color}
                      opacity={isActive ? 0.18 : 0.06}
                    />

                    <circle
                      cx={planet.x}
                      cy={planet.y}
                      r={planet.radius + 5}
                      fill="none"
                      stroke={planet.color}
                      strokeOpacity={isActive ? 1 : 0.3}
                    />

                    <circle
                      cx={planet.x}
                      cy={planet.y}
                      r={planet.radius}
                      fill={`url(#${uid}-planet-${index})`}
                      stroke={planet.color}
                    />

                    <text
                      x={planet.x}
                      y={planet.y + planet.radius + 22}
                      textAnchor="middle"
                      fill="#E2E8F0"
                      fontSize="12"
                      fontWeight="600"
                    >
                      {planet.category}
                    </text>

                    <text
                      x={planet.x}
                      y={planet.y + planet.radius + 39}
                      textAnchor="middle"
                      fill={planet.color}
                      fontSize="11"
                    >
                      {planet.percentage}%
                    </text>

                  </motion.g>
                );
              })}

            </svg>
          </div>

          {/* Selected category information */}

          {activeCategory && (
            <motion.div
              key={activeCategory.category}
              className="orbit-selected-category"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div>
                <span className="section-kicker">
                  SELECTED CATEGORY
                </span>

                <h3>{activeCategory.category}</h3>
              </div>

              <div>
                <span>Recorded spending</span>

                <h3>
                  {formatMoney(activeCategory.amount)}
                </h3>
              </div>

              <div>
                <span>Share of expenses</span>

                <h3>
                  {activeCategory.percentage}%
                </h3>
              </div>
            </motion.div>
          )}

          {/* Accessible category selection */}

          <div className="orbit-category-list">
            {planets.map((planet) => (
              <button
                key={planet.category}
                type="button"
                className={
                  activeCategory?.category === planet.category
                    ? "orbit-category active"
                    : "orbit-category"
                }
                onClick={() =>
                  setSelected(planet.category)
                }
                aria-pressed={
                  activeCategory?.category === planet.category
                }
              >
                <span
                  className="category-dot"
                  style={{ background: planet.color }}
                />

                {planet.category}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
