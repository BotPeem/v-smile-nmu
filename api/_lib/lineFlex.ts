import type { LineMessagePayload } from './lineClient.js';

export const CLINIC_LOCATION_SHORT = 'ศูนย์ศุภระ ชั้น B3 อาคารทีปังกรรัศมีโชติ';
export const CLINIC_MAPS_URL = 'https://maps.app.goo.gl/X3fiPzpkw4ECQNEUA';

export interface FlexBookingSummary {
  id: string;
  refCode: string;
  appointmentDate: string;
  timeSlot: string;
  nickname: string;
  affiliation?: string;
  yearLevel?: string;
  preferredLanguage?: string;
  location?: string;
}

export interface FlexNextBookingSummary {
  appointmentDate: string;
  timeSlot: string;
  refCode?: string;
}

function formatAffiliationLabel(affiliation?: string, yearLevel?: string): string {
  if (!affiliation) return '-';
  if (yearLevel && affiliation !== 'บุคลากร') {
    return `${affiliation} (${yearLevel})`;
  }
  return affiliation;
}

function formatLanguageLabel(lang?: string): string {
  return lang === 'en' ? 'English' : 'ภาษาไทย';
}

function buildInfoRow(label: string, value: string, valueColor = '#1E1E22') {
  return {
    type: 'box',
    layout: 'baseline',
    spacing: 'sm',
    contents: [
      {
        type: 'text',
        text: label,
        color: '#6E7480',
        size: 'xs',
        weight: 'bold',
        flex: 3,
      },
      {
        type: 'text',
        text: value || '-',
        color: valueColor,
        size: 'xs',
        weight: 'bold',
        align: 'end',
        wrap: true,
        flex: 5,
      },
    ],
  };
}

/**
 * =========================================================================
 * CARD 1: Booking Confirmation (Flow 1 — Sent immediately after web booking)
 * NMU-Smile Warm Cream & Mint Kodomamo Pastel Slip Card
 * Privacy-First altText: Neutral wording safe for lock-screen notifications
 * =========================================================================
 */
