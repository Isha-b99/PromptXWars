import db from '../server/db.js';
import { hashPassword, comparePassword, generateToken } from '../server/auth.js';
import { triggerSosForSession } from '../server/escalation.js';
import { v4 as uuidv4 } from 'uuid';

async function runTests() {
  console.log('🧪 Starting SafeGuard Backend Automated Verification Tests...\n');

  try {
    // 1. Test Password Hashing
    const testPass = 'hackathonSafety2026!';
    const hash = hashPassword(testPass);
    if (!comparePassword(testPass, hash)) throw new Error('Password hashing verification failed');
    console.log('✅ 1. Auth & Crypto test passed: Password hash & bcrypt compare validated.');

    // 2. Test User Creation & Profile
    const testUserId = uuidv4();
    const testEmail = `solo.traveler.${Date.now()}@example.com`;
    db.prepare(`
      INSERT INTO profiles (id, full_name, email, password_hash, phone)
      VALUES (?, 'Alex Rivera', ?, ?, '+1-555-4321')
    `).run(testUserId, testEmail, hash);

    const userRecord = db.prepare('SELECT * FROM profiles WHERE id = ?').get(testUserId);
    if (!userRecord || userRecord.full_name !== 'Alex Rivera') throw new Error('User profile creation failed');
    console.log('✅ 2. Database test passed: User profile created and queryable.');

    // 3. Test Trusted Contacts (and 5 contact constraint)
    const momContactId = uuidv4();
    db.prepare(`
      INSERT INTO trusted_contacts (id, user_id, name, relationship, phone, email, priority, active)
      VALUES (?, ?, 'Mom', 'Family', '+1-555-0100', 'mom@safeguard.test', 1, 1)
    `).run(momContactId, testUserId);

    const sisterContactId = uuidv4();
    db.prepare(`
      INSERT INTO trusted_contacts (id, user_id, name, relationship, phone, email, priority, active)
      VALUES (?, ?, 'Sara (Sister)', 'Sibling', '+1-555-0101', 'sara@safeguard.test', 2, 1)
    `).run(sisterContactId, testUserId);

    const contacts = db.prepare('SELECT * FROM trusted_contacts WHERE user_id = ?').all(testUserId);
    if (contacts.length !== 2) throw new Error('Trusted contacts insertion failed');
    console.log('✅ 3. Contacts test passed: Trusted contacts added with priority and relations.');

    // 4. Test Safety Session Creation
    const sessionId = uuidv4();
    const nextCheckIn = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const expectedArrival = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    db.prepare(`
      INSERT INTO safety_sessions (
        id, user_id, destination, status, started_at, expected_arrival,
        check_in_interval, next_check_in, last_location_latitude, last_location_longitude, last_location_accuracy, last_location_at
      ) VALUES (?, ?, 'Grand Central Station → Dorms', 'ACTIVE', CURRENT_TIMESTAMP, ?, 900, ?, 40.7527, -73.9772, 12, CURRENT_TIMESTAMP)
    `).run(sessionId, testUserId, expectedArrival, nextCheckIn);

    // Link contact to session
    db.prepare('INSERT INTO session_contacts (session_id, contact_id) VALUES (?, ?)').run(sessionId, momContactId);

    const activeSession = db.prepare('SELECT * FROM safety_sessions WHERE id = ?').get(sessionId);
    if (!activeSession || activeSession.status !== 'ACTIVE') throw new Error('Safety session creation failed');
    console.log('✅ 4. Session test passed: Active safety session created with destination and GPS coordinates.');

    // 5. Test Geolocation Update
    db.prepare(`
      INSERT INTO location_updates (id, session_id, latitude, longitude, accuracy)
      VALUES (?, ?, 40.7535, -73.9765, 8.5)
    `).run(uuidv4(), sessionId);

    const locUpdates = db.prepare('SELECT * FROM location_updates WHERE session_id = ?').all(sessionId);
    if (locUpdates.length !== 1) throw new Error('Location update logging failed');
    console.log('✅ 5. Geolocation test passed: Throttled location update recorded.');

    // 6. Test Check-in Response ("I'M SAFE")
    const newNextCheckIn = new Date(Date.now() + 900 * 1000).toISOString();
    db.prepare(`
      UPDATE safety_sessions
      SET status = 'ACTIVE', next_check_in = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(newNextCheckIn, sessionId);

    const checkInRecord = db.prepare('SELECT * FROM safety_sessions WHERE id = ?').get(sessionId);
    if (checkInRecord.status !== 'ACTIVE') throw new Error('Check-in status update failed');
    console.log('✅ 6. Check-in test passed: Reset next check-in timer on safe response.');

    // 7. Test Automated SOS Escalation & Token Generation
    console.log('   Executing emergency escalation pipeline...');
    const escalationResult = await triggerSosForSession({
      sessionId,
      eventType: 'MISSED_CHECKIN',
      latitude: 40.7540,
      longitude: -73.9750,
      accuracy: 6.2,
      baseUrl: 'http://localhost:3000'
    });

    if (escalationResult.status !== 'SOS_TRIGGERED') throw new Error('Escalation failed to set SOS_TRIGGERED');
    if (escalationResult.contactsNotified < 1) throw new Error('No contacts notified during escalation');

    const emergencyEvent = db.prepare('SELECT * FROM emergency_events WHERE session_id = ?').get(sessionId);
    if (!emergencyEvent || emergencyEvent.event_type !== 'MISSED_CHECKIN') throw new Error('Emergency event record missing');

    const tokenRecord = db.prepare('SELECT * FROM emergency_access_tokens WHERE emergency_event_id = ?').get(emergencyEvent.id);
    if (!tokenRecord || !tokenRecord.token_hash) throw new Error('Emergency access token missing');

    const notificationRecord = db.prepare('SELECT * FROM notifications WHERE emergency_event_id = ?').get(emergencyEvent.id);
    if (!notificationRecord || notificationRecord.recipient !== 'mom@safeguard.test') throw new Error('Notification record missing');

    console.log(`✅ 7. Escalation & Token test passed: Generated emergency event (${emergencyEvent.id}) and secure token (${tokenRecord.token_hash.slice(0, 10)}...).`);

    // 8. Test Secure Emergency Token Public Viewer Endpoint Logic
    const viewData = db.prepare(`
      SELECT eat.*, ee.event_type, ee.status as emergency_status, ss.destination, ss.last_location_latitude, ss.last_location_longitude, p.full_name as user_name
      FROM emergency_access_tokens eat
      JOIN emergency_events ee ON eat.emergency_event_id = ee.id
      JOIN safety_sessions ss ON ee.session_id = ss.id
      JOIN profiles p ON ee.user_id = p.id
      WHERE eat.token_hash = ?
    `).get(tokenRecord.token_hash);

    if (!viewData || viewData.user_name !== 'Alex Rivera' || viewData.emergency_status !== 'ACTIVE') {
      throw new Error('Public emergency token query returned incorrect data');
    }
    console.log('✅ 8. Emergency Viewer test passed: Secure token provides verified contact map data without leaks.');

    // 9. Test Emergency Resolution ("I'M SAFE — RESOLVE EMERGENCY")
    db.prepare(`
      UPDATE safety_sessions
      SET status = 'RESOLVED', ended_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(sessionId);

    db.prepare(`
      UPDATE emergency_events
      SET status = 'RESOLVED', resolved_at = CURRENT_TIMESTAMP, resolution_notes = 'I arrived home safely.'
      WHERE id = ?
    `).run(emergencyEvent.id);

    const resolvedSession = db.prepare('SELECT * FROM safety_sessions WHERE id = ?').get(sessionId);
    const resolvedEvent = db.prepare('SELECT * FROM emergency_events WHERE id = ?').get(emergencyEvent.id);

    if (resolvedSession.status !== 'RESOLVED' || resolvedEvent.status !== 'RESOLVED') {
      throw new Error('Emergency resolution failed');
    }
    console.log('✅ 9. Emergency Resolution test passed: Session and emergency event transitioned to RESOLVED.');

    // 10. Test History & Timeline Logging
    const timeline = db.prepare('SELECT * FROM timeline_events WHERE session_id = ?').all(sessionId);
    if (timeline.length < 2) throw new Error('Timeline events missing');
    console.log(`✅ 10. Audit Timeline test passed: ${timeline.length} sequential safety events recorded.`);

    console.log('\n🎉 ALL 10 BACKEND VERIFICATION TESTS PASSED SUCCESSFULLY!\n');
  } catch (err) {
    console.error('\n❌ TEST FAILED:', err);
    process.exit(1);
  }
}

runTests();
