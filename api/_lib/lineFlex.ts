import type { LineMessagePayload } from './lineClient.js';

export const CLINIC_LOCATION_SHORT = 'ศูนย์ศุภร ชั้น B3 อาคารทีปังกรรัศมีโชติ';
export const CLINIC_MAPS_URL = 'https://maps.app.goo.gl/X3fiPzpkw4ECQNEUA';
export const CLINIC_HOTLINE_DISPLAY = '063-946-7477 / 063-946-7988';
export const CLINIC_SERVICE_HOURS = 'จันทร์ / อังคาร / พุธ เวลา 09.00 - 12.00 น. และ 13.00 - 15.00 น.';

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
              label: 'ดูแผนที่ศูนย์ศุภร (ชั้น B3)',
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
      text: 'น้องฟุกุเป็นกำลังใจให้เสมอนะครับ ดูแลพักผ่อนให้เต็มที่และค่อย ๆ ก้าวไปทีละนิดนะครับ',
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

const RATING_LEVEL_LABELS: Record<number, { label: string; color: string }> = {
  1: { label: 'ควรปรับปรุงอย่างยิ่ง', color: '#D94662' },
  2: { label: 'ควรปรับปรุง', color: '#E07A22' },
  3: { label: 'พอใช้ / ปานกลาง', color: '#B4730A' },
  4: { label: 'ประทับใจ / ดีมาก', color: '#118C62' },
  5: { label: 'ยอดเยี่ยม / อบอุ่นใจมากที่สุด', color: '#118C62' },
};

/**
 * =========================================================================
 * REPLY CARD A: Illustrated 08:30 Confirmation Reply (Nong Fuku Watercolor Banner)
 * Sent via free LINE Reply API immediately after user taps "ยืนยันนัดหมาย"
 * =========================================================================
 */
