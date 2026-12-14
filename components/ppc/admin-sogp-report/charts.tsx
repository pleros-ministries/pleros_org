"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { AdminSogpReportCohort, AdminSogpReportSignupPoint } from "@/lib/admin-query";

import { STATUS_COLORS } from "./format";

export function WeeklyParticipationChart({ cohort }: { cohort: AdminSogpReportCohort }) {
  const data = cohort.weeklyParticipation.map((week) => ({
    name: `Week ${week.week}`,
    "Track completion %": Math.round(week.trackCompletionPercent),
    "Live class %": Math.round(week.liveClassAttendancePercent),
    "Prayer watch %": Math.round(week.prayerWatchParticipationPercent),
  }));
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#a1a1aa" />
          <YAxis tick={{ fontSize: 11 }} stroke="#a1a1aa" domain={[0, 100]} />
          <Tooltip contentStyle={{ fontSize: 12 }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="Track completion %" fill="#2563eb" radius={[3, 3, 0, 0]} />
          <Bar dataKey="Live class %" fill="#0ea5e9" radius={[3, 3, 0, 0]} />
          <Bar dataKey="Prayer watch %" fill="#22c55e" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Horizontal bars of average completion, one per named row (a cohort or a pastor). */
export function CompletionBarChart({
  rows,
  marginTop,
}: {
  rows: Array<{ name: string; averageCompletionPercent: number }>;
  marginTop: number;
}) {
  const data = rows.map((row) => ({
    name: row.name,
    "Average completion %": Math.round(row.averageCompletionPercent),
  }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: marginTop, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
        <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#a1a1aa" />
        <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} stroke="#a1a1aa" />
        <Tooltip contentStyle={{ fontSize: 12 }} />
        <Bar dataKey="Average completion %" fill="#2563eb" radius={[0, 3, 3, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CohortComparisonChart({ cohorts }: { cohorts: AdminSogpReportCohort[] }) {
  return (
    <div className="h-64 w-full">
      <CompletionBarChart
        rows={cohorts.map((cohort) => ({ name: cohort.title, averageCompletionPercent: cohort.averageCompletionPercent }))}
        marginTop={8}
      />
    </div>
  );
}

export function StatusBreakdownChart({ cohort }: { cohort: AdminSogpReportCohort }) {
  const data = Object.entries(cohort.statusBreakdown)
    .filter(([, value]) => value > 0)
    .map(([status, value]) => ({ name: status.replaceAll("_", " "), value, status }));
  if (!data.length) return <p className="text-xs text-zinc-500">No enrolments yet.</p>;
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
            {data.map((entry) => (
              <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? "#a1a1aa"} />
            ))}
          </Pie>
          <Tooltip contentStyle={{ fontSize: 12 }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SignupGrowthChart({ points }: { points: AdminSogpReportSignupPoint[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={points} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
        <XAxis dataKey="weekStart" tick={{ fontSize: 10 }} stroke="#a1a1aa" />
        <YAxis tick={{ fontSize: 11 }} stroke="#a1a1aa" allowDecimals={false} />
        <Tooltip contentStyle={{ fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Bar dataKey="signups" name="New sign-ups" fill="#2563eb" radius={[3, 3, 0, 0]} />
        <Line dataKey="cumulative" name="Total enrolled" stroke="#22c55e" strokeWidth={2} dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