export function buildBookingConfirmFlex(
  booking: FlexBookingSummary,
  assetBaseUrl: string,
  liffBaseUrl: string,
  isRescheduled = false
): LineMessagePayload {
  const manageUrl = `${liffBaseUrl}?tab=booking&reschedule=${encodeURIComponent(booking.id)}`;
  const rows: Record<string, unknown>[] = [
    buildInfoRow('รหัสอ้างอิง', booking.refCode, '#118C62'),
    buildInfoRow('วันที่นัดหมาย', booking.appointmentDate),
    buildInfoRow('ช่วงเวลา', `${booking.timeSlot} น.`),
    buildInfoRow('นามแฝง', booking.nickname),
  ];

  if (booking.affiliation) {
    rows.push(buildInfoRow('สังกัด', formatAffiliationLabel(booking.affiliation, booking.yearLevel)));
  }
  if (booking.preferredLanguage) {
    rows.push(buildInfoRow('ภาษาสื่อสาร', formatLanguageLabel(booking.preferredLanguage)));
  }
  rows.push(buildInfoRow('สถานที่', booking.location || CLINIC_LOCATION_SHORT, '#2B5CE6'));

  return {
    type: 'flex',
    altText: isRescheduled
      ? `NMU-Smile: เปลี่ยนวันนัดหมายเรียบร้อย (${booking.appointmentDate})`
      : `NMU-Smile: บันทึกนัดหมายเรียบร้อยแล้ว (${booking.appointmentDate})`,
    contents: {
      type: 'bubble',
      size: 'mega',
      hero: {
        type: 'image',
        url: `${assetBaseUrl}/images/line/card-confirm-hero.jpg`,
        size: 'full',
        aspectRatio: '16:9',
        aspectMode: 'cover',
        backgroundColor: '#FAF3E3',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#FFFFFF',
        paddingAll: '18px',
        spacing: 'md',
        contents: [
          {
            type: 'box',
            layout: 'horizontal',
            alignItems: 'center',
            justifyContent: 'space-between',
            contents: [
              {
                type: 'box',
                layout: 'vertical',
                backgroundColor: '#E6FAF3',
                cornerRadius: '20px',
                paddingStart: '12px',
                paddingEnd: '12px',
                paddingTop: '4px',
                paddingBottom: '4px',
                flex: 0,
                contents: [
                  {
                    type: 'text',
                    text: isRescheduled ? 'เลื่อนนัดเรียบร้อย' : 'บันทึกนัดหมายแล้ว',
                    size: 'xxs',
                    weight: 'bold',
                    color: '#118C62',
                  },
                ],
              },
              {
                type: 'text',
                text: 'NMU-Smile',
                size: 'xs',
                weight: 'bold',
                color: '#1EC98F',
                align: 'end',
              },
            ],
          },
          {
            type: 'text',
            text: isRescheduled
              ? 'อัปเดตวันนัดหมายให้แล้วครับ'
              : 'ได้รับคำขอนัดหมายเรียบร้อยแล้วครับ',
            weight: 'bold',
            size: 'md',
            color: '#1E1E22',
            wrap: true,
          },
          {
            type: 'text',
            text: 'น้องฟุกุสรุปรายละเอียดนัดหมายไว้ให้ด้านล่างนะครับ ข้อมูลทั้งหมดถูกเก็บเป็นความลับตามมาตรฐาน PDPA',
            size: 'xs',
            color: '#5A6170',
            wrap: true,
          },
          {
            type: 'box',
            layout: 'vertical',
            backgroundColor: '#FAF3E3',
            cornerRadius: '16px',
            paddingAll: '14px',
            spacing: 'sm',
            borderWidth: '1px',
            borderColor: '#EDE3CC',
            contents: rows,
          },
          {
            type: 'text',
            text: 'ในเช้าวันนัดเวลา 08:30 น. น้องฟุกุจะส่งข้อความเตือนพร้อมปุ่มยืนยันนัดให้อีกครั้งนะครับ',
            size: 'xxs',
            color: '#828996',
            wrap: true,
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#FFFFFF',
        paddingStart: '18px',
        paddingEnd: '18px',
        paddingBottom: '18px',
        paddingTop: '4px',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            color: '#1EC98F',
            height: 'sm',
            action: {
              type: 'uri',
              label: 'จัดการนัดหมาย / เลื่อนนัด',
              uri: manageUrl,
            },
          },
          {
            type: 'button',
            style: 'secondary',
            color: '#FAF3E3',
            height: 'sm',
            action: {
              type: 'uri',
              label: 'ดูแผนที่ศูนย์ศุภระ (ชั้น B3)',
              uri: CLINIC_MAPS_URL,
            },
          },
        ],
      },
    },
  };
}

/**
 * =========================================================================
 * CARD 2: Appointment Day Reminder (Flow 2 — Auto-sent at 08:30 AM ICT)
 * Warm Honey Pastel Card with 3 interactive buttons: Confirm / Reschedule / Cancel
 * =========================================================================
 */
