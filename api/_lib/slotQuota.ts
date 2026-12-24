import type { SupabaseClient } from '@supabase/supabase-js';

export const DEFAULT_SLOT_CAPACITY_FALLBACK = 2;

export const STANDARD_SERVICE_SLOTS = [
  '09:00 - 10:00',
  '10:00 - 11:00',
  '11:00 - 12:00',
  '13:00 - 14:00',
  '14:00 - 15:00',
] as const;

/**
 * Resolves the hidden per-hour slot capacity for a given date & time slot.
 * Priority:
 *  1. Specific (date_iso, time_slot) override in `slot_quota_overrides`
 *  2. Whole-day (date_iso, '__ALL__') override in `slot_quota_overrides`
 *  3. Global default in `booking_settings.default_slot_capacity`
 *  4. Fallback = 2 patients per hour
 */
export async function getEffectiveSlotCapacityMap(
  supabase: SupabaseClient,
  dateIso?: string | null
): Promise<{ defaultCapacity: number; capacityBySlot: Record<string, number> }> {
  let defaultCapacity = DEFAULT_SLOT_CAPACITY_FALLBACK;

  try {
    const { data: settingsRow } = await supabase
      .from('booking_settings')
      .select('default_slot_capacity')
      .eq('id', 1)
      .maybeSingle();

    if (
      settingsRow &&
      typeof settingsRow.default_slot_capacity === 'number' &&
      settingsRow.default_slot_capacity >= 0
    ) {
      defaultCapacity = settingsRow.default_slot_capacity;
    }
  } catch {
    // Table not created yet -> keep default 2/hour
  }

  let dayOverride: number | null = null;
  const perSlotOverrides: Record<string, number> = {};

  if (dateIso) {
    try {
      const { data: overrides } = await supabase
        .from('slot_quota_overrides')
        .select('time_slot, capacity')
        .eq('date_iso', dateIso);

      if (Array.isArray(overrides)) {
        for (const row of overrides) {
          if (typeof row.capacity !== 'number') continue;
          if (row.time_slot === '__ALL__') {
            dayOverride = row.capacity;
          } else if (row.time_slot) {
            perSlotOverrides[row.time_slot] = row.capacity;
          }
        }
      }
    } catch {
      // Table not created yet -> ignore
    }
  }

  const capacityBySlot: Record<string, number> = {};
  for (const slot of STANDARD_SERVICE_SLOTS) {
    if (typeof perSlotOverrides[slot] === 'number') {
      capacityBySlot[slot] = perSlotOverrides[slot];
    } else if (dayOverride !== null) {
      capacityBySlot[slot] = dayOverride;
    } else {
      capacityBySlot[slot] = defaultCapacity;
    }
  }

  return { defaultCapacity, capacityBySlot };
}

/**
 * Counts active ('pending' | 'confirmed') appointments for each slot on a given date.
 */
export async function getActiveSlotCounts(
  supabase: SupabaseClient,
  appointmentDate: string,
  appointmentDateIso?: string | null,
  channel = 'onsite',
  excludeBookingId?: string
): Promise<Record<string, number>> {
  let query = supabase
    .from('appointments')
    .select('id, time_slot, appointment_date, appointment_date_iso')
    .eq('channel', channel)
    .in('status', ['pending', 'confirmed']);

  if (appointmentDateIso) {
    query = query.or(
      `appointment_date.eq.${appointmentDate},appointment_date_iso.eq.${appointmentDateIso}`
    );
  } else {
    query = query.eq('appointment_date', appointmentDate);
  }

  const { data, error } = await query;
  if (error || !Array.isArray(data)) {
    // Retry simple query if `appointment_date_iso` column does not exist yet
    const { data: legacyData } = await supabase
      .from('appointments')
      .select('id, time_slot')
      .eq('appointment_date', appointmentDate)
      .eq('channel', channel)
      .in('status', ['pending', 'confirmed']);

    const counts: Record<string, number> = {};
    for (const row of legacyData || []) {
      if (excludeBookingId && row.id === excludeBookingId) continue;
      counts[row.time_slot] = (counts[row.time_slot] || 0) + 1;
    }
    return counts;
  }

  const counts: Record<string, number> = {};
  for (const row of data) {
    if (excludeBookingId && row.id === excludeBookingId) continue;
    counts[row.time_slot] = (counts[row.time_slot] || 0) + 1;
  }
  return counts;
}

/**
 * Checks whether a date (YYYY-MM-DD) has been marked as a closed holiday / non-service day by staff.
 * Gracefully returns null if the `closed_dates` table does not exist yet.
 */
export async function getClosedDateReason(
  supabase: SupabaseClient,
  dateIso?: string | null
): Promise<string | null> {
  if (!dateIso) return null;
  try {
    const { data, error } = await supabase
      .from('closed_dates')
      .select('reason')
      .eq('date_iso', dateIso)
      .maybeSingle();

    if (error || !data) return null;
    return String(data.reason || 'วันหยุดทำการ').trim() || 'วันหยุดทำการ';
  } catch {
    return null;
  }
}

/**
 * Returns ONLY the list of full (unavailable) time slots without revealing exact quota numbers to clients.
 * If the date is marked closed in `closed_dates`, all standard slots are marked unavailable.
 */
export async function getFullSlotsForDate(
  supabase: SupabaseClient,
  appointmentDate: string,
  appointmentDateIso?: string | null,
  channel = 'onsite',
  excludeBookingId?: string
): Promise<string[]> {
  const closedReason = await getClosedDateReason(supabase, appointmentDateIso);
  if (closedReason) {
    return [...STANDARD_SERVICE_SLOTS];
  }

  const [{ defaultCapacity, capacityBySlot }, counts] = await Promise.all([
    getEffectiveSlotCapacityMap(supabase, appointmentDateIso),
    getActiveSlotCounts(supabase, appointmentDate, appointmentDateIso, channel, excludeBookingId),
  ]);

  const allSlots = new Set<string>([
    ...STANDARD_SERVICE_SLOTS,
    ...Object.keys(counts),
  ]);

  const fullSlots: string[] = [];
  for (const slot of allSlots) {
    const cap = typeof capacityBySlot[slot] === 'number' ? capacityBySlot[slot] : defaultCapacity;
    const booked = counts[slot] || 0;
    if (booked >= cap) {
      fullSlots.push(slot);
    }
  }
  return fullSlots;
}
