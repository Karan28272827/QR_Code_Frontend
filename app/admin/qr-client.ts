// frontend/app/admin/qr-client.ts
export function normalizeSvg(svgString: string, targetSizePx = 2000) {
  // Ensure viewBox exists and set width/height to targetSizePx for engraver
  // If svg already has viewBox, we keep it. Otherwise, try to add one.
  let svg = svgString;
  if (!svg.includes("viewBox")) {
    // try to infer width/height and add viewBox
    const wMatch = svg.match(/width="([^"]+)"/);
    const hMatch = svg.match(/height="([^"]+)"/);
    if (wMatch && hMatch) {
      const w = parseFloat(wMatch[1]);
      const h = parseFloat(hMatch[1]);
      if (!Number.isNaN(w) && !Number.isNaN(h)) {
        svg = svg.replace("<svg", `<svg viewBox="0 0 ${w} ${h}"`);
      }
    } else {
      // fallback: add generic viewBox
      svg = svg.replace("<svg", `<svg viewBox="0 0 ${targetSizePx} ${targetSizePx}"`);
    }
  }
  // ensure width/height present and set to target pixels
  svg = svg.replace(/width="[^"]+"/, `width="${targetSizePx}px"`);
  svg = svg.replace(/height="[^"]+"/, `height="${targetSizePx}px"`);
  if (!svg.includes('width=')) {
    svg = svg.replace("<svg", `<svg width="${targetSizePx}px" height="${targetSizePx}px"`);
  }
  return svg;
}
