export const colors = {
  light: {
    background: "#FAFAFA",
    surface: "#FFFFFF",
    surfaceMuted: "#F4F4F5",
    surfaceHover: "#F0F0F2",
    border: "#E4E4E7",
    borderSubtle: "#F0F0F3",
    foreground: "#09090B",
    foregroundSecondary: "#52525B",
    foregroundMuted: "#71717A",
    accent: "#4F46E5",
    accentHover: "#4338CA",
    accentSoft: "#EEF2FF",
    accentForeground: "#FFFFFF",
    success: "#059669",
    successSoft: "#ECFDF5",
    warning: "#D97706",
    warningSoft: "#FFFBEB",
    danger: "#DC2626",
    dangerSoft: "#FEF2F2",
    info: "#2563EB",
    infoSoft: "#EFF6FF",
  },
  dark: {
    background: "#0A0A0C",
    surface: "#121216",
    surfaceMuted: "#1A1A20",
    surfaceHover: "#22222A",
    border: "#27272F",
    borderSubtle: "#1D1D24",
    foreground: "#F4F4F6",
    foregroundSecondary: "#A1A1AA",
    foregroundMuted: "#71717A",
    accent: "#6366F1",
    accentHover: "#818CF8",
    accentSoft: "#1E1B4B",
    accentForeground: "#FFFFFF",
    success: "#10B981",
    successSoft: "#062A20",
    warning: "#F59E0B",
    warningSoft: "#2E1E04",
    danger: "#EF4444",
    dangerSoft: "#2F0E0E",
    info: "#3B82F6",
    infoSoft: "#0F1E3B",
  },
} as const;

export const collectionColors = [
  { id: "indigo", label: "Indigo", hex: "#4F46E5", soft: "#EEF2FF" },
  { id: "violet", label: "Violet", hex: "#7C3AED", soft: "#F5F3FF" },
  { id: "sky", label: "Sky", hex: "#0284C7", soft: "#F0F9FF" },
  { id: "emerald", label: "Emerald", hex: "#059669", soft: "#ECFDF5" },
  { id: "amber", label: "Amber", hex: "#D97706", soft: "#FFFBEB" },
  { id: "rose", label: "Rose", hex: "#E11D48", soft: "#FFF1F2" },
  { id: "slate", label: "Slate", hex: "#475569", soft: "#F8FAFC" },
  { id: "teal", label: "Teal", hex: "#0D9488", soft: "#F0FDFA" },
] as const;

export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

export const radii = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  full: 9999,
} as const;

export const typography = {
  fontFamily: {
    en: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fa: "Vazirmatn, Inter, -apple-system, BlinkMacSystemFont, sans-serif",
    mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
  sizes: {
    xs: 12,
    sm: 14,
    base: 15,
    lg: 18,
    xl: 20,
    "2xl": 24,
    "3xl": 30,
  },
} as const;

export const statusTokens = {
  new: { color: "#2563EB", softLight: "#EFF6FF", softDark: "#0F1E3B" },
  learning: { color: "#D97706", softLight: "#FFFBEB", softDark: "#2E1E04" },
  known: { color: "#059669", softLight: "#ECFDF5", softDark: "#062A20" },
} as const;
