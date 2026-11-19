import { useState } from "react"
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts"

const ACCENT = "#0A5DC2"
const MUTED = "#5B6576"
const DIVIDER = "#E4E8EE"

const shortDate = (value) =>
{
    const [y, m, d] = String(value).split("-").map(Number)
    const date = y && m && d ? new Date(y, m - 1, d) : new Date(value)
    return isNaN(date) ? String(value) : date.toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

const round = (n) => Math.round(n * 10) / 10

// group sessions by therapy (oldest first), skip anything that isn't a number
function groupByTherapy(sessions)
{
    const groups = new Map()

    for (const s of sessions)
    {
        const value = Number(s.therapy_metric_measurement)
        if (s.therapy_metric_measurement === null || s.therapy_metric_measurement === "" || isNaN(value)) continue

        const name = s.therapy?.therapy_name || "Unknown therapy"
        const unit = s.therapy?.therapy_metric_name || ""
        const key = `${name}|${unit}`

        if (!groups.has(key)) groups.set(key, { key, name, unit, points: [] })
        groups.get(key).points.push({ id: s.session_id, date: s.date, label: shortDate(s.date), value })
    }

    const list = [...groups.values()]
    list.forEach((g) => g.points.sort((a, b) => String(a.date).localeCompare(String(b.date))))
    return list.sort((a, b) => b.points.length - a.points.length)
}

function ChartTooltip({ active, payload, unit })
{
    if (!active || !payload?.length) return null
    const point = payload[0].payload

    return(
        <div className="progress-tooltip">
            <strong>{round(point.value)}{unit && ` ${unit}`}</strong>
            <span>{point.label}</span>
        </div>
    )
}

export function ProgressChart({ sessions })
{
    const therapies = groupByTherapy(sessions)
    const [selectedKey, setSelectedKey] = useState(therapies[0]?.key)

    if (therapies.length === 0) return null

    const current = therapies.find((t) => t.key === selectedKey) || therapies[0]
    const { points, unit } = current
    const first = points[0].value
    const latest = points[points.length - 1].value
    const change = latest - first
    const percent = first !== 0 ? Math.round((change / Math.abs(first)) * 100) : null
    const withUnit = (n) => `${round(n)}${unit ? ` ${unit}` : ""}`

    return(
        <div className="progress">
            {therapies.length > 1 ? (
                <label className="progress-picker">
                    <span>Therapy</span>
                    <select value={current.key} onChange={(e) => setSelectedKey(e.target.value)}>
                        {therapies.map((t) => (
                            <option key={t.key} value={t.key}>{t.name}{t.unit && ` (${t.unit})`}</option>
                        ))}
                    </select>
                </label>
            ) : (
                <p className="progress-therapy">{current.name}{unit && ` (${unit})`}</p>
            )}

            <div className="progress-stats">
                <div className="progress-stat">
                    <span>First session</span>
                    <strong>{withUnit(first)}</strong>
                </div>
                <div className="progress-stat">
                    <span>Latest</span>
                    <strong>{withUnit(latest)}</strong>
                </div>
                <div className="progress-stat">
                    <span>Change</span>
                    <strong className={change > 0 ? "progress-up" : change < 0 ? "progress-down" : ""}>
                        {points.length < 2 ? "-" : change === 0 ? "No change" : `${change > 0 ? "+" : ""}${percent !== null ? `${percent}%` : withUnit(change)}`}
                    </strong>
                </div>
            </div>

            {points.length < 2 ? (
                <p className="profile-hint">Add another {current.name} session to see a trend.</p>
            ) : (
                <div className="progress-chart" role="img" aria-label={`${current.name} across ${points.length} sessions, from ${withUnit(first)} to ${withUnit(latest)}`}>
                    <ResponsiveContainer width="100%" height={220}>
                        <AreaChart data={points} margin={{ top: 10, right: 12, bottom: 0, left: -12 }}>
                            <CartesianGrid stroke={DIVIDER} vertical={false}/>
                            <XAxis dataKey="id" tickFormatter={(id) => points.find((p) => p.id === id)?.label} tick={{ fill: MUTED, fontSize: 12 }} tickLine={false} axisLine={{ stroke: DIVIDER }} minTickGap={16}/>
                            <YAxis tick={{ fill: MUTED, fontSize: 12 }} tickLine={false} axisLine={false} width={48} domain={["auto", "auto"]}/>
                            <Tooltip content={<ChartTooltip unit={unit}/>} cursor={{ stroke: DIVIDER }}/>
                            <Area type="monotone" dataKey="value" stroke={ACCENT} strokeWidth={2} fill={ACCENT} fillOpacity={0.1} dot={{ r: 4, fill: ACCENT, stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive={false}/>
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}
        </div>
    )
}
