import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { PieChart } from 'lucide-react';
import { OsProcess } from '../../types/os';
import { TOTAL_RAM_MB } from '../../data/initialOsData';

export type RamCategoryKey = 'system' | 'apps' | 'cache';

interface RamCategoryDatum {
  key: RamCategoryKey;
  label: string;
  sublabel: string;
  mb: number;
  color: string;
  dotClass: string;
  textClass: string;
}

interface RamBreakdownDonutProps {
  processes: OsProcess[];
  usedRamMb: number;
}

const SVG_SIZE = 124;
const OUTER_RADIUS = 54;
const INNER_RADIUS = 35;
const HOVER_OUTER_RADIUS = 58;

export const RamBreakdownDonut: React.FC<RamBreakdownDonutProps> = ({
  processes,
  usedRamMb,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const prevAnglesRef = useRef<Record<RamCategoryKey, { startAngle: number; endAngle: number }>>({
    system: { startAngle: 0, endAngle: 0 },
    apps: { startAngle: 0, endAngle: 0 },
    cache: { startAngle: 0, endAngle: 0 },
  });

  const [activeCategory, setActiveCategory] = useState<RamCategoryKey | null>(null);

  const { categories, totalCategorizedMb } = useMemo(() => {
    const kernelProcs = processes.filter((p) => p.isKernel);
    const appProcs = processes.filter((p) => !p.isKernel);

    const systemMb = Number(kernelProcs.reduce((acc, p) => acc + p.ramMb, 0).toFixed(1));
    const appsMb = Number(appProcs.reduce((acc, p) => acc + p.ramMb, 0).toFixed(1));
    const cacheMb = Number(Math.max(0, usedRamMb - systemMb - appsMb).toFixed(1));

    const items: RamCategoryDatum[] = [
      {
        key: 'system',
        label: 'System',
        sublabel: `${kernelProcs.length} daemons`,
        mb: systemMb,
        color: '#38bdf8',
        dotClass: 'bg-sky-400',
        textClass: 'text-sky-300',
      },
      {
        key: 'apps',
        label: 'Apps',
        sublabel: `${appProcs.length} ${appProcs.length === 1 ? 'proc' : 'procs'}`,
        mb: appsMb,
        color: '#f59e0b',
        dotClass: 'bg-amber-500',
        textClass: 'text-amber-300',
      },
      {
        key: 'cache',
        label: 'Cache',
        sublabel: 'pagecache',
        mb: cacheMb,
        color: '#34d399',
        dotClass: 'bg-emerald-400',
        textClass: 'text-emerald-300',
      },
    ];

    const sum = systemMb + appsMb + cacheMb;
    return { categories: items, totalCategorizedMb: sum };
  }, [processes, usedRamMb]);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    let rootGroup = svg.select<SVGGElement>('g.donut-root');
    if (rootGroup.empty()) {
      rootGroup = svg
        .append('g')
        .attr('class', 'donut-root')
        .attr('transform', `translate(${SVG_SIZE / 2}, ${SVG_SIZE / 2})`);

      // Subtle background track ring
      const trackArc = d3
        .arc<unknown>()
        .innerRadius(INNER_RADIUS)
        .outerRadius(OUTER_RADIUS)
        .startAngle(0)
        .endAngle(Math.PI * 2);

      rootGroup
        .append('path')
        .attr('class', 'donut-track')
        .attr('d', trackArc({}) ?? '')
        .attr('fill', '#0B0E14')
        .attr('stroke', 'rgba(255,255,255,0.06)')
        .attr('stroke-width', 1);

      rootGroup.append('g').attr('class', 'donut-slices');
    }

    const pie = d3
      .pie<RamCategoryDatum>()
      .value((d) => Math.max(0.01, d.mb))
      .sort(null)
      .padAngle(0.035);

    const arcNormal = d3
      .arc<d3.PieArcDatum<RamCategoryDatum>>()
      .innerRadius(INNER_RADIUS)
      .outerRadius(OUTER_RADIUS)
      .cornerRadius(3);

    const arcActive = d3
      .arc<d3.PieArcDatum<RamCategoryDatum>>()
      .innerRadius(INNER_RADIUS - 1)
      .outerRadius(HOVER_OUTER_RADIUS)
      .cornerRadius(3);

    const pieData = pie(categories);
    const slicesGroup = rootGroup.select<SVGGElement>('g.donut-slices');

    const paths = slicesGroup
      .selectAll<SVGPathElement, d3.PieArcDatum<RamCategoryDatum>>('path.ram-slice')
      .data(pieData, (d) => d.data.key);

    paths.exit().remove();

    const entered = paths
      .enter()
      .append('path')
      .attr('class', 'ram-slice')
      .attr('fill', (d) => d.data.color)
      .attr('stroke', '#151A25')
      .attr('stroke-width', 1.25)
      .style('cursor', 'pointer');

    const merged = entered.merge(paths);

    merged
      .on('mouseenter', (_, d) => setActiveCategory(d.data.key))
      .on('mouseleave', () => setActiveCategory(null))
      .on('click', (_, d) =>
        setActiveCategory((prev) => (prev === d.data.key ? null : d.data.key))
      );

    merged
      .transition()
      .duration(360)
      .ease(d3.easeCubicOut)
      .attr('opacity', (d) =>
        activeCategory && activeCategory !== d.data.key ? 0.38 : 1
      )
      .attrTween('d', function (d) {
        const key = d.data.key;
        const prev = prevAnglesRef.current[key] ?? {
          startAngle: d.startAngle,
          endAngle: d.startAngle,
        };
        const interpolateStart = d3.interpolate(prev.startAngle, d.startAngle);
        const interpolateEnd = d3.interpolate(prev.endAngle, d.endAngle);
        const generator = activeCategory === key ? arcActive : arcNormal;

        return (t: number) => {
          const currentStart = interpolateStart(t);
          const currentEnd = interpolateEnd(t);
          prevAnglesRef.current[key] = {
            startAngle: currentStart,
            endAngle: currentEnd,
          };
          const currentDatum: d3.PieArcDatum<RamCategoryDatum> = {
            ...d,
            startAngle: currentStart,
            endAngle: currentEnd,
          };
          return generator(currentDatum) ?? '';
        };
      });
  }, [categories, activeCategory]);

  const activeDatum = activeCategory
    ? categories.find((c) => c.key === activeCategory) ?? null
    : null;

  const freeRamMb = Math.max(0, TOTAL_RAM_MB - usedRamMb);
  const usedBudgetPct = Math.min(100, (usedRamMb / TOTAL_RAM_MB) * 100);

  return (
    <div className="bg-[#151A25] border border-white/10 rounded-xl p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
          <PieChart className="w-3.5 h-3.5 text-sky-400" />
          RAM Distribution (D3)
        </span>
        <span className="text-[9.5px] font-mono text-slate-400 tabular-nums">
          {usedBudgetPct.toFixed(0)}% of {TOTAL_RAM_MB}M
        </span>
      </div>

      <div className="flex items-center gap-3">
        {/* D3 Donut SVG + Center Metric */}
        <div className="relative w-[124px] h-[124px] shrink-0 flex items-center justify-center">
          <svg
            ref={svgRef}
            width={SVG_SIZE}
            height={SVG_SIZE}
            viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
            role="img"
            aria-label="Donut chart of RAM usage by System, Apps, and Cache"
            className="overflow-visible"
          />

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
            {activeDatum ? (
              <>
                <span className={`text-[9px] font-semibold uppercase tracking-wide ${activeDatum.textClass}`}>
                  {activeDatum.label}
                </span>
                <span className="text-xs font-mono font-bold text-white tabular-nums leading-tight">
                  {activeDatum.mb.toFixed(1)}M
                </span>
                <span className="text-[8.5px] font-mono text-slate-400 tabular-nums">
                  {totalCategorizedMb > 0
                    ? `${((activeDatum.mb / totalCategorizedMb) * 100).toFixed(1)}%`
                    : '0%'}
                </span>
              </>
            ) : (
              <>
                <span className="text-[8.5px] font-mono uppercase tracking-wider text-slate-400">
                  Used
                </span>
                <span className="text-xs font-mono font-bold text-white tabular-nums leading-tight">
                  {usedRamMb.toFixed(0)}M
                </span>
                <span className="text-[8.5px] font-mono text-slate-400 tabular-nums">
                  / {TOTAL_RAM_MB}M
                </span>
              </>
            )}
          </div>
        </div>

        {/* Category Breakdown Legend */}
        <div className="flex-1 min-w-0 space-y-1.5">
          {categories.map((cat) => {
            const sharePct =
              totalCategorizedMb > 0 ? (cat.mb / totalCategorizedMb) * 100 : 0;
            const isSelected = activeCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onMouseEnter={() => setActiveCategory(cat.key)}
                onMouseLeave={() => setActiveCategory(null)}
                onClick={() =>
                  setActiveCategory((prev) => (prev === cat.key ? null : cat.key))
                }
                className={`w-full text-left px-2 py-1.5 rounded-lg border transition-colors ${
                  isSelected
                    ? 'bg-white/10 border-white/20'
                    : 'bg-[#0B0E14] border-white/5 hover:border-white/15'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${cat.dotClass}`} />
                    <span className="text-[10.5px] font-medium text-slate-100 truncate">
                      {cat.label}
                    </span>
                  </span>
                  <span className={`text-[10px] font-mono font-semibold tabular-nums shrink-0 ${cat.textClass}`}>
                    {cat.mb.toFixed(1)}M
                  </span>
                </div>
                <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 mt-0.5 tabular-nums">
                  <span className="truncate">{cat.sublabel}</span>
                  <span>{sharePct.toFixed(1)}%</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-1.5 border-t border-white/5 flex items-center justify-between text-[9.5px] font-mono text-slate-400 tabular-nums">
        <span>Total Active: {usedRamMb.toFixed(1)} MB</span>
        <span className="text-emerald-400">Free: {freeRamMb.toFixed(1)} MB</span>
      </div>
    </div>
  );
};
