"use client";

import { useState } from "react";
import { CheckIcon } from "@/components/icons";
import { Snowfall } from "@/components/theme-scope";
import { saveShopData, useShopData } from "@/lib/shop-data";
import { toast } from "@/lib/shop-state";
import { palettes, snowAmounts, type PaletteId, type SnowAmount, type ThemeSettings } from "@/lib/theme";
import { Button, Card, Field, inputClass, PageHeader, Switch } from "../ui";

const snowLabels: Record<SnowAmount, string> = { light: "Light", medium: "Medium", heavy: "Heavy" };

/** A small storefront mock-up drawn in the given palette (the colours come from globals.css). */
function MiniStore({ palette, winter }: { palette: PaletteId; winter?: ThemeSettings["winter"] }) {
  const snowing = winter?.on && winter.snow;
  return (
    <div data-palette={palette} data-season={winter?.on ? "winter" : undefined} className="relative overflow-hidden rounded-md border border-line bg-paper text-ink [contain:paint]">
      <div className="bg-bark px-3 py-1.5 text-center text-[9px] font-semibold text-on-bark">
        Order within <span className="text-on-bark-accent">2h 10m</span> for same-day delivery
        {winter?.on && winter.banner.trim() && <span className="text-on-bark-muted"> · ❄ {winter.banner}</span>}
      </div>
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <span className="display-font text-sm font-bold text-rose-ink">Phool Ghor</span>
        <span className="rounded-full bg-rose px-2.5 py-1 text-[9px] font-bold text-white">Basket</span>
      </div>
      <div className={`relative px-3 py-4 ${winter?.on && winter.frost ? "hero-frost" : ""}`} style={{ background: "linear-gradient(120deg, var(--blush), var(--cream))" }}>
        <p className="text-[8px] font-bold uppercase tracking-[0.2em] text-rose-ink">Same-day delivery</p>
        <p className="display-font mt-1 text-base font-bold leading-tight">Fresh flowers, delivered today.</p>
        <span className="mt-2 inline-block bg-rose px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-white">Shop flowers</span>
      </div>
      <div className="grid grid-cols-3 gap-2 bg-cream px-3 py-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded bg-surface p-1.5 shadow-sm">
            <div className="h-8 rounded-sm bg-blush" />
            <div className="mt-1.5 h-1.5 w-3/4 rounded bg-line-strong" />
            <div className="mt-1 h-1.5 w-1/2 rounded bg-rose-ink/60" />
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 bg-sage px-3 py-2 text-[9px] font-semibold text-sage-ink">✓ Never miss a birthday again</div>
      <div className="bg-bark px-3 py-2 text-[9px] text-on-bark-muted">
        <span className="font-bold text-on-bark-accent">Help</span> · Track your order · Contact us
      </div>
      {snowing && (
        <div className="pointer-events-none absolute inset-0 [&_.snowfall]:absolute">
          <Snowfall amount={winter!.snowAmount} />
        </div>
      )}
    </div>
  );
}

