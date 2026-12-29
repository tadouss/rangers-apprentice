/**
 * Pure HTML5 Canvas Ranger Completion Certificate generator with 4 unlockable variants.
 * Works cleanly across desktop and mobile browsers with zero external dependencies.
 */

export const CERTIFICATE_VARIANTS = {
  standard: {
    id: 'standard',
    label: 'Standard Oakleaf',
    shortTag: 'Standard',
    title: 'Ranger Certificate of Mastery',
    headerLine: "CORPS OF KING'S RANGERS  ·  REDMONT FIEF, ARALUEN",
    citation: 'For completing the Final Episode — The Silver Oakleaf Trial at Castle Redmont',
    subCitation:
      'and defending Redmont Forest, Castle Redmont, Baron’s Outpost, Wargal Pass, and the Skandian Coast.',
    sealTop: 'ARALUEN',
    sealBottom: 'OAKLEAF',
    bgStops: ['#fbf5e4', '#f0e4c6', '#dfd0ab'],
    outerBorder: '#2d4732',
    accentBorder: '#c59d45',
    innerBorder: 'rgba(45, 71, 50, 0.45)',
    headerColor: '#3c5c40',
    titleColor: '#1d2d20',
    nameColor: '#183020',
    sealStops: ['#c84238', '#7c1e18'],
    sealStroke: '#5a130e',
    medallionBg: '#18291d',
    leafStops: ['#f4e3a8', '#d6b25c', '#a98234']
  },
  shadow: {
    id: 'shadow',
    label: 'Silent Shadow',
    shortTag: 'Stealth',
    title: 'Silent Shadow Commendation',
    headerLine: "UNSEEN ORDER OF KING'S RANGERS  ·  CLOAK & SHADOW",
    citation: 'For completing The Silver Oakleaf Trial unseen beneath the mottled cloak',
    subCitation:
      'moving like smoke through Castle Redmont with discipline, silence, and zero full alarms.',
    sealTop: 'UNSEEN',
    sealBottom: 'SHADOW',
    bgStops: ['#f0f5f2', '#dfeae4', '#cbd9d2'],
    outerBorder: '#1a2e2c',
    accentBorder: '#68b4a0',
    innerBorder: 'rgba(26, 46, 44, 0.42)',
    headerColor: '#24594d',
    titleColor: '#132422',
    nameColor: '#102e29',
    sealStops: ['#2b6e60', '#133a33'],
    sealStroke: '#0b241f',
    medallionBg: '#112423',
    leafStops: ['#dcf7ee', '#82d4be', '#3e8c78']
  },
  longbow: {
    id: 'longbow',
    label: 'Master of the Longbow',
    shortTag: 'Marksman',
    title: 'Master of the Longbow',
    headerLine: "ROYAL ARCHERY CITATION  ·  KING'S RANGER MARKSMANSHIP",
    citation: 'For unmatched Longbow & Saxe Knife precision during The Silver Oakleaf Trial',
    subCitation:
      'commanding crosswind, elevation, and steel with the poise of a full King’s Ranger.',
    sealTop: "KING'S",
    sealBottom: 'ARCHER',
    bgStops: ['#fdf7e2', '#f3e4b8', '#e2cc92'],
    outerBorder: '#4e3514',
    accentBorder: '#d69c32',
    innerBorder: 'rgba(78, 53, 20, 0.42)',
    headerColor: '#7a5216',
    titleColor: '#2c1d0a',
    nameColor: '#362108',
    sealStops: ['#d49428', '#80520d'],
    sealStroke: '#523306',
    medallionBg: '#2b1d0b',
    leafStops: ['#fff0b8', '#e6b84c', '#a8741a']
  },
  brotherhood: {
    id: 'brotherhood',
    label: 'Brotherhood / Co-op Bond',
    shortTag: 'Co-op Bond',
    title: 'Order of the Ranger Brotherhood',
    headerLine: "JOINT CO-OP COMMENDATION  ·  RANGER BROTHERHOOD OF ARALUEN",
    citation: 'Awarded jointly in Brotherhood for conquering The Silver Oakleaf Trial together',
    subCitation:
      'standing shoulder to shoulder across all five fiefs in true two-Ranger camaraderie.',
    sealTop: 'CO-OP',
    sealBottom: 'BOND',
    bgStops: ['#f4f3ea', '#e4e6dc', '#cfd6d2'],
    outerBorder: '#1f3654',
    accentBorder: '#c8a148',
    innerBorder: 'rgba(31, 54, 84, 0.44)',
    headerColor: '#254a75',
    titleColor: '#15253a',
    nameColor: '#142c4a',
    sealStops: ['#2c5c94', '#163254'],
    sealStroke: '#0d1f36',
    medallionBg: '#162942',
    leafStops: ['#f5e7b5', '#d9b45a', '#9c7828']
  }
};

