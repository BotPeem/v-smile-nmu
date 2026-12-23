import { AssessmentResult, DimensionKey, DimensionScore } from '../types/assessment';

const FONT_STACK = "'Prompt', 'Noto Sans Thai', 'Inter', system-ui, sans-serif";

const TRIAGE_EXPORT: Record<
  AssessmentResult['overallTriage'],
  {
    label: string;
    accent: string;
    bg: string;
    border: string;
    text: string;
    cloudFill: string;
    cloudStroke: string;
  }
> = {
  normal: {
    label: 'สรุปเกณฑ์เบื้องต้น: ปกติ (สุขภาพใจแข็งแรง)',
    accent: '#1EC98F',
    bg: '#E8FBF3',
    border: '#7CE4C0',
    text: '#108960',
    cloudFill: '#B9F4DC',
    cloudStroke: '#1EC98F',
  },
  mild: {
    label: 'สรุปเกณฑ์เบื้องต้น: เฝ้าระวังเล็กน้อย (ควรพักผ่อนดูแลใจ)',
    accent: '#FFBC2C',
    bg: '#FFF8E1',
    border: '#FFE08A',
    text: '#B47A00',
    cloudFill: '#FFE69C',
    cloudStroke: '#FFBC2C',
  },
  moderate: {
    label: 'สรุปเกณฑ์เบื้องต้น: ควรได้รับคำปรึกษาจากผู้เชี่ยวชาญ',
    accent: '#FF5E78',
    bg: '#FFF0F3',
    border: '#FFB6C3',
    text: '#D83B57',
    cloudFill: '#FFC2CD',
    cloudStroke: '#FF5E78',
  },
  severe: {
    label: 'สรุปเกณฑ์เบื้องต้น: ควรได้รับการดูแลเร่งด่วน (พร้อมช่วยเสมอ)',
    accent: '#E03E5A',
    bg: '#FFF0F3',
    border: '#FF8DA1',
    text: '#B91C3A',
    cloudFill: '#FFC2CD',
    cloudStroke: '#E03E5A',
  },
};

const SEVERITY_EXPORT: Record<
  DimensionScore['severity'],
  { bar: string; pillBg: string; pillText: string }
> = {
  normal: { bar: '#1EC98F', pillBg: '#E8FBF3', pillText: '#108960' },
  mild: { bar: '#FFBC2C', pillBg: '#FFF8E1', pillText: '#B47A00' },
  moderate: { bar: '#F97316', pillBg: '#FFF4E8', pillText: '#C2410C' },
  severe: { bar: '#FF5E78', pillBg: '#FFF0F3', pillText: '#D83B57' },
};

const DIMENSION_META_EXPORT: Record<DimensionKey, { code: string; hint: string }> = {
  q2: { code: '2Q', hint: 'คัดกรองซึมเศร้าเบื้องต้น 0-2 ข้อ (0 = ปกติ, ≥1 = แนะนำทำ 9Q)' },
  q9: { code: '9Q', hint: 'ประเมินซึมเศร้า 0-27 (<7 ปกติ, 7-12 น้อย, 13-18 ปานกลาง, ≥19 รุนแรง)' },
  q8: { code: '8Q', hint: 'ประเมินความเสี่ยง 0-52 (0 ไม่มีแนวโน้ม, 1-8 น้อย, 9-16 ปานกลาง, ≥17 รุนแรง)' },
  st5: { code: 'ST-5', hint: 'ความเครียด 0-15 (0-4 น้อย, 5-7 ปานกลาง, 8-15 มากถึงมากที่สุด)' },
  who5: { code: 'WHO-5', hint: 'คะแนน 0-25 (ค่ายิ่งสูงยิ่งสุขภาวะทางใจดี)' },
  cbi: { code: 'CBI', hint: 'สัดส่วน 0-100% (ค่ายิ่งต่ำยิ่งมีพลังใจ)' },
  gad7: { code: 'GAD-7', hint: 'คะแนน 0-21 (ค่ายิ่งต่ำยิ่งสงบ)' },
};

