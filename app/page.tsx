'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock3,
  Copy,
  FileSpreadsheet,
  Gauge,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const weekLabels = ['本周', '第 2 周', '第 3 周', '第 4 周'];
const defaults = {
  weeklyHours: 40,
  buffer: 20,
  planned: [42, 42, 24, 0],
  opportunityHours: 24,
  opportunityDuration: 2,
  desiredStart: 1,
};

type CapacityState = typeof defaults;

const purchaseUrl = 'https://github.com/chenxiaolong-maxgent/capacityflow-cn/issues/new?template=buy-capacityflow-pro.yml';
const serviceUrl = 'https://github.com/chenxiaolong-maxgent/capacityflow-cn/issues/new?template=capacity-setup-service.yml';

export default function Home() {
  const [data, setData] = useState<CapacityState>(defaults);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const saved = window.localStorage.getItem('capacityflow-v1');
        if (saved) setData({ ...defaults, ...JSON.parse(saved) });
      } catch {
        // Invalid or blocked browser storage should never stop the calculator.
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('capacityflow-v1', JSON.stringify(data));
    } catch {
      // The calculator remains fully usable without persistence.
    }
  }, [data]);

  const result = useMemo(() => {
    const usable = Math.max(1, data.weeklyHours * (1 - data.buffer / 100));
    const duration = Math.max(1, Math.min(4, data.opportunityDuration));
    const addedPerWeek = data.opportunityHours / duration;
    const startIndex = Math.max(0, Math.min(3, data.desiredStart - 1));
    const before = data.planned.map((hours) => makeWeek(hours, usable));
    const afterHours = data.planned.map((hours, index) => {
      const receivesWork = index >= startIndex && index < startIndex + duration;
      return hours + (receivesWork ? addedPerWeek : 0);
    });
    const after = afterHours.map((hours) => makeWeek(hours, usable));
    const overloadedBefore = before.filter((week) => week.remaining < 0).length;
    const overloadedAfter = after.filter((week) => week.remaining < 0).length;
    const firstSafe = data.planned.findIndex((_, possibleStart) => {
      if (possibleStart + duration > 4) return false;
      return data.planned
        .slice(possibleStart, possibleStart + duration)
        .every((hours) => hours + addedPerWeek <= usable);
    });
    const desiredSafe = after.every((week, index) => {
      if (index < startIndex || index >= startIndex + duration) return true;
      return week.remaining >= 0;
    });

    return { usable, before, after, overloadedBefore, overloadedAfter, firstSafe, desiredSafe, addedPerWeek };
  }, [data]);

  const update = <K extends keyof CapacityState>(key: K, value: CapacityState[K]) => {
    setData((current) => ({ ...current, [key]: value }));
  };

  const updateWeek = (index: number, value: number) => {
    update('planned', data.planned.map((hours, i) => (i === index ? Math.max(0, value) : hours)));
  };

  const summary = [
    '【CapacityFlow 四周产能判断】',
    `每周可用容量：${result.usable.toFixed(1)}h（总工时 ${data.weeklyHours}h，缓冲 ${data.buffer}%）`,
    `当前超载：${result.overloadedBefore} 周`,
    `机会项目：${data.opportunityHours}h / ${data.opportunityDuration} 周 / 第 ${data.desiredStart} 周开始`,
    `接入后超载：${result.overloadedAfter} 周`,
    `结论：${result.desiredSafe ? '当前开工方案可行' : result.firstSafe >= 0 ? `建议改到${weekLabels[result.firstSafe]}开始` : '四周内没有安全窗口，建议延期或削减范围'}`,
  ].join('\n');

  const copySummary = async () => {
    await navigator.clipboard.writeText(summary);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const verdict = result.desiredSafe
    ? { label: '可以接，但保留缓冲', tone: 'good' as const, text: `按当前设置，每周新增约 ${result.addedPerWeek.toFixed(1)}h，不会把目标周推过安全线。` }
    : result.firstSafe >= 0
      ? { label: `建议从${weekLabels[result.firstSafe]}开始`, tone: 'warn' as const, text: `目标开工会造成 ${result.overloadedAfter} 个超载周；顺延后更稳妥。` }
      : { label: '四周内不宜直接开工', tone: 'danger' as const, text: '建议延期、缩小范围，或先移出已有任务。' };

  return (
    <main className="min-h-screen bg-[#f7f3e8] text-[#1d2a36]">
      <header className="sticky top-0 z-30 border-b border-[#1d2a36]/10 bg-[#f7f3e8]/90 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <a href="#calculator" className="flex items-center gap-3 font-semibold tracking-tight">
            <span className="grid size-9 place-items-center rounded-full bg-[#1d2a36] text-[#f7f3e8]">
              <Gauge className="size-5" />
            </span>
            <span>排期眼 <span className="text-[#21756b]">CapacityFlow</span></span>
          </a>
          <nav className="flex items-center gap-4">
            <a href="#how" className="hidden text-sm text-[#1d2a36]/60 hover:text-[#21756b] sm:block">怎么看</a>
            <a href="#pro" className="text-sm font-semibold text-[#21756b]">
              PRO ¥29 <ArrowUpRight className="ml-1 inline size-4" />
            </a>
          </nav>
        </div>
      </header>

      <section id="calculator" className="mx-auto max-w-7xl px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
        <div className="mb-7 grid items-end gap-5 lg:grid-cols-[1fr_0.78fr]">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#21756b]/10 px-3 py-1.5 text-xs font-semibold text-[#21756b]">
              <Sparkles className="size-3.5" /> 免费 · 无需登录 · 本地保存
            </p>
            <h1 className="max-w-3xl text-4xl font-bold leading-[1.08] tracking-[-0.045em] sm:text-6xl">
              接单前，先看未来四周还有多少余量。
            </h1>
          </div>
          <p className="max-w-xl text-base leading-7 text-[#1d2a36]/65 lg:justify-self-end">
            把已有排期和新机会放进同一张负载地图，立即看到超载周、剩余产能和更安全的开工窗口。
          </p>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-[#1d2a36]/12 bg-white shadow-[0_24px_80px_rgba(29,42,54,0.10)]">
          <div className="grid lg:grid-cols-[0.82fr_1.18fr]">
            <div className="border-b border-[#1d2a36]/10 bg-[#1d2a36] p-6 text-[#f7f3e8] sm:p-8 lg:border-b-0 lg:border-r">
              <div className="mb-7 flex items-center justify-between">
                <div>
                  <p className="eyebrow text-[#f7f3e8]/50">Capacity input</p>
                  <h2 className="mt-1 text-2xl font-semibold">你的四周排期</h2>
                </div>
                <span className="rounded-full border border-[#f7f3e8]/20 px-3 py-1 text-xs">实时计算</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <NumberField dark label="每周总工时" value={data.weeklyHours} min={1} onChange={(value) => update('weeklyHours', value)} />
                <NumberField dark label="预留缓冲 %" value={data.buffer} min={0} max={90} onChange={(value) => update('buffer', value)} />
              </div>

              <div className="mt-7 space-y-3">
                <p className="eyebrow text-[#f7f3e8]/45">Current commitments</p>
                {weekLabels.map((label, index) => (
                  <label key={label} className="grid grid-cols-[1fr_92px] items-center gap-4 text-sm">
                    <span className="text-[#f7f3e8]/70">{label}已排工时</span>
                    <Input type="number" min="0" value={data.planned[index]} onChange={(event) => updateWeek(index, Number(event.target.value))} className="h-10 border-white/15 bg-white/8 text-right text-white" />
                  </label>
                ))}
              </div>

              <div className="mt-7 border-t border-white/12 pt-7">
                <p className="eyebrow mb-4 text-[#d49a37]">New opportunity</p>
                <div className="grid grid-cols-3 gap-3">
                  <NumberField dark label="总工时" value={data.opportunityHours} min={1} onChange={(value) => update('opportunityHours', value)} />
                  <NumberField dark label="持续周数" value={data.opportunityDuration} min={1} max={4} onChange={(value) => update('opportunityDuration', value)} />
                  <NumberField dark label="第几周开始" value={data.desiredStart} min={1} max={4} onChange={(value) => update('desiredStart', value)} />
                </div>
              </div>

              <div className="mt-7 flex gap-3 print:hidden">
                <Button className="flex-1 bg-[#d49a37] text-[#1d2a36] hover:bg-[#e5aa45]" onClick={copySummary}>
                  {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? '已复制结论' : '复制判断'}
                </Button>
                <Button variant="outline" size="icon" title="恢复示例" onClick={() => setData(defaults)} className="border-white/20 bg-white/5 text-white hover:bg-white/12 hover:text-white">
                  <RotateCcw className="size-4" />
                </Button>
                <Button variant="outline" size="icon" title="打印或保存 PDF" onClick={() => window.print()} className="border-white/20 bg-white/5 text-white hover:bg-white/12 hover:text-white">
                  <Printer className="size-4" />
                </Button>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <div className="grid gap-3 sm:grid-cols-3">
                <Metric label="每周可用" value={`${result.usable.toFixed(0)}h`} note={`已预留 ${data.buffer}% 缓冲`} />
                <Metric label="接入后超载" value={`${result.overloadedAfter} 周`} note={result.overloadedAfter ? '需要拆分或顺延' : '目前排期健康'} tone={result.overloadedAfter ? 'danger' : 'good'} />
                <Metric label="安全窗口" value={result.firstSafe >= 0 ? weekLabels[result.firstSafe] : '四周外'} note="新机会完整容纳" tone="good" />
              </div>

              <div className="mt-8">
                <div className="mb-5 flex items-end justify-between">
                  <div>
                    <p className="eyebrow text-[#21756b]">Load map</p>
                    <h2 className="mt-1 text-2xl font-semibold tracking-tight">接入新项目后的负载</h2>
                  </div>
                  <div className="hidden items-center gap-4 text-xs text-[#1d2a36]/50 sm:flex">
                    <span><i className="mr-1.5 inline-block size-2 rounded-full bg-[#1d2a36]/25" />已有</span>
                    <span><i className="mr-1.5 inline-block size-2 rounded-full bg-[#d49a37]" />新机会</span>
                  </div>
                </div>

                <div className="space-y-5">
                  {result.after.map((week, index) => {
                    const currentRate = result.before[index].rate;
                    const receivesWork = week.hours > result.before[index].hours;
                    const isOver = week.rate > 100;
                    return (
                      <div key={weekLabels[index]}>
                        <div className="mb-2 flex items-center justify-between text-sm">
                          <span className="font-medium">{weekLabels[index]}</span>
                          <span className={isOver ? 'font-semibold text-[#c95f4b]' : 'text-[#21756b]'}>
                            {week.rate}% · {week.remaining >= 0 ? `余 ${week.remaining}h` : `超 ${Math.abs(week.remaining)}h`}
                          </span>
                        </div>
                        <div className="relative flex h-3 overflow-hidden rounded-full bg-[#1d2a36]/8">
                          <div className={`h-full transition-all duration-300 ${isOver ? 'bg-[#c95f4b]' : 'bg-[#21756b]'}`} style={{ width: `${Math.min(100, currentRate)}%` }} />
                          {receivesWork && <div className={`h-full transition-all duration-300 ${isOver ? 'bg-[#d49a37]' : 'bg-[#d49a37]'}`} style={{ width: `${Math.min(100 - Math.min(100, currentRate), Math.max(0, week.rate - currentRate))}%` }} />}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className={`mt-8 rounded-2xl border p-5 ${verdict.tone === 'good' ? 'border-[#21756b]/20 bg-[#21756b]/8' : verdict.tone === 'warn' ? 'border-[#d49a37]/25 bg-[#d49a37]/10' : 'border-[#c95f4b]/25 bg-[#c95f4b]/8'}`}>
                  <div className="flex gap-3">
                    <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full ${verdict.tone === 'good' ? 'bg-[#21756b] text-white' : verdict.tone === 'warn' ? 'bg-[#d49a37] text-[#1d2a36]' : 'bg-[#c95f4b] text-white'}`}>
                      {verdict.tone === 'good' ? <Check className="size-4" /> : <Clock3 className="size-4" />}
                    </span>
                    <div>
                      <h3 className="font-semibold">{verdict.label}</h3>
                      <p className="mt-1 text-sm leading-6 text-[#1d2a36]/65">{verdict.text}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="border-y border-[#1d2a36]/10 bg-[#1d2a36] text-white">
        <div className="mx-auto grid max-w-7xl gap-9 px-5 py-16 sm:px-8 lg:grid-cols-[0.7fr_1.3fr]">
          <div>
            <p className="eyebrow text-[#d49a37]">Decision rule</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">容量不是日历空白，<br />而是可承诺的工时。</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Rule number="01" title="先留缓冲" text="把沟通、返工和突发事项从总工时里扣掉。默认 20%，忙季可以更高。" />
            <Rule number="02" title="再放承诺" text="只填真正会占用交付时间的工作。跨周任务按实际预计工时分配。" />
            <Rule number="03" title="最后接机会" text="新项目必须完整塞进连续周，不能只看某一周还有一点空。" />
          </div>
        </div>
      </section>

      <section id="pro" className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="overflow-hidden rounded-[28px] border border-[#1d2a36]/12 bg-white p-3 shadow-[0_24px_80px_rgba(29,42,54,0.10)]">
            {/* oxlint-disable-next-line next/no-img-element -- shared static asset is reused by Vinext and GitHub Pages */}
            <img src="./product-preview.png" alt="CapacityFlow PRO 项目产能排期系统仪表盘预览" className="w-full rounded-[20px] border border-[#1d2a36]/8" />
          </div>
          <div>
            <p className="eyebrow text-[#21756b]">CapacityFlow PRO</p>
            <h2 className="mt-3 text-4xl font-bold leading-tight tracking-[-0.035em] sm:text-5xl">把一次判断，升级成 13 周经营系统。</h2>
            <p className="mt-5 max-w-xl text-base leading-7 text-[#1d2a36]/65">
              免费版适合接单前快速判断；PRO Excel 适合长期维护项目、任务和每周容量。一次购买，本地使用，可自行修改。
            </p>

            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {[
                '6 张工作表，13 周滚动容量',
                '100 个项目、200 条任务容量',
                '超载、逾期、剩余工时自动预警',
                '下拉校验、模型检查与趋势图',
              ].map((item) => (
                <div key={item} className="flex gap-2.5 text-sm leading-6"><Check className="mt-1 size-4 shrink-0 text-[#21756b]" />{item}</div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-end gap-5">
              <div>
                <p className="text-xs text-[#1d2a36]/45">首发价 · 常规价 ¥49</p>
                <p className="text-4xl font-bold tracking-tight">¥29</p>
              </div>
              <a href={purchaseUrl} className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#21756b] px-6 text-sm font-medium text-white transition-colors hover:bg-[#185f57]">
                登记购买 PRO <ArrowRight className="size-4" />
              </a>
            </div>
            <p className="mt-3 text-xs leading-5 text-[#1d2a36]/45">登记不会自动扣款；确认付款方式后交付。公开工单请勿填写客户或项目敏感信息。</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          <Feature icon={<FileSpreadsheet />} title="项目与任务同表联动" text="项目看风险，任务看工时，周容量看是否真的装得下。" />
          <Feature icon={<Workflow />} title="适配你的工作方式" text="设计、开发、内容、咨询等项目，都能用自己的工时口径。" />
          <Feature icon={<ShieldCheck />} title="数据留在本地" text="Excel 与免费计算器都不上传业务数据，更适合经营资料。" />
        </div>

        <div className="mt-5 flex flex-col justify-between gap-6 rounded-[28px] bg-[#d49a37] p-7 sm:flex-row sm:items-center sm:p-9">
          <div>
            <p className="eyebrow text-[#1d2a36]/55">Setup service</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">不想自己搭？我按你的项目类型配置容量系统。</h2>
            <p className="mt-2 text-sm text-[#1d2a36]/65">容量口径、项目阶段、任务分类、预警阈值与启动示例，¥99 起。</p>
          </div>
          <a href={serviceUrl} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-[#1d2a36] px-6 text-sm font-medium text-white transition-colors hover:bg-[#26394a]">
            登记定制服务 <ArrowUpRight className="size-4" />
          </a>
        </div>
      </section>

      <footer className="border-t border-[#1d2a36]/10 px-5 py-8 text-sm text-[#1d2a36]/50 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 sm:flex-row">
          <p>© 2026 排期眼 CapacityFlow · 为独立服务者做的产能判断工具</p>
          <p>仅供经营规划，不替代合同、财务或专业意见。</p>
        </div>
      </footer>
    </main>
  );
}

function makeWeek(hours: number, usable: number) {
  return {
    hours,
    rate: Math.round((hours / usable) * 100),
    remaining: Math.round((usable - hours) * 10) / 10,
  };
}

function NumberField({ label, value, min, max, onChange, dark = false }: { label: string; value: number; min?: number; max?: number; onChange: (value: number) => void; dark?: boolean }) {
  return (
    <label className={`text-xs ${dark ? 'text-[#f7f3e8]/65' : 'text-[#1d2a36]/65'}`}>
      {label}
      <Input type="number" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} className={`mt-2 h-11 text-base ${dark ? 'border-white/15 bg-white/8 text-white' : ''}`} />
    </label>
  );
}

function Metric({ label, value, note, tone }: { label: string; value: string; note: string; tone?: 'danger' | 'good' }) {
  return (
    <div className="rounded-2xl border border-[#1d2a36]/10 bg-[#fbfaf7] p-4">
      <p className="text-xs font-medium text-[#1d2a36]/50">{label}</p>
      <p className={`mt-1 text-2xl font-bold tracking-tight ${tone === 'danger' ? 'text-[#c95f4b]' : tone === 'good' ? 'text-[#21756b]' : ''}`}>{value}</p>
      <p className="mt-1 text-xs text-[#1d2a36]/45">{note}</p>
    </div>
  );
}

function Rule({ number, title, text }: { number: string; title: string; text: string }) {
  return (
    <article className="rounded-2xl border border-white/12 bg-white/5 p-5">
      <p className="font-mono text-xs text-[#d49a37]">{number}</p>
      <h3 className="mt-5 text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-white/55">{text}</p>
    </article>
  );
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <article className="rounded-2xl border border-[#1d2a36]/10 bg-white p-6">
      <div className="grid size-10 place-items-center rounded-xl bg-[#21756b]/10 text-[#21756b] [&_svg]:size-5">{icon}</div>
      <h3 className="mt-5 font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-[#1d2a36]/55">{text}</p>
    </article>
  );
}
