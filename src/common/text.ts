import { COLORS, FONTS, type Layout } from './theme'
import { visibility, type Span } from './timeline'

export type Series = { number: string; title: string }
export type Caption = Span & { main: string; sub: string }

type TextStyle = {
  font: keyof typeof FONTS
  place: { size: number; y: number }
  color: string
  align?: CanvasTextAlign
  // Letter spacing relative to the font size
  spacing?: number
  alpha: number
}

function drawText(ctx: CanvasRenderingContext2D, text: string, x: number, style: TextStyle): void {
  const { size, y } = style.place
  ctx.save()
  ctx.globalAlpha = style.alpha
  ctx.font = FONTS[style.font].replace('{size}', String(size))
  ctx.letterSpacing = `${(style.spacing ?? 0) * size}px`
  ctx.textAlign = style.align ?? 'left'
  ctx.fillStyle = style.color
  ctx.fillText(text, x, y)
  ctx.restore()
}

function seriesLabel(series: Series): string {
  return `OPTICAL ILLUSION  —  No.${series.number}`
}

export function drawBackground(ctx: CanvasRenderingContext2D, layout: Layout): void {
  ctx.fillStyle = COLORS.background
  ctx.fillRect(0, 0, layout.width, layout.height)
}

export function drawTitleCard(ctx: CanvasRenderingContext2D, layout: Layout, series: Series, alpha: number): void {
  const center = layout.width / 2
  const label = { font: 'label', place: layout.cardLabel, color: COLORS.subtext, spacing: 0.3 } as const
  drawText(ctx, seriesLabel(series), center, { ...label, align: 'center', alpha })
  const title = { font: 'title', place: layout.cardTitle, color: COLORS.gray } as const
  drawText(ctx, series.title, center, { ...title, align: 'center', alpha })
}

export function drawHeader(ctx: CanvasRenderingContext2D, layout: Layout, series: Series, alpha: number): void {
  const label = { font: 'label', place: layout.headerLabel, color: COLORS.faint, spacing: 0.25 } as const
  drawText(ctx, seriesLabel(series), layout.left, { ...label, alpha })
  const title = { font: 'title', place: layout.headerTitle, color: COLORS.faint } as const
  drawText(ctx, series.title, layout.right, { ...title, align: 'right', alpha })
}

export function drawCaption(ctx: CanvasRenderingContext2D, layout: Layout, caption: Caption, seconds: number): void {
  const common = { font: 'japanese', spacing: 0.03, alpha: visibility(seconds, caption) } as const
  drawText(ctx, caption.main, layout.left, { ...common, place: layout.captionMain, color: COLORS.text })
  drawText(ctx, caption.sub, layout.left, { ...common, place: layout.captionSub, color: COLORS.subtext })
}

export function drawClosing(
  ctx: CanvasRenderingContext2D,
  layout: Layout,
  { series, message, alpha }: { series: Series; message: string; alpha: number },
): void {
  const center = layout.width / 2
  const common = { align: 'center', alpha } as const
  const text = { font: 'japanese', place: layout.closingMessage, color: COLORS.text, spacing: 0.05 } as const
  drawText(ctx, message, center, { ...text, ...common })
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.fillStyle = COLORS.terracotta
  const { size } = layout.closingLabel
  ctx.fillRect(center - size * 1.6, layout.closingRule, size * 3.2, size / 12)
  ctx.restore()
  const label = { font: 'label', place: layout.closingLabel, color: COLORS.subtext, spacing: 0.25 } as const
  drawText(ctx, seriesLabel(series), center, { ...label, ...common })
}
