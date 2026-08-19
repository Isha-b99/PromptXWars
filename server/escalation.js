import db from './db.js';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { sendEmergencyAlert } from './email.js';

/**
 * Triggers emergency escalation for a session (either manual SOS or missed check-in)
 */
export async function triggerSosForSession({
  sessionId,
  eventType = 'MANUAL_SOS', // 'MANUAL_SOS' | 'MISSED_CHECKIN'
  latitude = null,
  longitude = null,
  accuracy = null,
  baseUrl = 'http://localhost:3000'
}) {
  const session = db.prepare(`
    SELECT s.*, p.full_name, p.phone as user_phone, p.email as user_email
    FROM safety_sessions s
    JOIN profiles p ON s.user_id = p.id
    WHERE s.id = ?
  `).get(sessionId);

  if (!session) {
    throw new Error('Session not found');
  }

  if (session.status === 'SOS_TRIGGERED') {
    return { message: 'SOS already active for this session' };
  }

  // Use session latest coordinates if none provided
  const finalLat = latitude ?? session.last_location_latitude;
  const finalLng = longitude ?? session.last_location_longitude;
  const finalAcc = accuracy ?? session.last_location_accuracy;

  // 1. Update session status
  db.prepare(`
    UPDATE safety_sessions
    SET status = 'SOS_TRIGGERED',
        last_location_latitude = COALESCE(?, last_location_latitude),
        last_location_longitude = COALESCE(?, last_location_longitude),
        last_location_accuracy = COALESCE(?, last_location_accuracy),
        last_location_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(finalLat, finalLng, finalAcc, sessionId);

  // 2. Mark any pending check-in as MISSED
  db.prepare(`
    UPDATE check_ins
    SET status = 'MISSED', responded_at = CURRENT_TIMESTAMP
    WHERE session_id = ? AND status = 'PENDING'
  `).run(sessionId);

  // 3. Create emergency event
  const emergencyEventId = uuidv4();
  db.prepare(`
    INSERT INTO emergency_events (
      id, user_id, session_id, event_type, latitude, longitude, accuracy, status, triggered_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', CURRENT_TIMESTAMP)
  `).run(emergencyEventId, session.user_id, sessionId, eventType, finalLat, finalLng, finalAcc);

  // 4. Log timeline event
  const sosTitle = eventType === 'MISSED_CHECKIN'
    ? '🚨 SOS Auto-Escalated (Missed Check-In)'
    : '🚨 Manual SOS Triggered by User';
  const sosDesc = eventType === 'MISSED_CHECKIN'
    ? 'User failed to respond to safety check-in within grace period. System automatically escalated to emergency.'
    : 'User activated 3-second emergency hold button.';

  db.prepare(`
    INSERT INTO timeline_events (id, session_id, event_type, title, description, latitude, longitude)
    VALUES (?, ?, 'SOS_TRIGGERED', ?, ?, ?, ?)
  `).run(uuidv4(), sessionId, sosTitle, sosDesc, finalLat, finalLng);

  // 5. Retrieve selected active contacts for this session
  let contacts = db.prepare(`
    SELECT tc.*
    FROM trusted_contacts tc
    JOIN session_contacts sc ON tc.id = sc.contact_id
    WHERE sc.session_id = ? AND tc.active = 1
    ORDER BY tc.priority ASC
  `).all(sessionId);

  // Fallback to all active contacts for user if none attached to session_contacts
  if (!contacts || contacts.length === 0) {
    contacts = db.prepare(`
      SELECT * FROM trusted_contacts
      WHERE user_id = ? AND active = 1
      ORDER BY priority ASC
    `).all(session.user_id);
  }

  const notificationsSent = [];

  for (const contact of contacts) {
    // Generate secure random access token
    const tokenHash = crypto.randomBytes(32).toString('hex');
    const tokenId = uuidv4();
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(); // 48 hours validity

    db.prepare(`
      INSERT INTO emergency_access_tokens (
        id, emergency_event_id, contact_id, token_hash, expires_at
      ) VALUES (?, ?, ?, ?, ?)
    `).run(tokenId, emergencyEventId, contact.id, tokenHash, expiresAt);

    // Send real notification
    try {
      const alertResult = await sendEmergencyAlert({
        emergencyEventId,
        contact,
        userName: session.full_name,
        userPhone: session.user_phone,
        eventType,
        latitude: finalLat,
        longitude: finalLng,
        accuracy: finalAcc,
        triggeredAt: new Date().toISOString(),
        emergencyToken: tokenHash,
        baseUrl
      });
      notificationsSent.push(alertResult);
    } catch (err) {
      console.error(`Failed to notify contact ${contact.email}:`, err);
    }
  }

  // Log timeline for notifications
  db.prepare(`
    INSERT INTO timeline_events (id, session_id, event_type, title, description)
    VALUES (?, ?, 'NOTIFICATION_SENT', 'Emergency Alerts Dispatched', ?)
  `).run(
    uuidv4(),
    sessionId,
    `Dispatched secure emergency tracking links to ${contacts.length} trusted contact(s).`
  );

  return {
    emergencyEventId,
    sessionId,
    status: 'SOS_TRIGGERED',
    eventType,
    contactsNotified: notificationsSent.length,
    notifications: notificationsSent
  };
}

/**
 * Background watcher that polls active sessions and escalates when overdue
 */
export function startEscalationWatcher(baseUrl = 'http://localhost:3000') {
  console.log('[Rakshak Engine] Escalation background watcher started (5s check interval)');

  setInterval(async () => {
    try {
      const now = new Date();

      // 1. Check sessions in ACTIVE status that should transition to CHECK_IN_REQUIRED
      const dueSessions = db.prepare(`
        SELECT * FROM safety_sessions
        WHERE status = 'ACTIVE'
      `).all();

      for (const session of dueSessions) {
        const nextCheckIn = new Date(session.next_check_in);
        if (now >= nextCheckIn) {
          // Transition to CHECK_IN_REQUIRED
          db.prepare(`
            UPDATE safety_sessions
            SET status = 'CHECK_IN_REQUIRED', updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).run(session.id);

          // Insert check_in record
          const checkInId = uuidv4();
          db.prepare(`
            INSERT INTO check_ins (id, session_id, requested_at, status)
            VALUES (?, ?, CURRENT_TIMESTAMP, 'PENDING')
          `).run(checkInId, session.id);

          // Add timeline event
          db.prepare(`
            INSERT INTO timeline_events (id, session_id, event_type, title, description)
            VALUES (?, ?, 'CHECK_IN_REQUESTED', 'Safety Check-in Due', 'Prompting user to confirm safety. Grace period started.')
          `).run(uuidv4(), session.id);

          console.log(`[SafeGuard Engine] Session ${session.id} transitioned to CHECK_IN_REQUIRED`);
        }
      }

      // 2. Check sessions in CHECK_IN_REQUIRED that exceeded grace period -> Auto escalate to SOS!
      const pendingCheckInSessions = db.prepare(`
        SELECT * FROM safety_sessions
        WHERE status = 'CHECK_IN_REQUIRED'
      `).all();

      for (const session of pendingCheckInSessions) {
        const nextCheckIn = new Date(session.next_check_in);
        const graceSeconds = session.grace_period_seconds || 180;
        const graceExpiry = new Date(nextCheckIn.getTime() + (graceSeconds * 1000));

        if (now >= graceExpiry) {
          console.warn(`[SafeGuard Engine] GRACE PERIOD EXPIRED for session ${session.id}. Escalating to SOS!`);
          await triggerSosForSession({
            sessionId: session.id,
            eventType: 'MISSED_CHECKIN',
            baseUrl
          });
        }
      }
    } catch (err) {
      console.error('[SafeGuard Engine] Error during escalation loop:', err);
    }
  }, 5000);
}
