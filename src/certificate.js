/**
 * Pure HTML5 Canvas Ranger Completion Certificate generator.
 * Works cleanly across desktop and mobile browsers with zero external dependencies.
 */

function sanitizeFilenamePart(str) {
  return String(str || 'ranger')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'ranger';
}

function drawOakleafEmblem(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Outer engraved medallion ring
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fillStyle = '#18291d';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#c89f44';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(229, 200, 122, 0.72)';
  ctx.stroke();
  ctx.setLineDash([]);

  // Silver/Gold Oakleaf silhouette
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.bezierCurveTo(10, -18, 18, -14, 15, -4);
  ctx.bezierCurveTo(22, 0, 20, 12, 10, 15);
  ctx.bezierCurveTo(13, 21, 7, 26, 2, 24);
  ctx.lineTo(2, 32);
  ctx.lineTo(-2, 32);
  ctx.lineTo(-2, 24);
  ctx.bezierCurveTo(-7, 26, -13, 21, -10, 15);
  ctx.bezierCurveTo(-20, 12, -22, 0, -15, -4);
  ctx.bezierCurveTo(-18, -14, -10, -18, 0, -28);
  ctx.closePath();

  const grad = ctx.createLinearGradient(-16, -26, 16, 28);
  grad.addColorStop(0, '#f4e3a8');
  grad.addColorStop(0.5, '#d6b25c');
  grad.addColorStop(1, '#a98234');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#6c5019';
  ctx.stroke();

  // Center leaf vein
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(0, 24);
  ctx.strokeStyle = 'rgba(92, 66, 18, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

function drawWaxSeal(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const r = i % 2 === 0 ? 36 : 32;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  const g = ctx.createRadialGradient(-8, -8, 4, 0, 0, 38);
  g.addColorStop(0, '#c84238');
  g.addColorStop(1, '#7c1e18');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#5a130e';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(248, 212, 160, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#f5d7a3';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ARALUEN', 0, -4);
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillText('CORPS', 0, 10);
  ctx.restore();
}

function drawCornerFlourish(ctx, x, y, flipX, flipY) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX, flipY);
  ctx.strokeStyle = '#b48d3c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.lineTo(0, 0);
  ctx.lineTo(46, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(10, 34);
  ctx.lineTo(10, 10);
  ctx.lineTo(34, 10);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(54, 92, 58, 0.8)';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(10, 10, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#c89f44';
  ctx.fill();
  ctx.restore();
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}

export function formatPlayersDisplay(players = []) {
  const clean = (Array.isArray(players) ? players : [players])
    .map((n) => String(n || '').trim())
    .filter(Boolean);
  if (clean.length === 0) return 'Will';
  if (clean.length === 1) return clean[0];
  return `${clean[0]} & ${clean[1]}`;
}

