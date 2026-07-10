/**
 * Shared layout constants  a single source of truth for spacing,
 * sizing, border radii, grid gaps, and alignment values used across
 * all dashboard pages.
 */

export const sp = {
  xs: 2, sm: 4, md: 8, lg: 12, xl: 16, "2xl": 20, "3xl": 24, "4xl": 32, "5xl": 40,
} as const;

export const br = {
  sm: 6, md: 8, lg: 10, xl: 12, "2xl": 14, "3xl": 16,
} as const;

export const fs = {
  xs: 10, sm: 11, md: 12, lg: 13, xl: 14, "2xl": 15, "3xl": 18, "4xl": 20, "5xl": 24,
} as const;

export const control = {
  minHeight: 40,
  paddingX: 12,
  paddingY: 8,
  borderRadius: br.md,
  fontSize: fs.lg,
  border: "1px solid var(--border)",
  background: "var(--bg-card)",
  color: "var(--text-primary)",
  outline: "none",
} as const;

export const panel = {
  background: "var(--bg-card)",
  border: "1px solid var(--border)",
  borderRadius: br.xl,
  padding: sp.xl,
  boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
} as const;

export const grids = {
  kpis: "repeat(auto-fit, minmax(220px, 1fr))",
  content: "minmax(0, 1.35fr) minmax(300px, 0.65fr)",
  sidePanel: "minmax(0, 1fr) 320px",
  statTiles: "repeat(auto-fit, minmax(180px, 1fr))",
  form2: "1fr 1fr",
  form4: "repeat(4, 1fr)",
  formAuto: "repeat(auto-fit, minmax(170px, 1fr))",
} as const;

export const detailLink = {
  minHeight: 34,
  padding: "7px 10px",
  borderRadius: br.md,
  border: "1px solid var(--border)",
  background: "var(--bg-card)",
  color: "var(--text-secondary)",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: sp.md,
  fontSize: fs.md,
  fontWeight: 750,
  textDecoration: "none",
} as const;

export const th = {
  padding: "11px 14px",
  color: "var(--text-muted)",
  fontSize: fs.sm,
  fontWeight: 650,
  textTransform: "uppercase" as const,
  whiteSpace: "nowrap" as const,
  textAlign: "left" as const,
};

export const td = {
  padding: "10px 14px",
};

export const responsiveStack = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: sp.xl,
  flexWrap: "wrap" as const,
};
