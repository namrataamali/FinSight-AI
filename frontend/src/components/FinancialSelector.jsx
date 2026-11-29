import { useState } from "react";
import {
  UserRound,
  CalendarDays,
  Search,
  Check,
} from "lucide-react";

import "./FinancialSelector.css";

const monthNames = [
  "Jan", "Feb", "Mar", "Apr",
  "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec",
];

export default function FinancialSelector({
  users = [],
  months = [],
  userId,
  month,
  onUserChange,
  onMonthChange,
  loadingUsers,
  loadingMonths,
}) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const years = [...new Set(
    months.map(m => m.slice(0, 4))
  )].sort().reverse();

  const year = month?.slice(0, 4) || years[0] || "";

  const filteredUsers = users.filter(user =>
    user.toLowerCase().includes(search.toLowerCase())
  );

  function changeYear(value) {
    const available = months
      .filter(m => m.startsWith(value + "-"))
      .sort().reverse();

    if (available.length) {
      onMonthChange({ target: { value: available[0] } });
    }
  }

  return (
    <section className="fs-selector">

      <div className="fs-selector-profile">
        <div className="fs-selector-avatar">
          <UserRound size={30} strokeWidth={1.4} />
        </div>

        <div className="fs-selector-profile-content">
          <span className="fs-selector-label">
            Financial profile
          </span>

          <button
            type="button"
            className="fs-profile-trigger"
            disabled={loadingUsers}
            aria-expanded={open}
            onClick={() => {
              setOpen(!open);
              setSearch("");
            }}
          >
            Profile {userId || "—"}
            <span>⌄</span>
          </button>

          {open && (
            <div className="fs-profile-menu">
              <div className="fs-profile-search">
                <Search size={16} />
                <input
                  autoFocus
                  placeholder="Search profile..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Escape") setOpen(false);
                  }}
                />
              </div>

              <div className="fs-profile-list">
                {filteredUsers.map(user => (
                  <button
                    type="button"
                    key={user}
                    className={user === userId ? "active" : ""}
                    onClick={() => {
                      setOpen(false);
                      if (user !== userId) {
                        onUserChange({
                          target: { value: user }
                        });
                      }
                    }}
                  >
                    Profile {user}
                    {user === userId && <Check size={15} />}
                  </button>
                ))}

                {!filteredUsers.length && (
                  <p>No matching profiles</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="fs-selector-timeline">
        <div className="fs-timeline-heading">
          <span>
            <CalendarDays size={17} />
            Explore your timeline
          </span>

          <select
            aria-label="Financial year"
            value={year}
            disabled={loadingMonths || !years.length}
            onChange={e => changeYear(e.target.value)}
          >
            {!years.length && <option value="">Year</option>}
            {years.map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>

        <div className="fs-month-grid">
          {monthNames.map((name, index) => {
            const value =
              `${year}-${String(index + 1).padStart(2, "0")}`;

            const available = months.includes(value);

            return (
              <button
                type="button"
                key={name}
                disabled={!available || loadingMonths}
                className={month === value ? "active" : ""}
                aria-pressed={month === value}
                aria-label={`${name} ${year}`}
                onClick={() => {
                  if (month !== value) {
                    onMonthChange({ target: { value } });
                  }
                }}
              >
                {name}
                <i />
              </button>
            );
          })}
        </div>
      </div>

    </section>
  );
}