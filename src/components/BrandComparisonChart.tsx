"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface BrandChartDatum {
  brand: string;
  fullName: string;
  value: number;
  fill: string;
}

interface BrandComparisonChartProps {
  data: BrandChartDatum[];
  metricLabel: string;
  domain: [number, number];
}

export default function BrandComparisonChart({ data, metricLabel, domain }: BrandComparisonChartProps) {
  if (data.length === 0) return null;

  return (
    <div className="h-[260px] w-full sm:h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="rgba(10,10,10,0.08)" />
          <XAxis
            dataKey="brand"
            tickLine={false}
            axisLine={false}
            interval={0}
            tick={{ fontSize: 10, fill: "#716d66" }}
            dy={8}
          />
          <YAxis
            domain={domain}
            tickLine={false}
            axisLine={false}
            width={42}
            tick={{ fontSize: 10, fill: "#716d66" }}
          />
          <Tooltip
            cursor={{ fill: "rgba(10,10,10,0.035)" }}
            contentStyle={{
              borderRadius: 14,
              border: "1px solid rgba(10,10,10,0.1)",
              boxShadow: "0 18px 40px -24px rgba(10,10,10,0.35)",
              fontSize: 12,
              background: "#ffffff",
            }}
            labelStyle={{ color: "#0a0a0a", fontWeight: 600, marginBottom: 2 }}
            itemStyle={{ color: "#4c3df5" }}
          />
          <Bar dataKey="value" name={metricLabel} radius={[8, 8, 2, 2]} maxBarSize={38}>
            {data.map((entry) => (
              <Cell key={entry.fullName} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