function segmentTextTokens(text: string): string[] {
  const intlAny = Intl as unknown as {
    Segmenter?: new (
      locale: string,
      options: { granularity: 'word' | 'grapheme' }
    ) => { segment: (input: string) => Iterable<{ segment: string }> };
  };
  if (typeof intlAny.Segmenter === 'function') {
    const segmenter = new intlAny.Segmenter('th', { granularity: 'word' });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return text.split(/(\s+)/);
}

function wrapThaiText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const tokens = segmentTextTokens(text);
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const candidate = current + token;
    if (ctx.measureText(candidate).width <= maxWidth || current.length === 0) {
      current = candidate;
    } else {
      lines.push(current.trim());
      if (lines.length === maxLines - 1) {
        const rest = tokens.slice(i).join('').trim();
        if (rest) lines.push(rest);
        return lines;
      }
      current = token.trimStart();
    }
  }

  if (current.trim().length > 0 && lines.length < maxLines) {
    lines.push(current.trim());
  }

  return lines.slice(0, maxLines);
}

// Kawaii Nong Fuku Owl mascot matching triage scarf color
function drawMiniOwlMascot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scarfFill: string,
  scarfStroke: string
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(29, 29, 31, 0.08)';
  ctx.beginPath();
  ctx.ellipse(0, 31, 24, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny yellow feet
  ctx.fillStyle = '#FFBC2C';
  ctx.strokeStyle = '#2C3A47';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-9, 26, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.ellipse(9, 26, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cream round owl body + ear tufts
  ctx.fillStyle = '#FAF3E8';
  ctx.strokeStyle = '#2C3A47';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 2, 24, 25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ear tufts
  ctx.beginPath();
  ctx.moveTo(-18, -14);
  ctx.quadraticCurveTo(-22, -26, -10, -21);
  ctx.moveTo(18, -14);
  ctx.quadraticCurveTo(22, -26, 10, -21);
  ctx.fill();
  ctx.stroke();

  // Cute knitted scarf matching triage color
  ctx.fillStyle = scarfFill;
  ctx.strokeStyle = scarfStroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-22, 3, 44, 10, 5);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(8, 10, 8, 12, 3);
  ctx.fill();
  ctx.stroke();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(255, 94, 120, 0.34)';
  ctx.beginPath();
  ctx.ellipse(-13, -1, 4.5, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(13, -1, 4.5, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Starry owl eyes
  ctx.fillStyle = '#2C3A47';
  ctx.beginPath();
  ctx.arc(-8, -7, 4.2, 0, Math.PI * 2);
  ctx.arc(8, -7, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-6.8, -8.3, 1.4, 0, Math.PI * 2);
  ctx.arc(9.2, -8.3, 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Cute yellow beak
  ctx.fillStyle = '#FFBC2C';
  ctx.strokeStyle = '#2C3A47';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(3.8, -1.5);
  ctx.lineTo(0, 2);
  ctx.lineTo(-3.8, -1.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawShieldBadge(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#1EC98F';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(9, -6);
  ctx.lineTo(9, 1);
  ctx.quadraticCurveTo(9, 8, 0, 12);
  ctx.quadraticCurveTo(-9, 8, -9, 1);
  ctx.lineTo(-9, -6);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, 1);
  ctx.lineTo(-1, 4);
  ctx.lineTo(5, -3);
  ctx.stroke();
  ctx.restore();
}

export function generateCardCanvas(result: AssessmentResult): HTMLCanvasElement {
  const scale = 2; // Crisp Retina 2x PNG
  const width = 800;
  const dimCount = result.dimensions.length;
  const dimBlockHeight = 96;
  const headerAndSummaryHeight = 368;
  const footerHeight = 178;
  const height = headerAndSummaryHeight + dimCount * dimBlockHeight + footerHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.scale(scale, scale);

  const triage = TRIAGE_EXPORT[result.overallTriage];

  // 1. Warm Cream Kodomamo Outer Backdrop with joyful corner color splashes
  ctx.fillStyle = '#FAF3E3';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = 'rgba(30, 201, 143, 0.16)';
  ctx.beginPath();
  ctx.arc(width - 36, 36, 125, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 188, 44, 0.18)';
  ctx.beginPath();
  ctx.arc(36, height - 36, 125, 0, Math.PI * 2);
  ctx.fill();

  // Main Crisp White Card Surface
  const pad = 28;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;

  ctx.save();
  ctx.shadowColor = 'rgba(29, 29, 31, 0.08)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(pad, pad, cardW, cardH, 28);
  ctx.fill();
  ctx.restore();

  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#E6E8EC';
  ctx.beginPath();
  ctx.roundRect(pad, pad, cardW, cardH, 28);
  ctx.stroke();

  // Clipped Top Triage Accent Bar
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, cardW, cardH, 28);
  ctx.clip();
  ctx.fillStyle = triage.accent;
  ctx.fillRect(pad, pad, cardW, 12);
  ctx.restore();

  const innerX = pad + 30;
  const innerW = cardW - 60;

  // 2. Card Header Meta Row
  const headerY = pad + 34;
  ctx.fillStyle = '#1D1D1F';
  ctx.beginPath();
  ctx.roundRect(innerX, headerY, 356, 38, 19);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 15px ${FONT_STACK}`;
  ctx.fillText('NMU-Smile • ศูนย์ศุภระ ม.นวมินทราธิราช', innerX + 18, headerY + 24);

  // Reference ID & Date on Right
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1D1D1F';
  ctx.font = `800 16px ${FONT_STACK}`;
  ctx.fillText(result.cardId, innerX + innerW, headerY + 17);

  ctx.fillStyle = '#6E737D';
  ctx.font = `500 13px ${FONT_STACK}`;
  ctx.fillText(`วันที่ประเมิน: ${result.timestamp}`, innerX + innerW, headerY + 35);
  ctx.textAlign = 'left';

  // Hairline Divider
  ctx.strokeStyle = '#E6E8EC';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, headerY + 52);
  ctx.lineTo(innerX + innerW, headerY + 52);
  ctx.stroke();

  // 3. Overall Triage Summary Banner
  const triageY = headerY + 66;
  ctx.fillStyle = triage.bg;
  ctx.beginPath();
  ctx.roundRect(innerX, triageY, innerW, 54, 16);
  ctx.fill();
  ctx.strokeStyle = triage.border;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = triage.accent;
  ctx.beginPath();
  ctx.arc(innerX + 24, triageY + 27, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = triage.text;
  ctx.font = `700 16px ${FONT_STACK}`;
  ctx.fillText(triage.label, innerX + 42, triageY + 33, innerW - 58);

  // 4. Affirmation Banner with Limb-Free Cloud Mascot
  const affirmY = triageY + 70;
  const affirmH = 112;
  ctx.fillStyle = '#F7F8FA';
  ctx.beginPath();
  ctx.roundRect(innerX, affirmY, innerW, affirmH, 20);
  ctx.fill();
  ctx.strokeStyle = '#E6E8EC';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawMiniOwlMascot(ctx, innerX + 54, affirmY + 54, triage.accent, '#2C3A47');

  const textStartX = innerX + 108;
  const textMaxW = innerW - 128;

  ctx.fillStyle = '#D83B57';
  ctx.font = `700 16px ${FONT_STACK}`;
  ctx.fillText('น้องฟุกุ (NMU-Smile) ขอมอบกำลังใจให้คุณ', textStartX, affirmY + 34);

  ctx.fillStyle = '#1D1D1F';
  ctx.font = `500 15px ${FONT_STACK}`;
  const wrappedAffirmation = wrapThaiText(ctx, result.affirmation, textMaxW, 3);
  wrappedAffirmation.forEach((line, idx) => {
    ctx.fillText(line, textStartX, affirmY + 60 + idx * 23, textMaxW);
  });

  // 5. Dimensions Section Header
  const sectionY = affirmY + affirmH + 34;
  ctx.fillStyle = '#1D1D1F';
  ctx.font = `800 18px ${FONT_STACK}`;
  ctx.fillText('ผลการประเมินสุขภาวะทางใจ (Pre-Visit Summary)', innerX, sectionY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#3858E9';
  ctx.font = `700 13px ${FONT_STACK}`;
  ctx.fillText(
    result.pathwayLabel ??
      (result.dimensions.length > 1
        ? `Clinical Pathway • ${result.dimensions.length} ชุด`
        : 'ตรวจด่วนเฉพาะด้าน'),
    innerX + innerW,
    sectionY
  );
  ctx.textAlign = 'left';

  // 6. Dimension Score Cards
  let cursorY = sectionY + 18;
  result.dimensions.forEach((dim) => {
    const sev = SEVERITY_EXPORT[dim.severity];
    const meta = DIMENSION_META_EXPORT[dim.key];
    const scoreStr = dim.key === 'cbi' ? `${dim.percentage}%` : `${dim.rawScore}/${dim.maxScore}`;

    ctx.fillStyle = '#F7F8FA';
    ctx.beginPath();
    ctx.roundRect(innerX, cursorY, innerW, 82, 16);
    ctx.fill();
    ctx.strokeStyle = '#E6E8EC';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const codeX = innerX + 16;
    const codeY = cursorY + 14;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(codeX, codeY, 64, 24, 8);
    ctx.fill();
    ctx.strokeStyle = '#D1D5DB';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#4B4F58';
    ctx.font = `700 12px ${FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.fillText(meta.code, codeX + 32, codeY + 16);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#1D1D1F';
    ctx.font = `700 16px ${FONT_STACK}`;
    ctx.fillText(dim.name, codeX + 74, codeY + 18);

    const statusLabel = `${scoreStr} • ${dim.statusText}`;
    ctx.font = `700 13px ${FONT_STACK}`;
    const pillTextW = ctx.measureText(statusLabel).width;
    const pillW = pillTextW + 24;
    const pillX = innerX + innerW - 16 - pillW;

    ctx.fillStyle = sev.pillBg;
    ctx.beginPath();
    ctx.roundRect(pillX, codeY - 1, pillW, 26, 13);
    ctx.fill();
    ctx.strokeStyle = sev.bar;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = sev.pillText;
    ctx.textAlign = 'right';
    ctx.fillText(statusLabel, innerX + innerW - 28, codeY + 16);
    ctx.textAlign = 'left';

    const barX = innerX + 16;
    const barY = cursorY + 48;
    const barW = innerW - 32;
    const barH = 12;

    ctx.fillStyle = '#E5E7EB';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 6);
    ctx.fill();

    const fillW = Math.max(18, (barW * dim.percentage) / 100);
    ctx.fillStyle = sev.bar;
    ctx.beginPath();
    ctx.roundRect(barX, barY, fillW, barH, 6);
    ctx.fill();

    ctx.fillStyle = '#6E737D';
    ctx.font = `500 11px ${FONT_STACK}`;
    ctx.fillText(meta.hint, barX, cursorY + 74);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#4B4F58';
    ctx.font = `700 11px ${FONT_STACK}`;
    ctx.fillText(`${dim.percentage}%`, innerX + innerW - 16, cursorY + 74);
    ctx.textAlign = 'left';

    cursorY += dimBlockHeight;
  });

  // 7. Footer: Exact Clinic Location, PDPA Stamp & Hotline Strip
  const footerY = height - pad - 146;
  ctx.fillStyle = result.needsCrisisHotline ? '#FFF0F3' : '#F7F8FA';
  ctx.beginPath();
  ctx.roundRect(innerX, footerY, innerW, 122, 18);
  ctx.fill();
  ctx.strokeStyle = result.needsCrisisHotline ? '#FFB6C3' : '#E6E8EC';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawShieldBadge(ctx, innerX + 26, footerY + 34);

  const footerTextMaxW = innerW - 62;
  ctx.fillStyle = '#3858E9';
  ctx.font = `700 14px ${FONT_STACK}`;
  ctx.fillText(
    'ยื่นการ์ดนี้ได้ที่ ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ มหาวิทยาลัยนวมินทราธิราช',
    innerX + 46,
    footerY + 32,
    footerTextMaxW
  );

  ctx.fillStyle = '#4B4F58';
  ctx.font = `500 12px ${FONT_STACK}`;
  ctx.fillText(
    'เป็นการคัดกรองเบื้องต้นตามมาตรฐานกรมสุขภาพจิต ไม่ใช่การวินิจฉัยทางการแพทย์ • ประมวลผลบนอุปกรณ์ 100% (PDPA)',
    innerX + 46,
    footerY + 55,
    footerTextMaxW
  );

  // Hotline Sub-Strip
  const hotlineY = footerY + 72;
  ctx.fillStyle = result.needsCrisisHotline ? '#FF5E78' : '#EEF2FF';
  ctx.beginPath();
  ctx.roundRect(innerX + 16, hotlineY, innerW - 32, 34, 10);
  ctx.fill();

  ctx.fillStyle = result.needsCrisisHotline ? '#FFFFFF' : '#3858E9';
  ctx.font = `700 13px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.fillText(
    'สายด่วนสุขภาพจิต 1323 (โทรฟรี 24 ชม.)  |  ศูนย์ศุภระ (On-site): 02-244-3000',
    innerX + innerW / 2,
    hotlineY + 22,
    innerW - 56
  );
  ctx.textAlign = 'left';

  return canvas;
}