export const VARIANT_ORDER = ['standard', 'shadow', 'longbow', 'brotherhood'];

function sanitizeFilenamePart(str) {
  return String(str || 'ranger')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'ranger';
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

function drawOakleafEmblem(ctx, cx, cy, scale, variant) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Outer engraved medallion ring
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fillStyle = variant.medallionBg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = variant.accentBorder;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(229, 200, 122, 0.72)';
  ctx.stroke();
  ctx.setLineDash([]);

  // Optional crossed arrows behind crest for Longbow Mastery variant
  if (variant.id === 'longbow') {
    ctx.strokeStyle = 'rgba(246, 214, 120, 0.8)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-26, 22);
    ctx.lineTo(26, -22);
    ctx.moveTo(26, 22);
    ctx.lineTo(-26, -22);
    ctx.stroke();
  }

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
  grad.addColorStop(0, variant.leafStops[0]);
  grad.addColorStop(0.5, variant.leafStops[1]);
  grad.addColorStop(1, variant.leafStops[2]);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#5c4316';
  ctx.stroke();

  // Center leaf vein
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(0, 24);
  ctx.strokeStyle = 'rgba(72, 52, 16, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

function drawWaxSeal(ctx, cx, cy, variant) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const r = i % 2 === 0 ? 37 : 33;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  const g = ctx.createRadialGradient(-8, -8, 4, 0, 0, 39);
  g.addColorStop(0, variant.sealStops[0]);
  g.addColorStop(1, variant.sealStops[1]);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = variant.sealStroke;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 25, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(248, 224, 178, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#f8e4bd';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(variant.sealTop, 0, -5);
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillText(variant.sealBottom, 0, 10);
  ctx.restore();
}

function drawCornerFlourish(ctx, x, y, flipX, flipY, variant) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX, flipY);
  ctx.strokeStyle = variant.accentBorder;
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
  ctx.strokeStyle = variant.outerBorder;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(10, 10, 4, 0, Math.PI * 2);
  ctx.fillStyle = variant.accentBorder;
  ctx.fill();
  ctx.restore();
}

export function formatPlayersDisplay(players = []) {
  const clean = (Array.isArray(players) ? players : [players])
    .map((n) => String(n || '').trim())
    .filter(Boolean);
  if (clean.length === 0) return 'Will';
  if (clean.length === 1) return clean[0];
  return `${clean[0]} & ${clean[1]}`;
}

export function evaluateUnlockedVariants(certData, existingVariants = []) {
  const unlocked = new Set(Array.isArray(existingVariants) ? existingVariants : []);
  unlocked.add('standard');

  if (certData) {
    if (certData.stealthRating === 'GHOST' || certData.alerts === 0 || (certData.stealthHits || 0) >= 2) {
      unlocked.add('shadow');
    }
    if (
      (certData.headshots || 0) >= 2 ||
      certData.earnedFinalOakleaf ||
      certData.litByArrow ||
      (certData.accuracyPct || 0) >= 45
    ) {
      unlocked.add('longbow');
    }
    if (certData.isCoop) {
      unlocked.add('brotherhood');
    }
  }

  return VARIANT_ORDER.filter((id) => unlocked.has(id));
}

