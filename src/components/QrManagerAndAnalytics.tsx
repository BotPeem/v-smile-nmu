import React, { useState, useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import {
  QrCode,
  Plus,
  Download,
  Copy,
  Check,
  Trash2,
  MapPin,
  BarChart3,
  BrainCircuit,
  FlaskConical,
  Database,
  Sparkles,
  Lightbulb,
  ExternalLink,
  Smartphone,
  Monitor,
  Eye,
  EyeOff,
  Loader2,
  AlertTriangle,
  TrendingUp,
  Award,
  Printer,
} from 'lucide-react';
import { Button } from './Button';
import { supabase } from '../lib/supabase';
import { formatIsoToDmy } from './ThaiCalendar';

export interface QrCampaignRow {
  id: string;
  code: string;
  location_name: string;
  zone: string;
  note?: string;
  target_url?: string;
  is_active: boolean;
  created_by?: string;
  created_at: string;
}

export interface QrScanRow {
  id: string;
  campaign_id?: string | null;
  campaign_code: string;
  device_type?: string;
  referrer?: string;
  converted_assessment?: boolean;
  converted_booking?: boolean;
  bangkok_date: string;
  bangkok_hour: number;
  bangkok_dow: number;
  created_at: string;
}

interface QrManagerAndAnalyticsProps {
  campaigns: QrCampaignRow[];
  scans: QrScanRow[];
  staffEmail: string | null;
  tableReady?: boolean;
  onRefresh: () => void;
}

const ZONE_PRESETS = [
  'คณะแพทยศาสตร์วชิรพยาบาล',
  'คณะพยาบาลศาสตร์เกื้อการุณย์',
  'คณะวิทยาศาสตร์และเทคโนโลยีสุขภาพ',
  'สถาบันพัฒนามหานคร',
  'หอพัก / พื้นที่ส่วนกลาง',
  'สื่อออนไลน์ / งานกิจกรรม',
];

const PUBLIC_ORIGIN_DEFAULT = 'https://v-smile-nmu.vercel.app';

function buildSlugCode(locationName: string): string {
  const ascii = locationName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 14);
  const rand = Math.random().toString(36).slice(2, 6);
  return ascii ? `${ascii}-${rand}` : `nmu-${rand}${Math.floor(10 + Math.random() * 89)}`;
}

function resolveCampaignUrl(code: string): string {
  const origin =
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
      ? window.location.origin
      : PUBLIC_ORIGIN_DEFAULT;
  return `${origin}/?qr=${encodeURIComponent(code)}`;
}

/**
 * Generates a high-resolution warm-cream printable NMU-Smile poster PNG with the QR code & placement label.
 */