export function buildReminderFlex(
  booking: FlexBookingSummary,
  assetBaseUrl: string,
  liffBaseUrl: string
): LineMessagePayload {
  const rescheduleUrl = `${liffBaseUrl}?tab=booking&reschedule=${encodeURIComponent(booking.id)}`;

  return {
    type: 'flex',
    altText: `NMU-Smile: แจ้งเตือนนัดหมายวันนี้ เวลา ${booking.timeSlot} น.`,
    contents: {
      type: 'bubble',
      size: 'mega',
      hero: {
        type: 'image',
        url: `${assetBaseUrl}/images/line/card-remind-hero.jpg`,
        size: 'full',
        aspectRatio: '16:9',
        aspectMode: 'cover',
        backgroundColor: '#FFF6DA',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#FFFFFF',
        paddingAll: '18px',
        spacing: 'md',
        contents: [
          {
            type: 'box',
            layout: 'horizontal',
            alignItems: 'center',
            justifyContent: 'space-between',
            contents: [
              {
                type: 'box',
                layout: 'vertical',
                backgroundColor: '#FFF4D2',
                cornerRadius: '20px',
                paddingStart: '12px',
                paddingEnd: '12px',
                paddingTop: '4px',
                paddingBottom: '4px',
                flex: 0,
                contents: [
                  {
                    type: 'text',
                    text: 'แจ้งเตือนนัดหมายวันนี้',
                    size: 'xxs',
                    weight: 'bold',
                    color: '#B4730A',
                  },
                ],
              },
              {
                type: 'text',
                text: '08:30 น.',
                size: 'xs',
                weight: 'bold',
                color: '#B4730A',
                align: 'end',
              },
            ],
          },
          {
            type: 'text',
            text: `อรุณสวัสดิ์ครับคุณ${booking.nickname}`,
            weight: 'bold',
            size: 'md',
            color: '#1E1E22',
            wrap: true,
          },
          {
            type: 'text',
            text: 'วันนี้มีนัดหมายตามรายละเอียดด้านล่างครับ สามารถกดยืนยัน เลื่อนนัด หรือยกเลิกนัดจากปุ่มด้านล่างได้เลย',
            size: 'xs',
            color: '#5A6170',
            wrap: true,
          },
          {
            type: 'box',
            layout: 'vertical',
            backgroundColor: '#FAF3E3',
            cornerRadius: '16px',
            paddingAll: '14px',
            spacing: 'sm',
            borderWidth: '1px',
            borderColor: '#EDE3CC',
            contents: [
              buildInfoRow('รหัสอ้างอิง', booking.refCode, '#B4730A'),
              buildInfoRow('วันที่', booking.appointmentDate),
              buildInfoRow('เวลา', `${booking.timeSlot} น.`, '#118C62'),
              buildInfoRow('สถานที่', booking.location || CLINIC_LOCATION_SHORT, '#2B5CE6'),
            ],
          },
        ],
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#FFFFFF',
        paddingStart: '18px',
        paddingEnd: '18px',
        paddingBottom: '18px',
        paddingTop: '4px',
        spacing: 'sm',
        contents: [
          {
            type: 'button',
            style: 'primary',
            color: '#1EC98F',
            height: 'sm',
            action: {
              type: 'postback',
              label: 'ยืนยันนัดหมาย',
              data: `action=confirm&booking_id=${booking.id}`,
              displayText: 'ยืนยันนัดหมายวันนี้ครับ',
            },
          },
          {
            type: 'box',
            layout: 'horizontal',
            spacing: 'sm',
            contents: [
              {
                type: 'button',
                style: 'secondary',
                color: '#FAF3E3',
                height: 'sm',
                flex: 1,
                action: {
                  type: 'uri',
                  label: 'เลื่อนนัด',
                  uri: rescheduleUrl,
                },
              },
              {
                type: 'button',
                style: 'secondary',
                color: '#FFE8EE',
                height: 'sm',
                flex: 1,
                action: {
                  type: 'postback',
                  label: 'ยกเลิกนัด',
                  data: `action=cancel&booking_id=${booking.id}`,
                  displayText: 'ขอยกเลิกนัดหมายครับ',
                },
              },
            ],
          },
        ],
      },
    },
  };
}

/**
 * =========================================================================
 * CARD 3: Post-Visit Summary + Optional Next Appointment + 5-Level In-Chat Rating
 * (Flow 3 — Triggered when Staff clicks "บันทึกและจบการตรวจ" in AdminScreen)
 * =========================================================================
 */