export function pickDefaultVariant(certData, unlockedIds = ['standard']) {
  if (certData?.isCoop && unlockedIds.includes('brotherhood')) return 'brotherhood';
  if ((certData?.stealthRating === 'GHOST' || certData?.alerts === 0) && unlockedIds.includes('shadow')) return 'shadow';
  if (unlockedIds.includes('longbow')) return 'longbow';
  return 'standard';
}

export function getVariantMeta(variantId) {
  return CERTIFICATE_VARIANTS[variantId] || CERTIFICATE_VARIANTS.standard;
}

export function renderCertificateCanvas(canvas, data, variantId = null) {
  if (!canvas) return;
  const W = 1400;
  const H = 980;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const variant = getVariantMeta(variantId || data?.selectedVariant || 'standard');

  // 1. Parchment background tailored to variant
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 120, W * 0.5, H * 0.5, W * 0.65);
  bg.addColorStop(0, variant.bgStops[0]);
  bg.addColorStop(0.65, variant.bgStops[1]);
  bg.addColorStop(1, variant.bgStops[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle parchment grain speckles
  ctx.fillStyle = 'rgba(116, 94, 52, 0.045)';
  for (let i = 0; i < 320; i++) {
    const gx = (i * 397) % W;
    const gy = (i * 613) % H;
    ctx.fillRect(gx, gy, (i % 4) + 1, (i % 3) + 1);
  }

  // 2. Ornate outer & inner borders
  ctx.strokeStyle = variant.outerBorder;
  ctx.lineWidth = 10;
  ctx.strokeRect(32, 32, W - 64, H - 64);

  ctx.strokeStyle = variant.accentBorder;
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  ctx.strokeStyle = variant.innerBorder;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(60, 60, W - 120, H - 120);

  drawCornerFlourish(ctx, 68, 68, 1, 1, variant);
  drawCornerFlourish(ctx, W - 68, 68, -1, 1, variant);
  drawCornerFlourish(ctx, 68, H - 68, 1, -1, variant);
  drawCornerFlourish(ctx, W - 68, H - 68, -1, -1, variant);

  // 3. Crest, Variant Ribbon & Header
  drawOakleafEmblem(ctx, W / 2, 144, 1.05, variant);

  ctx.textAlign = 'center';
  ctx.fillStyle = variant.headerColor;
  ctx.font = '700 19px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillText(variant.headerLine, W / 2, 228);

  ctx.fillStyle = variant.titleColor;
  ctx.font = '700 52px "Palatino Linotype", Georgia, serif';
  ctx.fillText(variant.title, W / 2, 294);

  // Ornamental divider
  ctx.strokeStyle = variant.accentBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.24, 322);
  ctx.lineTo(W * 0.76, 322);
  ctx.stroke();

  // 4. Recipient Name(s)
  const recipientLine = formatPlayersDisplay(data.players);
  ctx.fillStyle = '#534a39';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText(
    data.isCoop ? 'Awarded jointly in brotherhood to King’s Rangers' : 'Awarded with honor to King’s Ranger',
    W / 2,
    372
  );

  const nameFontSize = recipientLine.length > 26 ? 48 : recipientLine.length > 18 ? 58 : 68;
  ctx.fillStyle = variant.nameColor;
  ctx.font = `700 ${nameFontSize}px "Palatino Linotype", Georgia, serif`;
  ctx.fillText(recipientLine, W / 2, 448);

  // Accent underline beneath player name(s)
  ctx.strokeStyle = variant.accentBorder;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(W * 0.22, 470);
  ctx.lineTo(W * 0.78, 470);
  ctx.stroke();

  // 5. Citation text
  ctx.fillStyle = '#332d22';
  ctx.font = '23px "Palatino Linotype", Georgia, serif';
  ctx.fillText(variant.citation, W / 2, 518);
  ctx.fillStyle = '#524938';
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillText(variant.subCitation, W / 2, 552);

  // 6. Summary Cards (4 clean metrics boxes)
  const modeText = data.isCoop ? 'Co-op Multiplayer' : 'Singleplayer';
  const dateText =
    data.dateLabel || new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  const campaignText = `${data.completedCampaign || 0}/${data.totalCampaign || 28} Missions · ${data.oakleaves || 0} Oakleaves`;
  const styleRecord = `${variant.label} · ${data.clearTime || '0:00'}`;

  const boxes = [
    { label: 'MODE', value: modeText },
    { label: 'COMPLETION DATE', value: dateText },
    { label: 'CAMPAIGN SUMMARY', value: campaignText },
    { label: 'CERTIFICATE SEAL', value: styleRecord }
  ];

  const boxW = 288;
  const boxH = 104;
  const gap = 20;
  const startX = (W - (boxes.length * boxW + (boxes.length - 1) * gap)) / 2;
  const boxY = 598;

  boxes.forEach((b, i) => {
    const bx = startX + i * (boxW + gap);
    ctx.fillStyle = 'rgba(26, 44, 30, 0.075)';
    ctx.strokeStyle = variant.accentBorder;
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, bx, boxY, boxW, boxH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = variant.headerColor;
    ctx.font = '700 13px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(b.label, bx + boxW / 2, boxY + 32);

    ctx.fillStyle = variant.titleColor;
    ctx.font = '700 17px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(b.value, bx + boxW / 2, boxY + 68);
  });

  // 7. Signatures & Variant Wax Seal
  const sigY = 824;
  ctx.strokeStyle = '#5c523f';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(180, sigY);
  ctx.lineTo(500, sigY);
  ctx.moveTo(W - 500, sigY);
  ctx.lineTo(W - 180, sigY);
  ctx.stroke();

  ctx.fillStyle = variant.titleColor;
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText('Halt', 340, sigY - 14);
  ctx.fillText('Baron Arald', W - 340, sigY - 14);

  ctx.fillStyle = '#5a503e';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('RANGER COMMANDANT · REDMONT FIEF', 340, sigY + 24);
  ctx.fillText('LORD OF CASTLE REDMONT', W - 340, sigY + 24);

  drawWaxSeal(ctx, W / 2, sigY - 4, variant);
}