export function buildConfirmedReplyFlex(
  booking: FlexBookingSummary,
  assetBaseUrl: string,
  alreadyConfirmed = false
): LineMessagePayload {
  return {
    type: 'flex',
    altText: `NMU-Smile: ยืนยันนัดหมายเรียบร้อยครับ แล้วพบกันเวลา ${booking.timeSlot} น.`,
    contents: {
      type: 'bubble',
      size: 'mega',
      hero: {
        type: 'image',
        url: `${assetBaseUrl}/images/line/card-reply-confirmed.jpg`,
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
                    text: alreadyConfirmed ? 'ยืนยันนัดไว้แล้ว' : 'ยืนยันนัดหมายแล้ว',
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
            text: alreadyConfirmed
              ? 'นัดหมายนี้ได้รับการยืนยันไว้เรียบร้อยแล้วครับ'
              : 'ยืนยันนัดหมายเรียบร้อยครับ!',
            weight: 'bold',
            size: 'md',
            color: '#1E1E22',
            wrap: true,
          },
          {
            type: 'text',
            text: `แล้วพบกันนะครับคุณ${booking.nickname} น้องฟุกุและทีมนักจิตวิทยาศูนย์ศุภรอัปเดตสถานะในระบบและเตรียมพร้อมต้อนรับคุณเรียบร้อยแล้วครับ`,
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
              buildInfoRow('รหัสอ้างอิง', booking.refCode, '#118C62'),
              buildInfoRow('วันที่นัดหมาย', booking.appointmentDate),
              buildInfoRow('ช่วงเวลา', `${booking.timeSlot} น.`, '#118C62'),
              buildInfoRow('สถานที่', booking.location || CLINIC_LOCATION_SHORT, '#2B5CE6'),
              buildInfoRow('โทรศูนย์ศุภร', CLINIC_HOTLINE_DISPLAY, '#4A5568'),
            ],
          },
          {
            type: 'text',
            text: 'หากเดินทางมาไม่ทันหรือต้องการสอบถามเพิ่มเติม สามารถโทรติดต่อศูนย์ศุภรได้ทันทีเลยนะครับ',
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
              label: 'ดูแผนที่ศูนย์ศุภร (ชั้น B3)',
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
 * REPLY CARD B: Illustrated 08:30 Cancellation Reply (Nong Fuku Herbal Tea Cloud)
 * Sent via free LINE Reply API immediately after user taps "ยกเลิกนัด"
 * =========================================================================
 */
export function buildCancelledReplyFlex(
  booking: FlexBookingSummary,
  assetBaseUrl: string,
  liffBaseUrl: string
): LineMessagePayload {
  return {
    type: 'flex',
    altText: `NMU-Smile: ยกเลิกนัดหมายรหัส ${booking.refCode} เรียบร้อยแล้วครับ`,
    contents: {
      type: 'bubble',
      size: 'mega',
      hero: {
        type: 'image',
        url: `${assetBaseUrl}/images/line/card-reply-cancelled.jpg`,
        size: 'full',
        aspectRatio: '16:9',
        aspectMode: 'cover',
        backgroundColor: '#FFF3F0',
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
                backgroundColor: '#FFE8EE',
                cornerRadius: '20px',
                paddingStart: '12px',
                paddingEnd: '12px',
                paddingTop: '4px',
                paddingBottom: '4px',
                flex: 0,
                contents: [
                  {
                    type: 'text',
                    text: 'ยกเลิกนัดหมายแล้ว',
                    size: 'xxs',
                    weight: 'bold',
                    color: '#D94662',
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
            text: 'ยกเลิกนัดหมายเรียบร้อยแล้วครับ',
            weight: 'bold',
            size: 'md',
            color: '#1E1E22',
            wrap: true,
          },
          {
            type: 'text',
            text: `น้องฟุกุคืนคิวช่วงเวลา ${booking.timeSlot} น. ให้เรียบร้อยแล้วนะครับ ไม่ต้องกังวลเลย หากวันไหนพร้อมสามารถกดจองนัดหมายใหม่ หรือแวะพักใจกับน้องฟุกุได้เสมอครับ`,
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
              buildInfoRow('รหัสอ้างอิง', booking.refCode, '#D94662'),
              buildInfoRow('วันที่เดิม', booking.appointmentDate),
              buildInfoRow('ช่วงเวลาเดิม', `${booking.timeSlot} น.`),
              buildInfoRow('เวลาทำการ', 'จ. / อ. / พ. (09.00–12.00, 13.00–15.00)', '#4A5568'),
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
              type: 'uri',
              label: 'จองนัดหมายใหม่เมื่อพร้อม',
              uri: `${liffBaseUrl}?tab=booking`,
            },
          },
          {
            type: 'button',
            style: 'secondary',
            color: '#FAF3E3',
            height: 'sm',
            action: {
              type: 'uri',
              label: 'แวะมุมพักใจ / ฝึกหายใจกับน้องฟุกุ',
              uri: `${liffBaseUrl}?tab=relief`,
            },
          },
        ],
      },
    },
  };
}

/**
 * =========================================================================
 * REPLY CARD C: Illustrated Post-Visit Review Thank-You Card
 * Shows Nong Fuku hugging golden stars + matched 1..5 rating expression badge
 * =========================================================================
 */
export function buildRatedReplyFlex(
  score: number,
  booking: FlexBookingSummary,
  assetBaseUrl: string,
  liffBaseUrl: string,
  alreadyRated = false,
  feedbackToken?: string
): LineMessagePayload {
  const safeScore = Math.max(1, Math.min(5, Math.round(score)));
  const ratingMeta = RATING_LEVEL_LABELS[safeScore] || RATING_LEVEL_LABELS[5];
  const praiseText =
    safeScore >= 4
      ? `ขอบคุณสำหรับคะแนน ${safeScore}/5 นะครับคุณ${booking.nickname}! น้องฟุกุและพี่ ๆ ศูนย์ศุภรดีใจมากเลยที่วันนี้ช่วยให้คุณสบายใจขึ้นได้บ้าง ขอให้มีวันที่อ่อนโยนนะครับ`
      : `ขอบคุณสำหรับคะแนน ${safeScore}/5 นะครับคุณ${booking.nickname} น้องฟุกุและทีมศูนย์ศุภรรับทราบทุกความรู้สึกและจะนำไปดูแลพัฒนาบริการให้ดียิ่งขึ้นเสมอนะครับ`;

  const feedbackUri = feedbackToken
    ? `${liffBaseUrl}?tab=feedback&token=${encodeURIComponent(feedbackToken)}`
    : null;

  const footerButtons: Record<string, unknown>[] = [];
  if (feedbackUri) {
    footerButtons.push({
      type: 'button',
      style: 'primary',
      color: '#1EC98F',
      height: 'sm',
      action: {
        type: 'uri',
        label: 'เขียนข้อเสนอแนะ (ไม่ระบุตัวตน)',
        uri: feedbackUri,
      },
    });
  }
  footerButtons.push({
    type: 'button',
    style: 'secondary',
    color: '#FAF3E3',
    height: 'sm',
    action: {
      type: 'uri',
      label: 'แวะมุมพักใจ / เปิด NMU-Smile',
      uri: `${liffBaseUrl}?tab=relief`,
    },
  });

  return {
    type: 'flex',
    altText: `NMU-Smile: ขอบคุณสำหรับผลประเมิน ${safeScore}/5 นะครับ`,
    contents: {
      type: 'bubble',
      size: 'mega',
      hero: {
        type: 'image',
        url: `${assetBaseUrl}/images/line/card-reply-rated.jpg`,
        size: 'full',
        aspectRatio: '16:9',
        aspectMode: 'cover',
        backgroundColor: '#FFF8E6',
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
                    text: alreadyRated ? 'บันทึกคะแนนไว้แล้ว' : `ประเมิน ${safeScore} / 5 ดาว`,
                    size: 'xxs',
                    weight: 'bold',
                    color: '#B4730A',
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
            text: alreadyRated
              ? 'ระบบบันทึกคะแนนของคุณไว้เรียบร้อยแล้วครับ'
              : 'ขอบคุณสำหรับผลประเมินนะครับ!',
            weight: 'bold',
            size: 'md',
            color: '#1E1E22',
            wrap: true,
          },
          {
            type: 'box',
            layout: 'horizontal',
            backgroundColor: '#FAF3E3',
            cornerRadius: '16px',
            paddingAll: '12px',
            spacing: 'md',
            alignItems: 'center',
            borderWidth: '1px',
            borderColor: '#EDE3CC',
            contents: [
              {
                type: 'box',
                layout: 'vertical',
                width: '56px',
                height: '56px',
                cornerRadius: '12px',
                flex: 0,
                contents: [
                  {
                    type: 'image',
                    url: `${assetBaseUrl}/images/rating/fuku-rate-${safeScore}.jpg`,
                    size: 'full',
                    aspectRatio: '1:1',
                    aspectMode: 'cover',
                    backgroundColor: '#FFFDF7',
                  },
                ],
              },
              {
                type: 'box',
                layout: 'vertical',
                spacing: 'xs',
                flex: 1,
                contents: [
                  {
                    type: 'text',
                    text: `คะแนนความพึงพอใจ: ${safeScore} / 5`,
                    size: 'xs',
                    weight: 'bold',
                    color: '#1E1E22',
                  },
                  {
                    type: 'text',
                    text: ratingMeta.label,
                    size: 'xs',
                    weight: 'bold',
                    color: ratingMeta.color,
                    wrap: true,
                  },
                  {
                    type: 'text',
                    text: `รหัสอ้างอิง ${booking.refCode}`,
                    size: 'xxs',
                    color: '#828996',
                  },
                ],
              },
            ],
          },
          {
            type: 'text',
            text: praiseText,
            size: 'xs',
            color: '#5A6170',
            wrap: true,
          },
          {
            type: 'text',
            text: 'หากมีข้อเสนอแนะเพิ่มเติม สามารถกดปุ่มด้านล่างได้เลยครับ ไม่มีการเก็บข้อมูลส่วนตัวใด ๆ ของผู้เสนอแนะ',
            size: 'xxs',
            color: '#118C62',
            weight: 'bold',
            wrap: true,
          },
          {
            type: 'text',
            text: `ศูนย์ศุภรเปิดให้บริการ${CLINIC_SERVICE_HOURS} • โทร. ${CLINIC_HOTLINE_DISPLAY}`,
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
        contents: footerButtons,
      },
    },
  };
}

/**
 * Compact NMU-Smile Reply Card for Webhook postback responses (Welcome / Fallback / Already Processed).
 */
export function buildCompactStatusFlex(options: {
  badge: string;
  badgeBg: string;
  badgeColor: string;
  title: string;
  body: string;
  altText: string;
  heroImageUrl?: string;
  ctaLabel?: string;
  ctaUri?: string;
}): LineMessagePayload {
  const hero = options.heroImageUrl
    ? {
        type: 'image',
        url: options.heroImageUrl,
        size: 'full',
        aspectRatio: '16:9',
        aspectMode: 'cover',
        backgroundColor: '#FAF3E3',
      }
    : undefined;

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
      size: options.heroImageUrl ? 'mega' : 'kilo',
      ...(hero ? { hero } : {}),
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

/**
 * =========================================================================
 * CRISIS EMERGENCY SAFETY CARD (Layer 1 Guardrail — Zero AI Latency)
 * Triggered immediately when incoming text matches self-harm / crisis signals.
 * =========================================================================
 */
export function buildCrisisEmergencyFlex(
  assetBaseUrl: string,
  liffBaseUrl: string
): LineMessagePayload {
  return {
    type: 'flex',
    altText: 'NMU-Smile: คุณไม่ได้อยู่คนเดียว ติดต่อสายด่วนสุขภาพจิต 1323 หรือศูนย์ศุภรได้ทันทีครับ',
    contents: {
      type: 'bubble',
      size: 'mega',
      hero: {
        type: 'image',
        url: `${assetBaseUrl}/images/line/card-reply-cancelled.jpg`,
        size: 'full',
        aspectRatio: '16:9',
        aspectMode: 'cover',
        backgroundColor: '#FFF0F3',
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
                backgroundColor: '#FFE8EE',
                cornerRadius: '20px',
                paddingStart: '12px',
                paddingEnd: '12px',
                paddingTop: '4px',
                paddingBottom: '4px',
                flex: 0,
                contents: [
                  {
                    type: 'text',
                    text: 'ช่องทางช่วยเหลือเร่งด่วน',
                    size: 'xxs',
                    weight: 'bold',
                    color: '#D94662',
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
            text: 'คุณไม่ได้อยู่คนเดียวนะครับ ให้ผู้เชี่ยวชาญช่วยรับฟังตอนนี้เลยนะ',
            weight: 'bold',
            size: 'md',
            color: '#1E1E22',
            wrap: true,
          },
          {
            type: 'text',
            text: 'หากตอนนี้ใจกำลังหนักมาก ๆ หรือรู้สึกไม่ปลอดภัย คุณสามารถกดปุ่มด้านล่างเพื่อโทรคุยกับผู้เชี่ยวชาญได้ทันที ข้อมูลทุกอย่างเป็นความลับครับ',
            size: 'xs',
            color: '#5A6170',
            wrap: true,
          },
          {
            type: 'box',
            layout: 'vertical',
            backgroundColor: '#FFF5F7',
            cornerRadius: '16px',
            paddingAll: '14px',
            spacing: 'sm',
            borderWidth: '1px',
            borderColor: '#FFD6DF',
            contents: [
              buildInfoRow('สายด่วน 24 ชม.', '1323 (กรมสุขภาพจิต ฟรี)', '#D94662'),
              buildInfoRow('ศูนย์ศุภร (ม.นวมินทราธิราช)', CLINIC_HOTLINE_DISPLAY, '#2B5CE6'),
              buildInfoRow('สถานที่', CLINIC_LOCATION_SHORT, '#4A5568'),
              buildInfoRow('เวลาทำการ', 'จ. / อ. / พ. (09.00–12.00, 13.00–15.00)', '#4A5568'),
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
            color: '#E54868',
            height: 'sm',
            action: {
              type: 'uri',
              label: 'โทรสายด่วนสุขภาพจิต 1323 (ฟรี 24 ชม.)',
              uri: 'tel:1323',
            },
          },
          {
            type: 'button',
            style: 'primary',
            color: '#3D7EFF',
            height: 'sm',
            action: {
              type: 'uri',
              label: 'โทรศูนย์ศุภร 063-946-7477',
              uri: 'tel:0639467477',
            },
          },
          {
            type: 'button',
            style: 'secondary',
            color: '#FAF3E3',
            height: 'sm',
            action: {
              type: 'uri',
              label: 'โทรศูนย์ศุภร (เบอร์สำรอง) 063-946-7988',
              uri: 'tel:0639467988',
            },
          },
          {
            type: 'button',
            style: 'secondary',
            color: '#E6FAF3',
            height: 'sm',
            action: {
              type: 'uri',
              label: 'นัดหมายเข้าพบนักจิตวิทยา ศูนย์ศุภร',
              uri: `${liffBaseUrl}?tab=booking`,
            },
          },
        ],
      },
    },
  };
}
