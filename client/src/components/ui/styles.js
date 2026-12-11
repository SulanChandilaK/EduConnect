export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

export const inputClass =
  "h-11 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 shadow-2xs transition placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/15";

export const textareaClass =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-2xs transition placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/15";

export const labelClass = "mb-1.5 block text-sm font-semibold text-slate-800";

export const cardClass =
  "rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition-shadow";

export const interactiveCardClass =
  "rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/5";

export const primaryBtn = `inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm shadow-blue-600/25 transition-all hover:bg-blue-700 hover:shadow-md active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;

export const secondaryBtn = `inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 shadow-2xs transition-all hover:border-slate-400 hover:bg-slate-50 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;

export const dangerBtn = `inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white shadow-sm shadow-red-600/20 transition-all hover:bg-red-700 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;

export const errorBox =
  "rounded-xl border border-red-200 bg-red-50/90 p-4 text-sm leading-6 text-red-800";

export const successBox =
  "rounded-xl border border-emerald-200 bg-emerald-50/90 p-4 text-sm leading-6 text-emerald-900";