export function downloadCertificatePng(canvas, data, variantId = null) {
  if (!canvas) return;
  const variant = getVariantMeta(variantId || data?.selectedVariant || 'standard');
  const slug = sanitizeFilenamePart(formatPlayersDisplay(data?.players));
  const filename = `ranger-certificate-${variant.id}-${slug}.png`;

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

export function buildCertificateSummaryText(data, variantId = null) {
  const variant = getVariantMeta(variantId || data?.selectedVariant || 'standard');
  const names = formatPlayersDisplay(data.players);
  const mode = data.isCoop ? 'Co-op Multiplayer' : 'Singleplayer';
  const dateLabel = data.dateLabel || new Date().toLocaleDateString();
  const lines = [
    `Shadow of Redmont Forest — ${variant.title}`,
    `Certificate Variant: ${variant.label} (Seal: ${variant.sealTop} ${variant.sealBottom})`,
    `Ranger(s): ${names}`,
    `Mode: ${mode}`,
    `Date: ${dateLabel}`,
    `Final Episode: The Silver Oakleaf Trial (${data.earnedFinalOakleaf ? 'Bonus Oakleaf Earned' : 'Completed'})`,
    `Campaign Progress: ${data.completedCampaign || 0}/${data.totalCampaign || 28} Missions | ${data.oakleaves || 0} Golden Oakleaves`,
    `Final Stats: ${data.banditsDown || 0} Hostiles Down | ${data.headshots || 0} Headshots | Stealth: ${data.stealthRating || 'RANGER'} | Time: ${data.clearTime || '0:00'}`
  ];
  return lines.join('\n');
}
