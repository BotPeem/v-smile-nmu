import { AssessmentResult } from '../types/assessment';

export function generateCardCanvas(result: AssessmentResult): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const width = 720;
  const height = 920;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // 1. Background Fill with subtle rounded border
  ctx.fillStyle = '#FFFDF9'; // Warm Milk
  ctx.fillRect(0, 0, width, height);

  // Card Outer Shadow / Border
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(30, 30, width - 60, height - 60, 32);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#BAE6FD';
  ctx.stroke();

  // 2. Card Header
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.roundRect(60, 60, 330, 38, 12);
  ctx.fill();

  ctx.fillStyle = '#F59E0B';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('🏥 ศูนย์ศุภระ ม.นวมินทราธิราช (V-Smile)', 76, 85);

  ctx.fillStyle = '#64748B';
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${result.cardId} | ${result.timestamp}`, width - 60, 85);
  ctx.textAlign = 'left';

  // 3. Affirmation Banner
  ctx.fillStyle = '#FFF1F2'; // Pastel Rose
  ctx.beginPath();
  ctx.roundRect(60, 120, width - 120, 110, 20);
  ctx.fill();
  ctx.strokeStyle = '#FECDD3';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#F43F5E';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('น้อง V-Smile ขอมอบกำลังใจ 💛', 84, 158);

  ctx.fillStyle = '#475569';
  ctx.font = '16px sans-serif';
  const lines = [
    result.affirmation.slice(0, 42),
    result.affirmation.slice(42)
  ];
  ctx.fillText(lines[0] || '', 84, 188);
  if (lines[1]) ctx.fillText(lines[1], 84, 212);

  // 4. Dimensions Scores Header
  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('ผลการประเมินสุขภาวะทางใจ 4 มิติ', 60, 270);

  // Draw each dimension meter bar
  let startY = 300;
  result.dimensions.forEach((dim) => {
    // Label Row
    ctx.fillStyle = '#1E293B';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(dim.name, 60, startY);

    ctx.fillStyle = dim.badgeColor;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'right';
    const scoreStr = dim.key === 'cbi' ? `${dim.percentage}%` : `${dim.rawScore}/${dim.maxScore}`;
    ctx.fillText(`${scoreStr} (${dim.statusText})`, width - 60, startY);
    ctx.textAlign = 'left';

    // Track
    startY += 12;
    ctx.fillStyle = '#F1F5F9';
    ctx.beginPath();
    ctx.roundRect(60, startY, width - 120, 16, 8);
    ctx.fill();

    // Fill
    const fillWidth = Math.max(20, ((width - 120) * dim.percentage) / 100);
    ctx.fillStyle = dim.badgeColor;
    ctx.beginPath();
    ctx.roundRect(60, startY, fillWidth, 16, 8);
    ctx.fill();

    startY += 55;
  });

  // 5. Card Footer: Security Stamp & Supara Center Info
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.roundRect(60, height - 190, width - 120, 110, 18);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#0284C7';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('🏥 นำการ์ดนี้ไปยื่นที่ "ศูนย์ศุภระ" (อาคารวิทยบริการ ชั้น 2 NMU)', 80, height - 150);

  ctx.fillStyle = '#64748B';
  ctx.font = '14px sans-serif';
  ctx.fillText('🔒 ประมวลผลบนเครื่อง 100% ไม่มีการบันทึกคะแนนผูกกับชื่อหรือรหัสประจำตัวตาม PDPA', 80, height - 120);
  ctx.fillText('📞 สายด่วนสุขภาพจิต 1323 (โทรฟรี 24 ชม.) | ศูนย์ศุภระ: 02-244-3000', 80, height - 98);

  return canvas;
}