export function buildPostVisitEvaluationFlex(
  booking: FlexBookingSummary,
  assetBaseUrl: string,
  nextAppointment?: FlexNextBookingSummary | null
): LineMessagePayload {
  const bodyContents: Record<string, unknown>[] = [
    {
      type: 'box',
      layout: 'horizontal',
      alignItems: 'center',
      justifyContent: 'space-between',
      contents: [
        {
          type: 'box',
          layout: 'vertical',
          backgroundColor: '#E6FAF3',
          cornerRadius: '20px',
          paddingStart: '12px',
          paddingEnd: '12px',
          paddingTop: '4px',
          paddingBottom: '4px',
          flex: 0,
          contents: [
            {
              type: 'text',
              text: 'เสร็จสิ้นการรับบริการ',
              size: 'xxs',
              weight: 'bold',
              color: '#118C62',
            },
          ],
        },
        {
          type: 'text',
          text: 'NMU-Smile',
          size: 'xs',
          weight: 'bold',
          color: '#1EC98F',
          align: 'end',
        },
      ],
    },
    {
      type: 'text',
      text: `ขอบคุณที่มาพบกันวันนี้นะครับคุณ${booking.nickname}`,
      weight: 'bold',
      size: 'md',
      color: '#1E1E22',
      wrap: true,
    },
    {
      type: 'text',
      text: 'น้องฟุกุเป็นกำลังใจให้เสมอนะครับ ดูแลพักผ่อนให้เต็มที่และค่อยๆ ก้าวไปทีละนิดนะครับ',
      size: 'xs',
      color: '#5A6170',
      wrap: true,
    },
  ];

  // Optional Section 1: Next Follow-Up Appointment Box
  if (nextAppointment && nextAppointment.appointmentDate && nextAppointment.timeSlot) {
    bodyContents.push({
      type: 'box',
      layout: 'vertical',
      backgroundColor: '#EEF4FF',
      cornerRadius: '16px',
      paddingAll: '14px',
      spacing: 'sm',
      borderWidth: '1px',
      borderColor: '#C8DCFF',
      contents: [
        {
          type: 'text',
          text: 'นัดหมายครั้งถัดไปของคุณ',
          size: 'xs',
          weight: 'bold',
          color: '#2B5CE6',
        },
        buildInfoRow('วันที่นัดต่อ', nextAppointment.appointmentDate, '#1E1E22'),
        buildInfoRow('ช่วงเวลา', `${nextAppointment.timeSlot} น.`, '#2B5CE6'),
        buildInfoRow('สถานที่', CLINIC_LOCATION_SHORT, '#4A5568'),
      ],
    });
  }

  // Section 2: In-Chat 5-Level Nong Fuku Rating Horizontal Row
  const ratingButtons = [1, 2, 3, 4, 5].map((score) => ({
    type: 'box',
    layout: 'vertical',
    flex: 1,
    backgroundColor: '#FFFDF7',
    cornerRadius: '12px',
    paddingAll: '4px',
    borderWidth: '1px',
    borderColor: '#EDE3CC',
    alignItems: 'center',
    action: {
      type: 'postback',
      label: `ให้คะแนน ${score} เต็ม 5`,
      data: `action=rate&booking_id=${booking.id}&score=${score}`,
      displayText: `ให้คะแนนความพึงพอใจ ${score}/5 ครับ`,
    },
    contents: [
      {
        type: 'image',
        url: `${assetBaseUrl}/images/rating/fuku-rate-${score}.jpg`,
        size: 'full',
        aspectRatio: '1:1',
        aspectMode: 'cover',
        backgroundColor: '#FFFDF7',
      },
      {
        type: 'text',
        text: String(score),
        size: 'xs',
        weight: 'bold',
        color: '#1E1E22',
        align: 'center',
        margin: 'xs',
      },
    ],
  }));

  bodyContents.push({
    type: 'box',
    layout: 'vertical',
    backgroundColor: '#FAF3E3',
    cornerRadius: '16px',
    paddingAll: '14px',
    spacing: 'sm',
    borderWidth: '1px',
    borderColor: '#EDE3CC',
    contents: [
      {
        type: 'text',
        text: 'วันนี้รู้สึกอย่างไรบ้างครับ?',
        size: 'sm',
        weight: 'bold',
        color: '#1E1E22',
        align: 'center',
      },
      {
        type: 'text',
        text: 'แตะที่รูปน้องฟุกุเพื่อให้คะแนนความพึงพอใจได้เลย (1–5)',
        size: 'xxs',
        color: '#6E7480',
        align: 'center',
        wrap: true,
      },
      {
        type: 'box',
        layout: 'horizontal',
        spacing: 'xs',
        margin: 'sm',
        contents: ratingButtons,
      },
      {
        type: 'box',
        layout: 'horizontal',
        justifyContent: 'space-between',
        margin: 'xs',
        contents: [
          {
            type: 'text',
            text: '1 น้อยที่สุด',
            size: 'xxs',
            color: '#828996',
          },
          {
            type: 'text',
            text: '5 มากที่สุด',
            size: 'xxs',
            color: '#118C62',
            weight: 'bold',
            align: 'end',
          },
        ],
      },
    ],
  });

  return {
    type: 'flex',
    altText: nextAppointment
      ? `NMU-Smile: ขอบคุณที่มาพบกันวันนี้ และสรุปนัดครั้งถัดไป (${nextAppointment.appointmentDate})`
      : 'NMU-Smile: ขอบคุณที่มารับบริการวันนี้ แตะเพื่อให้คะแนนได้เลย',
    contents: {
      type: 'bubble',
      size: 'mega',
      hero: {
        type: 'image',
        url: `${assetBaseUrl}/images/line/card-complete-hero.jpg`,
        size: 'full',
        aspectRatio: '16:9',
        aspectMode: 'cover',
        backgroundColor: '#E6FAF3',
      },
      body: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#FFFFFF',
        paddingAll: '18px',
        spacing: 'md',
        contents: bodyContents,
      },
    },
  };
}