export default function ThemeView() {
  const data = useShopData();
  const theme = data.theme;
  const [banner, setBanner] = useState(theme.winter.banner);
  const bannerChanged = banner !== theme.winter.banner;

  const save = (next: ThemeSettings, message: string, detail?: string) => {
    saveShopData({ theme: next });
    toast(message, detail ?? "The shop shows it straight away.");
  };
  const setWinter = (patch: Partial<ThemeSettings["winter"]>, message: string) => save({ ...theme, winter: { ...theme.winter, ...patch } }, message);

  return (
    <div>
      <PageHeader title="Theme & season" text="Pick the shop's colours and switch the winter look on or off. Changes go live as soon as you click." />

      <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        <div className="space-y-6">
          <Card title="Colour theme" text="Applies to the whole shop: pages, buttons, top bar and footer. Customers who use dark mode get a matching dark version.">
            <ul className="grid gap-4 sm:grid-cols-2">
              {palettes.map((palette) => {
                const active = theme.palette === palette.id;
                return (
                  <li key={palette.id}>
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => !active && save({ ...theme, palette: palette.id }, `${palette.name} theme on`)}
                      className={`group block w-full rounded-lg border-2 p-3 text-left transition ${active ? "border-rose-ink bg-blush-soft" : "border-line hover:border-line-strong"}`}
                    >
                      <MiniStore palette={palette.id} />
                      <span className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-ink">{palette.name}</span>
                        {active ? (
                          <span className="flex items-center gap-1 rounded-full bg-rose px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                            <CheckIcon size={12} /> In use
                          </span>
                        ) : (
                          <span className="flex gap-1" aria-hidden="true">
                            {palette.swatches.map((colour) => (
                              <span key={colour} className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ background: colour }} />
                            ))}
                          </span>
                        )}
                      </span>
                      <span className="mt-1 block text-xs leading-5 text-subtle">{palette.text}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card
            title="Winter look"
            text="Seasonal touches on top of your colour theme. Turn it off when the season ends."
            actions={<Switch size="lg" checked={theme.winter.on} label="Winter look" onChange={(on) => setWinter({ on }, on ? "Winter look on" : "Winter look off")} />}
          >
            <ul className={`divide-y divide-line ${theme.winter.on ? "" : "opacity-50"}`}>
              <li className="flex items-center justify-between gap-4 py-3">
                <span>
                  <span className="block text-sm font-semibold text-ink">Falling snow</span>
                  <span className="block text-xs text-subtle">Gentle snowflakes over the page. Hidden for visitors who turn off animations.</span>
                </span>
                <Switch checked={theme.winter.snow} disabled={!theme.winter.on} label="Falling snow" onChange={(snow) => setWinter({ snow }, snow ? "Snow on" : "Snow off")} />
              </li>
              <li className="py-3">
                <span className="block text-sm font-semibold text-ink">How much snow</span>
                <div role="radiogroup" aria-label="How much snow" className="mt-2 flex gap-2">
                  {snowAmounts.map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      role="radio"
                      aria-checked={theme.winter.snowAmount === amount}
                      disabled={!theme.winter.on || !theme.winter.snow}
                      onClick={() => setWinter({ snowAmount: amount }, `${snowLabels[amount]} snow`)}
                      className={`rounded-full border px-4 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${theme.winter.snowAmount === amount ? "border-rose bg-rose text-white" : "border-line-strong text-ink hover:border-rose-ink"}`}
                    >
                      {snowLabels[amount]}
                    </button>
                  ))}
                </div>
              </li>
              <li className="flex items-center justify-between gap-4 py-3">
                <span>
                  <span className="block text-sm font-semibold text-ink">Frosted hero photo</span>
                  <span className="block text-xs text-subtle">An icy edge and a dusting of snow on the big home-page photo. Tip: pick a wintry photo in Store content → Hero.</span>
                </span>
                <Switch checked={theme.winter.frost} disabled={!theme.winter.on} label="Frosted hero photo" onChange={(frost) => setWinter({ frost }, frost ? "Frosted hero on" : "Frosted hero off")} />
              </li>
              <li className="py-3">
                <Field label="Winter message in the top bar" hint="Shown on larger screens next to the delivery countdown. Leave empty to hide.">
                  <div className="flex gap-2">
                    <input className={inputClass} value={banner} maxLength={120} disabled={!theme.winter.on} onChange={(event) => setBanner(event.target.value)} />
                    <Button disabled={!bannerChanged || !theme.winter.on} onClick={() => setWinter({ banner: banner.trim() }, "Winter message saved")}>
                      Save
                    </Button>
                  </div>
                </Field>
              </li>
            </ul>
          </Card>

          <Card title="Preview" text="How the shop looks with these settings.">
            <MiniStore palette={theme.palette} winter={{ ...theme.winter, banner }} />
          </Card>
        </div>
      </div>
    </div>
  );
}