export function renderCertificateCanvas(canvas, data) {
  if (!canvas) return;
  const W = 1400;
  const H = 980;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Aged parchment background
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 120, W * 0.5, H * 0.5, W * 0.65);
  bg.addColorStop(0, '#fbf5e4');
  bg.addColorStop(0.65, '#f0e4c6');
  bg.addColorStop(1, '#dfd0ab');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle parchment grain speckles
  ctx.fillStyle = 'rgba(116, 94, 52, 0.05)';
  for (let i = 0; i < 320; i++) {
    const gx = ((i * 397) % W);
    const gy = ((i * 613) % H);
    ctx.fillRect(gx, gy, (i % 4) + 1, (i % 3) + 1);
  }

  // 2. Ornate outer & inner borders
  ctx.strokeStyle = '#2d4732';
  ctx.lineWidth = 10;
  ctx.strokeRect(32, 32, W - 64, H - 64);

  ctx.strokeStyle = '#c59d45';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  ctx.strokeStyle = 'rgba(45, 71, 50, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(60, 60, W - 120, H - 120);

  drawCornerFlourish(ctx, 68, 68, 1, 1);
  drawCornerFlourish(ctx, W - 68, 68, -1, 1);
  drawCornerFlourish(ctx, 68, H - 68, 1, -1);
  drawCornerFlourish(ctx, W - 68, H - 68, -1, -1);

  // 3. Crest & Header
  drawOakleafEmblem(ctx, W / 2, 146, 1.05);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#3c5c40';
  ctx.font = '700 20px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText("CORPS OF KING'S RANGERS  ·  REDMONT FIEF, ARALUEN", W / 2, 232);

  ctx.fillStyle = '#1d2d20';
  ctx.font = '700 54px "Palatino Linotype", Georgia, serif';
  ctx.fillText('Ranger Certificate of Mastery', W / 2, 298);

  // Ornamental divider
  ctx.strokeStyle = '#c59d45';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.25, 326);
  ctx.lineTo(W * 0.75, 326);
  ctx.stroke();

  // 4. Recipient Name(s)
  const recipientLine = formatPlayersDisplay(data.players);
  ctx.fillStyle = '#534a39';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText(
    data.isCoop ? 'Awarded jointly in brotherhood to King’s Rangers' : 'Awarded with honor to King’s Ranger',
    W / 2,
    376
  );

  // Auto-scale name font if two long names are entered
  const nameFontSize = recipientLine.length > 26 ? 48 : recipientLine.length > 18 ? 58 : 68;
  ctx.fillStyle = '#183020';
  ctx.font = `700 ${nameFontSize}px "Palatino Linotype", Georgia, serif`;
  ctx.fillText(recipientLine, W / 2, 452);

  // Gold underline beneath player name(s)
  ctx.strokeStyle = 'rgba(197, 157, 69, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(W * 0.22, 474);
  ctx.lineTo(W * 0.78, 474);
  ctx.stroke();

  // 5. Citation text
  ctx.fillStyle = '#332d22';
  ctx.font = '23px "Palatino Linotype", Georgia, serif';
  ctx.fillText(
    'For completing the Final Episode — The Silver Oakleaf Trial at Castle Redmont',
    W / 2,
    522
  );
  ctx.fillStyle = '#524938';
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText(
    'and defending Redmont Forest, Castle Redmont, Baron’s Outpost, Wargal Pass, and the Skandian Coast.',
    W / 2,
    556
  );

  // 6. Summary Cards (4 clean metrics boxes)
  const modeText = data.isCoop ? 'Co-op Multiplayer' : 'Singleplayer';
  const dateText = data.dateLabel || new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  const campaignText = `${data.completedCampaign || 0}/${data.totalCampaign || 28} Missions · ${data.oakleaves || 0} Oakleaves`;
  const bonusText = data.earnedFinalOakleaf ? 'Silver Oakleaf Bonus Earned ✦' : `Stealth: ${data.stealthRating || 'RANGER'} · ${data.clearTime || '0:00'}`;

  const boxes = [
    { label: 'MODE', value: modeText },
    { label: 'COMPLETION DATE', value: dateText },
    { label: 'CAMPAIGN SUMMARY', value: campaignText },
    { label: 'FINAL EPISODE RECORD', value: bonusText }
  ];

  const boxW = 285;
  const boxH = 104;
  const gap = 22;
  const startX = (W - (boxes.length * boxW + (boxes.length - 1) * gap)) / 2;
  const boxY = 602;

  boxes.forEach((b, i) => {
    const bx = startX + i * (boxW + gap);
    ctx.fillStyle = 'rgba(26, 44, 30, 0.08)';
    ctx.strokeStyle = 'rgba(148, 120, 58, 0.52)';
    ctx.lineWidth = 1.8;
    drawRoundedRect(ctx, bx, boxY, boxW, boxH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5a6e54';
    ctx.font = '700 13px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(b.label, bx + boxW / 2, boxY + 32);

    ctx.fillStyle = '#1f2d21';
    ctx.font = '700 18px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(b.value, bx + boxW / 2, boxY + 68);
  });

  // 7. Signatures & Red Wax Seal
  const sigY = 824;
  ctx.strokeStyle = '#5c523f';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(180, sigY);
  ctx.lineTo(500, sigY);
  ctx.moveTo(W - 500, sigY);
  ctx.lineTo(W - 180, sigY);
  ctx.stroke();

  ctx.fillStyle = '#243527';
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText('Halt', 340, sigY - 14);
  ctx.fillText('Baron Arald', W - 340, sigY - 14);

  ctx.fillStyle = '#5a503e';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('RANGER COMMANDANT · REDMONT FIEF', 340, sigY + 24);
  ctx.fillText('LORD OF CASTLE REDMONT', W - 340, sigY + 24);

  drawWaxSeal(ctx, W / 2, sigY - 4);
}

export function downloadCertificatePng(canvas, data) {
  if (!canvas) return;
  const slug = sanitizeFilenamePart(formatPlayersDisplay(data?.players));
  const filename = `ranger-certificate-${slug}.png`;

  const triggerHref = (href, revoke = false) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (revoke) {
      setTimeout(() => URL.revokeObjectURL(href), 2000);
    }
  };

  if (typeof canvas.toBlob === 'function') {
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        triggerHref(url, true);
      } else {
        triggerHref(canvas.toDataURL('image/png'), false);
      }
    }, 'image/png');
  } else {
    triggerHref(canvas.toDataURL('image/png'), false);
  }
}

export function buildCertificateSummaryText(data) {
  const names = formatPlayersDisplay(data.players);
  const mode = data.isCoop ? 'Co-op Multiplayer' : 'Singleplayer';
  const dateLabel = data.dateLabel || new Date().toLocaleDateString();
  const lines = [
    "Shadow of Redmont Forest — Ranger's Apprentice Completion Certificate",
    `Ranger(s): ${names}`,
    `Mode: ${mode}`,
    `Date: ${dateLabel}`,
    `Final Episode: The Silver Oakleaf Trial (${data.earnedFinalOakleaf ? 'Bonus Oakleaf Earned' : 'Completed'})`,
    `Campaign Progress: ${data.completedCampaign || 0}/${data.totalCampaign || 28} Missions | ${data.oakleaves || 0} Golden Oakleaves`,
    `Final Stats: ${data.banditsDown || 0} Hostiles Down | ${data.headshots || 0} Headshots | Stealth: ${data.stealthRating || 'RANGER'} | Time: ${data.clearTime || '0:00'}`
  ];
  return lines.join('\n');
}