async function downloadBrandedPosterPng(campaign: QrCampaignRow): Promise<void> {
  const url = resolveCampaignUrl(campaign.code);
  const qrDataUrl = await QRCode.toDataURL(url, {
    width: 560,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: { dark: '#1E1E22', light: '#FFFFFF' },
  });

  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1240;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Warm cream background
  ctx.fillStyle = '#FAF3E3';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Soft pastel corner blobs
  ctx.fillStyle = 'rgba(30, 201, 143, 0.14)';
  ctx.beginPath();
  ctx.arc(820, 120, 190, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(110, 140, 239, 0.14)';
  ctx.beginPath();
  ctx.arc(90, 1140, 210, 0, Math.PI * 2);
  ctx.fill();

  // Top Header Pill
  ctx.fillStyle = '#1E1E22';
  ctx.beginPath();
  ctx.roundRect(220, 64, 460, 56, 28);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NMU-Smile • ศูนย์ศุภร ม.นวมินทราธิราช', 450, 102);

  // Main Headline
  ctx.fillStyle = '#1E1E22';
  ctx.font = '800 46px "Noto Sans Thai", sans-serif';
  ctx.fillText('วันนี้ใจคุณเป็นยังไงบ้าง?', 450, 194);

  ctx.fillStyle = '#118C62';
  ctx.font = 'bold 28px "Noto Sans Thai", sans-serif';
  ctx.fillText('สแกนเช็กสุขภาพใจฟรี • ไม่ระบุตัวตน 100%', 450, 244);

  // White QR Card Frame
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E5DAC3';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(145, 290, 610, 620, 44);
  ctx.fill();
  ctx.stroke();

  // Draw QR Code Image
  await new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 195, 330, 510, 510);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = qrDataUrl;
  });

  // Caption inside QR frame
  ctx.fillStyle = '#5A6170';
  ctx.font = 'bold 22px "Noto Sans Thai", sans-serif';
  ctx.fillText('เช็กใจมาตรฐาน (2Q/9Q/ST-5) • มุมพักใจ • จองคิวศูนย์ศุภร', 450, 882);

  // Placement Badge (for staff reference + transparency)
  ctx.fillStyle = '#E6FAF3';
  ctx.strokeStyle = '#1EC98F';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(145, 952, 610, 84, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#118C62';
  ctx.font = 'bold 24px "Noto Sans Thai", sans-serif';
  ctx.fillText(`จุดประชาสัมพันธ์: ${campaign.location_name}`, 450, 992);
  ctx.fillStyle = '#5A6170';
  ctx.font = '600 20px "Noto Sans Thai", sans-serif';
  ctx.fillText(`${campaign.zone || 'ม.นวมินทราธิราช'} • รหัส ${campaign.code}`, 450, 1022);

  // Clinic Hours & Hotline Footer
  ctx.fillStyle = '#1E1E22';
  ctx.font = 'bold 22px "Noto Sans Thai", sans-serif';
  ctx.fillText('ศูนย์ศุภร ชั้น B3 อาคารทีปังกรรัศมีโชติ (จันทร์ / อังคาร / พุธ)', 450, 1106);
  ctx.fillStyle = '#3B6AF0';
  ctx.font = 'bold 24px "Noto Sans Thai", sans-serif';
  ctx.fillText('Hot line ศูนย์ศุภร: 063-946-7477 / 063-946-7988  |  สายด่วน 1323 (24 ชม.)', 450, 1148);

  ctx.fillStyle = '#828996';
  ctx.font = '500 18px monospace';
  ctx.fillText(url, 450, 1196);

  const link = document.createElement('a');
  link.download = `NMU-Smile-QR-Poster-${campaign.code}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function buildSyntheticQrData(): { campaigns: QrCampaignRow[]; scans: QrScanRow[] } {
  const demoCampaigns: QrCampaignRow[] = [
    {
      id: 'demo-qr-1',
      code: 'med-b1-board',
      location_name: 'บอร์ดประชาสัมพันธ์คณะแพทย์ ชั้น 1',
      zone: 'คณะแพทยศาสตร์วชิรพยาบาล',
      note: 'โปสเตอร์ A4 หน้าลิฟต์',
      is_active: true,
      created_at: new Date(Date.now() - 25 * 86400_000).toISOString(),
    },
    {
      id: 'demo-qr-2',
      code: 'nurse-dorm-lift',
      location_name: 'ลิฟต์หอพักคณะพยาบาลศาสตร์',
      zone: 'คณะพยาบาลศาสตร์เกื้อการุณย์',
      note: 'สติกเกอร์ข้างปุ่มกดลิฟต์',
      is_active: true,
      created_at: new Date(Date.now() - 22 * 86400_000).toISOString(),
    },
    {
      id: 'demo-qr-3',
      code: 'canteen-table',
      location_name: 'ป้ายตั้งโต๊ะโรงอาหารกลาง',
      zone: 'หอพัก / พื้นที่ส่วนกลาง',
      note: 'Standee อะคริลิก 20 โต๊ะ',
      is_active: true,
      created_at: new Date(Date.now() - 20 * 86400_000).toISOString(),
    },
    {
      id: 'demo-qr-4',
      code: 'sci-lib-desk',
      location_name: 'มุมอ่านหนังสือ ห้องสมุดวิทย์สุขภาพ',
      zone: 'คณะวิทยาศาสตร์และเทคโนโลยีสุขภาพ',
      note: 'ที่คั่นหนังสือ QR',
      is_active: true,
      created_at: new Date(Date.now() - 18 * 86400_000).toISOString(),
    },
    {
      id: 'demo-qr-5',
      code: 'metro-hallway',
      location_name: 'โถงทางเดิน สถาบันพัฒนามหานคร',
      zone: 'สถาบันพัฒนามหานคร',
      note: 'บอร์ดชั้น 2',
      is_active: true,
      created_at: new Date(Date.now() - 15 * 86400_000).toISOString(),
    },
  ];

  const profiles: Record<string, { volume: number; assessRate: number; bookRate: number; peakHour: number }> = {
    'med-b1-board': { volume: 68, assessRate: 0.72, bookRate: 0.24, peakHour: 12 },
    'nurse-dorm-lift': { volume: 44, assessRate: 0.81, bookRate: 0.31, peakHour: 21 },
    'canteen-table': { volume: 92, assessRate: 0.34, bookRate: 0.06, peakHour: 12 },
    'sci-lib-desk': { volume: 29, assessRate: 0.79, bookRate: 0.28, peakHour: 16 },
    'metro-hallway': { volume: 16, assessRate: 0.31, bookRate: 0.06, peakHour: 10 },
  };

  let seed = 8831;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const demoScans: QrScanRow[] = [];
  const today = new Date();

  for (const camp of demoCampaigns) {
    const prof = profiles[camp.code];
    for (let i = 0; i < prof.volume; i += 1) {
      const daysAgo = Math.floor(rand() * 21);
      const d = new Date(today);
      d.setDate(today.getDate() - daysAgo);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const hour = Math.max(7, Math.min(23, Math.round(prof.peakHour + (rand() - 0.5) * 6)));
      const assessed = rand() < prof.assessRate;
      const booked = assessed && rand() < prof.bookRate / Math.max(0.1, prof.assessRate);
      demoScans.push({
        id: `demo-scan-${camp.code}-${i}`,
        campaign_id: camp.id,
        campaign_code: camp.code,
        device_type: rand() < 0.89 ? 'mobile' : rand() < 0.96 ? 'tablet' : 'desktop',
        converted_assessment: assessed,
        converted_booking: booked,
        bangkok_date: iso,
        bangkok_hour: hour,
        bangkok_dow: d.getDay(),
        created_at: new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour, 20).toISOString(),
      });
    }
  }

  return { campaigns: demoCampaigns, scans: demoScans };
}

export function QrManagerAndAnalytics({
  campaigns,
  scans,
  staffEmail,
  tableReady = true,
  onRefresh,
}: QrManagerAndAnalyticsProps) {
  const [mode, setMode] = useState<'overview' | 'deep_dive'>('overview');
  const [useDemo, setUseDemo] = useState(false);

  // Generator form state
  const [locationName, setLocationName] = useState('');
  const [zone, setZone] = useState(ZONE_PRESETS[0]);
  const [note, setNote] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formToast, setFormToast] = useState<string | null>(null);
  const [selectedQrId, setSelectedQrId] = useState<string | null>(null);
  const [qrPreviewMap, setQrPreviewMap] = useState<Record<string, string>>({});
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const synthetic = useMemo(() => buildSyntheticQrData(), []);
  const activeCampaigns = useDemo ? synthetic.campaigns : campaigns;
  const activeScans = useDemo ? synthetic.scans : scans;

  // Generate QR data URLs for all displayed campaigns
  useEffect(() => {
    let mounted = true;
    async function genAll() {
      const next: Record<string, string> = {};
      for (const camp of activeCampaigns) {
        try {
          next[camp.code] = await QRCode.toDataURL(resolveCampaignUrl(camp.code), {
            width: 320,
            margin: 2,
            color: { dark: '#1E1E22', light: '#FFFFFF' },
          });
        } catch {
          // ignore
        }
      }
      if (mounted) setQrPreviewMap(next);
    }
    genAll();
    return () => {
      mounted = false;
    };
  }, [activeCampaigns]);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLoc = locationName.trim();
    if (!cleanLoc) return;
    if (!supabase || !tableReady) {
      setFormError('กรุณารันไฟล์ supabase_setup.sql ล่าสุดใน Supabase SQL Editor ก่อนสร้าง QR Code ครับ');
      return;
    }

    setCreating(true);
    setFormError(null);
    setFormToast(null);

    const code = customCode.trim()
      ? customCode
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9-_]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 32)
      : buildSlugCode(cleanLoc);

    try {
      const { data, error } = await supabase
        .from('qr_campaigns')
        .insert([
          {
            code,
            location_name: cleanLoc,
            zone: zone.trim(),
            note: note.trim(),
            target_url: resolveCampaignUrl(code),
            is_active: true,
            created_by: staffEmail || '',
          },
        ])
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          throw new Error(`รหัส QR "${code}" ถูกใช้แล้ว กรุณาเปลี่ยนรหัสหรือเว้นว่างให้ระบบสุ่มให้อัตโนมัติครับ`);
        }
        throw new Error(error.message);
      }

      setLocationName('');
      setNote('');
      setCustomCode('');
      if (data?.id) setSelectedQrId(data.id);
      setFormToast(`สร้าง QR Code สำหรับ "${cleanLoc}" เรียบร้อยแล้วครับ! สามารถดาวน์โหลดโปสเตอร์ไปติดได้เลย`);
      onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'ไม่สามารถสร้าง QR Code ได้');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (camp: QrCampaignRow) => {
    if (!supabase || useDemo) return;
    setBusyId(camp.id);
    try {
      await supabase
        .from('qr_campaigns')
        .update({ is_active: !camp.is_active })
        .eq('id', camp.id);
      onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCampaign = async (camp: QrCampaignRow) => {
    if (!supabase || useDemo) return;
    setBusyId(camp.id);
    try {
      await supabase.from('qr_campaigns').delete().eq('id', camp.id);
      setConfirmDeleteId(null);
      onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyUrl = async (code: string) => {
    const url = resolveCampaignUrl(code);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      // ignore
    }
  };

  // =========================================================================
  // Data Science Attribution Metrics per QR Placement
  // =========================================================================
  const analytics = useMemo(() => {
    const totalScans = activeScans.length;
    const totalAssess = activeScans.filter((s) => s.converted_assessment).length;
    const totalBook = activeScans.filter((s) => s.converted_booking).length;

    const byCode: Record<
      string,
      {
        campaign: QrCampaignRow | null;
        code: string;
        locationName: string;
        zone: string;
        scans: number;
        assessments: number;
        bookings: number;
        mobileCount: number;
        assessRate: number;
        bookRate: number;
        effectivenessScore: number;
        quadrant: 'star' | 'gem' | 'awareness' | 'low';
      }
    > = {};

    for (const c of activeCampaigns) {
      byCode[c.code] = {
        campaign: c,
        code: c.code,
        locationName: c.location_name,
        zone: c.zone || '-',
        scans: 0,
        assessments: 0,
        bookings: 0,
        mobileCount: 0,
        assessRate: 0,
        bookRate: 0,
        effectivenessScore: 0,
        quadrant: 'low',
      };
    }

    const hourlyCounts = Array.from({ length: 24 }, (_, h) => ({ hour: h, count: 0 }));
    let mobileTotal = 0;
    let desktopTotal = 0;

    for (const s of activeScans) {
      const code = s.campaign_code || 'unknown';
      if (!byCode[code]) {
        byCode[code] = {
          campaign: null,
          code,
          locationName: `ไม่ระบุจุด (${code})`,
          zone: '-',
          scans: 0,
          assessments: 0,
          bookings: 0,
          mobileCount: 0,
          assessRate: 0,
          bookRate: 0,
          effectivenessScore: 0,
          quadrant: 'low',
        };
      }
      byCode[code].scans += 1;
      if (s.converted_assessment) byCode[code].assessments += 1;
      if (s.converted_booking) byCode[code].bookings += 1;
      if (s.device_type === 'mobile') {
        byCode[code].mobileCount += 1;
        mobileTotal += 1;
      } else {
        desktopTotal += 1;
      }

      const h = Number.isFinite(s.bangkok_hour) ? Math.max(0, Math.min(23, s.bangkok_hour)) : 12;
      hourlyCounts[h].count += 1;
    }

    const rows = Object.values(byCode);
    const maxScans = Math.max(1, ...rows.map((r) => r.scans));
    const medianScans =
      rows.length > 0
        ? [...rows].sort((a, b) => a.scans - b.scans)[Math.floor(rows.length / 2)].scans
        : 0;

    for (const r of rows) {
      r.assessRate = r.scans > 0 ? Math.round((r.assessments / r.scans) * 100) : 0;
      r.bookRate = r.scans > 0 ? Math.round((r.bookings / r.scans) * 100) : 0;
      // Composite Placement ROI Score (0-100): 40% normalized volume + 35% screening rate + 25% booking rate
      const volScore = (r.scans / maxScans) * 40;
      const assessScore = (r.assessRate / 100) * 35;
      const bookScore = Math.min(1, r.bookRate / 35) * 25;
      r.effectivenessScore = r.scans > 0 ? Math.round(volScore + assessScore + bookScore) : 0;

      const highVol = r.scans >= Math.max(10, medianScans);
      const highConv = r.assessRate >= 55;
      r.quadrant =
        highVol && highConv
          ? 'star'
          : !highVol && highConv
            ? 'gem'
            : highVol && !highConv
              ? 'awareness'
              : 'low';
    }

    const ranked = [...rows].sort((a, b) => b.effectivenessScore - a.effectivenessScore || b.scans - a.scans);
    const peakHour = [...hourlyCounts].sort((a, b) => b.count - a.count)[0];

    // Automated ROI Insights
    const insights: Array<{ tone: 'mint' | 'blue' | 'yellow' | 'coral'; title: string; detail: string }> = [];
    const starTop = ranked.find((r) => r.quadrant === 'star' && r.scans > 0);
    const gemTop = ranked.find((r) => r.quadrant === 'gem' && r.scans > 0);
    const awareTop = ranked.find((r) => r.quadrant === 'awareness' && r.scans > 0);

    if (starTop) {
      insights.push({
        tone: 'mint',
        title: `จุดวางยอดเยี่ยม (Star): ${starTop.locationName}`,
        detail: `มียอดสแกน ${starTop.scans} ครั้ง แปลงเป็นการคัดกรอง ${starTop.assessRate}% และจองคิว ${starTop.bookRate}% (คะแนนประสิทธิภาพ ${starTop.effectivenessScore}/100) ควรคงป้ายนี้ไว้เป็นจุดยุทธศาสตร์หลักครับ`,
      });
    }
    if (gemTop) {
      insights.push({
        tone: 'blue',
        title: `เพชรในตม (Hidden Gem): ${gemTop.locationName}`,
        detail: `ยอดสแกนยังไม่มาก (${gemTop.scans} ครั้ง) แต่ผู้ที่สแกนทำแบบประเมินต่อสูงถึง ${gemTop.assessRate}% แนะนำเพิ่มขนาดโปสเตอร์หรือวางเพิ่มในบริเวณใกล้เคียงครับ`,
      });
    }
    if (awareTop) {
      insights.push({
        tone: 'yellow',
        title: `สแกนเยอะแต่แปลงผลต่ำ: ${awareTop.locationName}`,
        detail: `จุดนี้มีคนสแกน ${awareTop.scans} ครั้ง แต่ทำแบบประเมินต่อเพียง ${awareTop.assessRate}% (อาจเพราะเป็นพื้นที่เร่งรีบ เช่น โรงอาหาร) แนะนำปรับหัวข้อป้ายเป็น "เช็กใจ 1 นาที" เพื่อให้เข้าถึงง่ายขึ้นครับ`,
      });
    }

    return {
      totalScans,
      totalAssess,
      totalBook,
      assessPct: totalScans > 0 ? Math.round((totalAssess / totalScans) * 100) : 0,
      bookPct: totalScans > 0 ? Math.round((totalBook / totalScans) * 100) : 0,
      mobilePct: totalScans > 0 ? Math.round((mobileTotal / totalScans) * 100) : 0,
      desktopTotal,
      ranked,
      hourlyCounts,
      peakHour,
      insights,
    };
  }, [activeCampaigns, activeScans]);

  const handleExportQrCsv = () => {
    const headers = [
      'รหัส QR',
      'จุดวางประชาสัมพันธ์',
      'อาคาร / โซน',
      'ยอดสแกนทั้งหมด',
      'ทำแบบประเมินต่อ',
      'อัตราทำแบบประเมิน (%)',
      'จองนัดหมายต่อ',
      'อัตราจองนัดหมาย (%)',
      'Effectiveness Score (0-100)',
      'กลุ่มยุทธศาสตร์',
    ];
    const rows = analytics.ranked.map((r) => [
      r.code,
      `"${r.locationName.replace(/"/g, '""')}"`,
      `"${r.zone.replace(/"/g, '""')}"`,
      r.scans,
      r.assessments,
      `${r.assessRate}%`,
      r.bookings,
      `${r.bookRate}%`,
      r.effectivenessScore,
      r.quadrant,
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NMU-Smile-QR-Attribution-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const quadrantBadge = (q: 'star' | 'gem' | 'awareness' | 'low') => {
    switch (q) {
      case 'star':
        return { label: 'Star (คุ้มค่ามาก)', cls: 'bg-k-mint-soft text-k-mint-deep' };
      case 'gem':
        return { label: 'Hidden Gem (น่าขยาย)', cls: 'bg-k-blue-soft text-k-blue-deep' };
      case 'awareness':
        return { label: 'Awareness (ปรับข้อความ)', cls: 'bg-k-yellow-soft text-k-yellow-deep' };
      default:
        return { label: 'Low Impact (รอย้ายจุด)', cls: 'bg-k-surface text-k-slate' };
    }
  };

  const maxQrHour = Math.max(1, ...analytics.hourlyCounts.map((h) => h.count));

  return (
    <div className="space-y-5 animate-fadeIn">
      {!tableReady && !useDemo && (
        <div className="p-4 rounded-2xl bg-k-yellow-soft border-2 border-k-yellow/60 text-xs text-k-ink space-y-1">
          <p className="font-extrabold text-k-yellow-deep flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" /> ยังไม่พบตาราง qr_campaigns / qr_scans ใน Supabase
          </p>
          <p className="font-medium leading-relaxed">
            กรุณารันไฟล์ <code className="font-bold">supabase_setup.sql</code> ล่าสุดใน Supabase SQL Editor เพื่อเปิดใช้งานระบบสร้างและวัดผลจุดวาง QR Code จริงครับ
          </p>
        </div>
      )}

      {/* =================================================================== */}
      {/* SECTION 1: QR CODE GENERATOR STUDIO                                  */}
      {/* =================================================================== */}
      <form
        onSubmit={handleCreateCampaign}
        className="bg-white rounded-squircle-lg p-5 sm:p-6 border-2 border-k-border shadow-card-clean space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-k-ink text-k-mint flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-k-ink">
                สร้าง QR Code เข้าหน้า Landing Page พร้อมระบุจุดวางประชาสัมพันธ์
              </h2>
              <p className="text-[11px] text-k-muted font-medium">
                ทุก QR จะผูกพารามิเตอร์ติดตามจุดวางอัตโนมัติ (ไม่เก็บข้อมูลส่วนตัวผู้สแกน) พร้อมดาวน์โหลดโปสเตอร์พร้อมพิมพ์ได้ทันที
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label className="text-xs font-extrabold text-k-ink block mb-1.5">
              จุดวางประชาสัมพันธ์ (เอาไปติดที่ไหน) <span className="text-k-coral">*</span>
            </label>
            <input
              type="text"
              required
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              placeholder="เช่น บอร์ดหน้าคณะแพทย์ ชั้น 1, ลิฟต์หอพักพยาบาล"
              className="w-full px-3.5 py-2.5 rounded-2xl border-2 border-k-border bg-k-surface text-xs font-semibold text-k-ink placeholder:text-k-muted focus:bg-white focus:border-k-blue focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <label className="text-xs font-extrabold text-k-ink block mb-1.5">
              อาคาร / โซน / คณะ
            </label>
            <input
              type="text"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              placeholder="เลือกด้านล่างหรือพิมพ์เอง"
              className="w-full px-3.5 py-2.5 rounded-2xl border-2 border-k-border bg-k-surface text-xs font-semibold text-k-ink placeholder:text-k-muted focus:bg-white focus:border-k-blue focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label className="text-xs font-extrabold text-k-ink block mb-1.5">
              รหัสย่อ QR (ไม่บังคับ)
            </label>
            <input
              type="text"
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value)}
              placeholder="เว้นว่าง = สุ่มอัตโนมัติ"
              className="w-full px-3.5 py-2.5 rounded-2xl border-2 border-k-border bg-k-surface text-xs font-semibold text-k-ink placeholder:text-k-muted focus:bg-white focus:border-k-blue focus:outline-none"
            />
          </div>
        </div>

        {/* Quick Zone Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          {ZONE_PRESETS.map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZone(z)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                zone === z
                  ? 'bg-k-blue-soft border-k-blue text-k-blue-deep'
                  : 'bg-k-surface border-transparent text-k-slate hover:border-k-border'
              }`}
            >
              {z}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3 pt-2 border-t border-k-border">
          <div className="flex-1">
            <label className="text-xs font-extrabold text-k-ink block mb-1">
              หมายเหตุรูปแบบป้าย (ไม่บังคับ)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น โปสเตอร์ A4 สีครีม, Standee ตั้งโต๊ะโรงอาหาร, ที่คั่นหนังสือ"
              className="w-full px-3.5 py-2 rounded-2xl border-2 border-k-border bg-k-surface text-xs font-medium text-k-ink placeholder:text-k-muted focus:bg-white focus:border-k-blue focus:outline-none"
            />
          </div>
          <Button type="submit" variant="primary" size="md" disabled={creating || !tableReady}>
            {creating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> กำลังสร้าง QR...
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" /> สร้าง QR Code จุดนี้
              </>
            )}
          </Button>
        </div>

        {formError && (
          <div className="p-3 rounded-2xl bg-k-coral-soft border border-k-coral/35 text-xs font-bold text-k-coral-deep flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" /> {formError}
          </div>
        )}
        {formToast && (
          <div className="p-3 rounded-2xl bg-k-mint-soft border border-k-mint/45 text-xs font-extrabold text-k-mint-deep flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" /> {formToast}
          </div>
        )}
      </form>

      {/* =================================================================== */}
      {/* SECTION 2: ANALYTICS TOOLBAR & KPI OVERVIEW                          */}
      {/* =================================================================== */}
      <div className="bg-white rounded-squircle-lg p-4 sm:p-5 border-2 border-k-border shadow-card-clean flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-extrabold text-k-ink flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-k-blue" /> วัดผลจุดวาง QR Code (Attribution &amp; ROI)
          </h3>
          <p className="text-[11px] text-k-muted font-medium">
            เปรียบเทียบยอดสแกน อัตราทำแบบประเมินต่อ และอัตราจองคิวจริงของแต่ละจุดประชาสัมพันธ์
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-k-surface p-1 border border-k-border">
            <button
              type="button"
              onClick={() => setMode('overview')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 transition-all ${
                mode === 'overview' ? 'bg-k-ink text-white' : 'text-k-slate hover:text-k-ink'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" /> ข้อมูลทั่วไป
            </button>
            <button
              type="button"
              onClick={() => setMode('deep_dive')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 transition-all ${
                mode === 'deep_dive' ? 'bg-k-blue text-white' : 'text-k-slate hover:text-k-ink'
              }`}
            >
              <BrainCircuit className="w-3.5 h-3.5" /> เชิงลึก (Data Science)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setUseDemo((v) => !v)}
            className={`px-3 py-1.5 rounded-full text-xs font-extrabold border-2 inline-flex items-center gap-1.5 transition-all ${
              useDemo
                ? 'bg-k-yellow-soft border-k-yellow text-k-yellow-deep'
                : 'bg-white border-k-border text-k-slate hover:border-k-ink/40'
            }`}
          >
            {useDemo ? <FlaskConical className="w-3.5 h-3.5" /> : <Database className="w-3.5 h-3.5" />}
            {useDemo ? 'โหมดข้อมูลจำลอง Demo' : 'ข้อมูลจริง'}
          </button>

          <button
            type="button"
            onClick={handleExportQrCsv}
            disabled={analytics.ranked.length === 0}
            className="px-3 py-1.5 rounded-full bg-k-mint text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-k-mint-deep disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>

      {/* 4 Attribution KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-squircle p-4 border-2 border-k-border shadow-card-clean">
          <span className="text-[11px] font-extrabold text-k-slate">ยอดสแกน QR รวม</span>
          <p className="text-2xl font-extrabold text-k-ink mt-1 tabular-nums">{analytics.totalScans}</p>
          <span className="text-[10px] font-semibold text-k-muted inline-flex items-center gap-1">
            <Smartphone className="w-3 h-3" /> มือถือ {analytics.mobilePct}% ·{' '}
            <Monitor className="w-3 h-3" /> อื่น ๆ {100 - analytics.mobilePct}%
          </span>
        </div>

        <div className="bg-white rounded-squircle p-4 border-2 border-k-blue/35 shadow-card-clean">
          <span className="text-[11px] font-extrabold text-k-blue-deep">จุดวางที่สร้างทั้งหมด</span>
          <p className="text-2xl font-extrabold text-k-blue mt-1 tabular-nums">
            {activeCampaigns.length}
          </p>
          <span className="text-[10px] font-semibold text-k-muted">
            เปิดใช้งาน {activeCampaigns.filter((c) => c.is_active).length} จุด
          </span>
        </div>

        <div className="bg-white rounded-squircle p-4 border-2 border-k-mint/45 shadow-card-clean">
          <span className="text-[11px] font-extrabold text-k-mint-deep">Scan → ทำแบบประเมิน</span>
          <p className="text-2xl font-extrabold text-k-mint-deep mt-1 tabular-nums">
            {analytics.assessPct}%
          </p>
          <span className="text-[10px] font-semibold text-k-muted tabular-nums">
            {analytics.totalAssess} จาก {analytics.totalScans} ครั้ง
          </span>
        </div>

        <div className="bg-white rounded-squircle p-4 border-2 border-k-yellow/55 shadow-card-clean">
          <span className="text-[11px] font-extrabold text-k-yellow-deep">Scan → จองคิวจริง</span>
          <p className="text-2xl font-extrabold text-k-ink mt-1 tabular-nums">
            {analytics.bookPct}%
          </p>
          <span className="text-[10px] font-semibold text-k-muted tabular-nums">
            {analytics.totalBook} นัดหมายจาก QR
          </span>
        </div>
      </div>

      {/* =================================================================== */}
      {/* DATA SCIENCE DEEP DIVE (Quad Matrix + Funnel + Hourly Pattern)       */}
      {/* =================================================================== */}
      {mode === 'deep_dive' && (
        <div className="space-y-5">
          {analytics.insights.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {analytics.insights.map((ins, idx) => {
                const cls = {
                  mint: 'bg-k-mint-soft border-k-mint/45 text-k-mint-deep',
                  blue: 'bg-k-blue-soft border-k-blue/35 text-k-blue-deep',
                  yellow: 'bg-k-yellow-soft border-k-yellow/55 text-k-yellow-deep',
                  coral: 'bg-k-coral-soft border-k-coral/40 text-k-coral-deep',
                }[ins.tone];
                return (
                  <div key={idx} className={`rounded-squircle p-4 border-2 space-y-1.5 ${cls}`}>
                    <p className="text-xs font-extrabold flex items-start gap-2">
                      <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{ins.title}</span>
                    </p>
                    <p className="text-[11px] font-medium text-k-ink/85 leading-relaxed">
                      {ins.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Attribution Funnel & ROI Table */}
          <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-2">
                <Award className="w-4 h-4 text-k-yellow-deep" /> ตารางจัดอันดับความคุ้มค่าจุดวาง (Placement ROI Matrix)
              </h3>
              <span className="text-[10px] font-bold text-k-muted">
                Score = Volume 40% + Screening 35% + Booking 25%
              </span>
            </div>

            {analytics.ranked.length === 0 ? (
              <p className="text-xs text-k-muted text-center py-6 bg-k-surface rounded-2xl">
                ยังไม่มีข้อมูลการสแกน QR Code ลองสร้างจุดวางด้านบนหรือเปิดโหมด Demo ครับ
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-k-border text-[11px] text-k-muted">
                      <th className="py-2 pr-3 font-extrabold">จุดวางประชาสัมพันธ์</th>
                      <th className="py-2 px-2 font-extrabold text-right">สแกน</th>
                      <th className="py-2 px-2 font-extrabold text-right">คัดกรอง</th>
                      <th className="py-2 px-2 font-extrabold text-right">จองคิว</th>
                      <th className="py-2 px-2 font-extrabold text-center">ROI Score</th>
                      <th className="py-2 pl-2 font-extrabold">กลุ่มยุทธศาสตร์</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-k-border">
                    {analytics.ranked.map((r) => {
                      const qb = quadrantBadge(r.quadrant);
                      return (
                        <tr key={r.code} className="hover:bg-k-surface/50">
                          <td className="py-2.5 pr-3">
                            <span className="font-extrabold text-k-ink block">{r.locationName}</span>
                            <span className="text-[10px] font-semibold text-k-muted">
                              {r.zone} · <code className="font-mono">{r.code}</code>
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right font-extrabold text-k-ink tabular-nums">
                            {r.scans}
                          </td>
                          <td className="py-2.5 px-2 text-right font-bold text-k-mint-deep tabular-nums">
                            {r.assessments} ({r.assessRate}%)
                          </td>
                          <td className="py-2.5 px-2 text-right font-bold text-k-blue-deep tabular-nums">
                            {r.bookings} ({r.bookRate}%)
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-k-ink text-white font-extrabold tabular-nums">
                              {r.effectivenessScore}
                            </span>
                          </td>
                          <td className="py-2.5 pl-2">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${qb.cls}`}>
                              {qb.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Hourly Scan Timing Distribution */}
          <div className="bg-white rounded-squircle-lg p-5 border-2 border-k-border shadow-card-clean space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-k-ink">
                ช่วงเวลาที่นักศึกษา/บุคลากรมักสแกน QR Code (24 ชม.)
              </h3>
              <span className="text-xs font-extrabold text-k-blue-deep bg-k-blue-soft px-2.5 py-1 rounded-full tabular-nums">
                Peak: {String(analytics.peakHour.hour).padStart(2, '0')}:00 น. ({analytics.peakHour.count} ครั้ง)
              </span>
            </div>
            <div className="overflow-x-auto pb-1">
              <div className="grid grid-cols-[repeat(24,minmax(0,1fr))] gap-1 min-w-[520px] items-end h-32 pt-2">
                {analytics.hourlyCounts.map((h) => {
                  const pct = h.count > 0 ? Math.max(10, Math.round((h.count / maxQrHour) * 100)) : 4;
                  return (
                    <div
                      key={h.hour}
                      title={`${String(h.hour).padStart(2, '0')}:00 น. — ${h.count} สแกน`}
                      className="flex flex-col items-center gap-1"
                    >
                      <div className="w-full h-24 bg-k-surface rounded-t-md flex items-end overflow-hidden">
                        <div
                          className="w-full bg-k-mint rounded-t-md"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[9px] font-bold text-k-muted tabular-nums">
                        {String(h.hour).padStart(2, '0')}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SECTION 3: ALL QR PLACEMENT CARDS (With Poster Download & Copy URL)  */}
      {/* =================================================================== */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-k-ink flex items-center gap-2">
            <MapPin className="w-4 h-4 text-k-mint" /> รายการจุดวาง QR Code ทั้งหมด ({activeCampaigns.length} จุด)
          </h3>
        </div>

        {activeCampaigns.length === 0 ? (
          <div className="bg-white rounded-squircle-lg p-8 text-center border-2 border-k-border space-y-2">
            <QrCode className="w-9 h-9 text-k-muted mx-auto" />
            <p className="text-sm font-extrabold text-k-ink">ยังไม่ได้สร้างจุดวาง QR Code</p>
            <p className="text-xs text-k-muted">
              กรอกชื่อจุดวางด้านบน เช่น &quot;บอร์ดหน้าคณะแพทย์ ชั้น 1&quot; แล้วกดสร้างได้เลยครับ หรือกดดูโหมด Demo เพื่อดูตัวอย่าง
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeCampaigns.map((camp) => {
              const stat = analytics.ranked.find((r) => r.code === camp.code);
              const qrSrc = qrPreviewMap[camp.code];
              const isSelected = selectedQrId === camp.id;
              const isBusy = busyId === camp.id;
              const qb = quadrantBadge(stat?.quadrant || 'low');

              return (
                <div
                  key={camp.id}
                  className={`bg-white rounded-squircle-lg p-4 sm:p-5 border-2 shadow-card-clean flex flex-col sm:flex-row gap-4 transition-all ${
                    isSelected
                      ? 'border-k-mint ring-2 ring-k-mint/25'
                      : camp.is_active
                        ? 'border-k-border'
                        : 'border-dashed border-k-border opacity-75'
                  }`}
                >
                  {/* Crisp QR Preview Box */}
                  <div className="flex flex-col items-center justify-center shrink-0">
                    <div className="w-32 h-32 rounded-2xl bg-white border-2 border-k-border p-2 flex items-center justify-center shadow-xs">
                      {qrSrc ? (
                        <img
                          src={qrSrc}
                          alt={`QR Code ${camp.location_name}`}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Loader2 className="w-6 h-6 animate-spin text-k-muted" />
                      )}
                    </div>
                    <code className="text-[10px] font-bold text-k-muted mt-1.5">?qr={camp.code}</code>
                  </div>

                  {/* Metadata + Live Stats + Action Buttons */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                            camp.is_active
                              ? 'bg-k-mint-soft text-k-mint-deep'
                              : 'bg-gray-200 text-k-slate'
                          }`}
                        >
                          {camp.is_active ? 'เปิดติดตามอยู่' : 'ปิดชั่วคราว'}
                        </span>
                        {stat && stat.scans > 0 && (
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${qb.cls}`}>
                            {qb.label}
                          </span>
                        )}
                      </div>

                      <h4 className="text-sm font-extrabold text-k-ink leading-snug">
                        {camp.location_name}
                      </h4>
                      <p className="text-[11px] text-k-slate font-semibold">
                        {camp.zone || 'ม.นวมินทราธิราช'}
                        {camp.note ? ` · ${camp.note}` : ''}
                      </p>
                      <p className="text-[10px] text-k-muted">
                        สร้างเมื่อ {formatIsoToDmy(camp.created_at.slice(0, 10), 'th')}
                      </p>

                      {/* Mini Metrics Strip */}
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        <div className="rounded-xl bg-k-surface px-2.5 py-1.5 text-center">
                          <span className="block text-[9px] font-bold text-k-muted">สแกน</span>
                          <span className="text-sm font-extrabold text-k-ink tabular-nums">
                            {stat?.scans ?? 0}
                          </span>
                        </div>
                        <div className="rounded-xl bg-k-mint-soft/75 px-2.5 py-1.5 text-center">
                          <span className="block text-[9px] font-bold text-k-mint-deep">คัดกรอง</span>
                          <span className="text-sm font-extrabold text-k-mint-deep tabular-nums">
                            {stat?.assessRate ?? 0}%
                          </span>
                        </div>
                        <div className="rounded-xl bg-k-blue-soft/75 px-2.5 py-1.5 text-center">
                          <span className="block text-[9px] font-bold text-k-blue-deep">จองคิว</span>
                          <span className="text-sm font-extrabold text-k-blue-deep tabular-nums">
                            {stat?.bookRate ?? 0}%
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-k-border">
                      <button
                        type="button"
                        onClick={() => downloadBrandedPosterPng(camp)}
                        className="px-3 py-1.5 rounded-full bg-k-ink text-white text-[11px] font-extrabold inline-flex items-center gap-1 hover:bg-[#333336] transition-colors"
                      >
                        <Printer className="w-3 h-3 text-k-mint" /> โปสเตอร์พร้อมพิมพ์
                      </button>

                      {qrSrc && (
                        <a
                          href={qrSrc}
                          download={`QR-${camp.code}.png`}
                          className="px-2.5 py-1.5 rounded-full bg-k-surface border border-k-border text-[11px] font-extrabold text-k-ink inline-flex items-center gap-1 hover:bg-white"
                        >
                          <Download className="w-3 h-3" /> QR เปล่า
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopyUrl(camp.code)}
                        className={`px-2.5 py-1.5 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1 border transition-colors ${
                          copiedCode === camp.code
                            ? 'bg-k-mint text-white border-k-mint'
                            : 'bg-white text-k-ink border-k-border hover:border-k-ink/40'
                        }`}
                      >
                        {copiedCode === camp.code ? (
                          <>
                            <Check className="w-3 h-3" /> คัดลอกแล้ว
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> ลิงก์
                          </>
                        )}
                      </button>

                      <a
                        href={`/?qr=${encodeURIComponent(camp.code)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="ทดสอบเปิดลิงก์ QR"
                        className="w-7 h-7 rounded-full bg-k-surface text-k-slate hover:text-k-blue flex items-center justify-center"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>

                      {!useDemo && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleActive(camp)}
                            title={camp.is_active ? 'ปิดชั่วคราว' : 'เปิดใช้งาน'}
                            className="w-7 h-7 rounded-full bg-k-surface text-k-slate hover:text-k-ink flex items-center justify-center"
                          >
                            {camp.is_active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>

                          {confirmDeleteId === camp.id ? (
                            <div className="flex items-center gap-1 bg-k-coral-soft px-2 py-0.5 rounded-full">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeleteCampaign(camp)}
                                className="text-[10px] font-extrabold text-white bg-k-coral px-2 py-0.5 rounded-full"
                              >
                                ลบ
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[10px] font-bold text-k-slate px-1"
                              >
                                ยกเลิก
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(camp.id)}
                              title="ลบจุดวางนี้"
                              className="w-7 h-7 rounded-full bg-k-surface text-k-muted hover:text-k-coral-deep hover:bg-k-coral-soft flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