/**
 * Compact NMU-Smile Reply Card for Webhook postback responses (Confirm / Cancel / Rate / Already Processed).
 */
export function buildCompactStatusFlex(options: {
  badge: string;
  badgeBg: string;
  badgeColor: string;
  title: string;
  body: string;
  altText: string;
  ctaLabel?: string;
  ctaUri?: string;
}): LineMessagePayload {
  const footer =
    options.ctaLabel && options.ctaUri
      ? {
          type: 'box',
          layout: 'vertical',
          backgroundColor: '#FFFFFF',
          paddingStart: '16px',
          paddingEnd: '16px',
          paddingBottom: '16px',
          paddingTop: '0px',
          contents: [
            {
              type: 'button',
              style: 'primary',
              color: '#1EC98F',
              height: 'sm',
              action: {
                type: 'uri',
                label: options.ctaLabel,
                uri: options.ctaUri,
              },
            },
          ],
        }
      : undefined;

  return {
    type: 'flex',
    altText: options.altText,
    contents: {
      type: 'bubble',
      size: 'kilo',
      body: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#FFFFFF',
        paddingAll: '16px',
        spacing: 'sm',
        contents: [
          {
            type: 'box',
            layout: 'horizontal',
            contents: [
              {
                type: 'box',
                layout: 'vertical',
                backgroundColor: options.badgeBg,
                cornerRadius: '20px',
                paddingStart: '10px',
                paddingEnd: '10px',
                paddingTop: '3px',
                paddingBottom: '3px',
                flex: 0,
                contents: [
                  {
                    type: 'text',
                    text: options.badge,
                    size: 'xxs',
                    weight: 'bold',
                    color: options.badgeColor,
                  },
                ],
              },
            ],
          },
          {
            type: 'text',
            text: options.title,
            weight: 'bold',
            size: 'sm',
            color: '#1E1E22',
            wrap: true,
          },
          {
            type: 'text',
            text: options.body,
            size: 'xs',
            color: '#5A6170',
            wrap: true,
          },
        ],
      },
      ...(footer ? { footer } : {}),
    },
  };
}
