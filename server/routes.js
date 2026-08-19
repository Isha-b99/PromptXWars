import express from 'express';
import db from './db.js';
import { v4 as uuidv4 } from 'uuid';
import { hashPassword, comparePassword, generateToken, authenticateToken } from './auth.js';
import { triggerSosForSession } from './escalation.js';
import { sendResolutionAlert } from './email.js';

const router = express.Router();

// Helper to get base URL for links
function getBaseUrl(req) {
  const protocol = req.protocol;
  const host = req.get('host');
  return `${protocol}://${host}`;
}

// ----------------------------------------------------
// AUTHENTICATION ROUTES
// ----------------------------------------------------

router.post('/auth/register', (req, res) => {
  try {
    const { full_name, email, password, phone } = req.body;
    if (!full_name || !email || !password) {
      return res.status(400).json({ error: 'Full name, email, and password are required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM profiles WHERE email = ?').get(cleanEmail);
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists' });
    }

    const userId = uuidv4();
    const passwordHash = hashPassword(password);

    db.prepare(`
      INSERT INTO profiles (id, full_name, email, password_hash, phone)
      VALUES (?, ?, ?, ?, ?)
    `).run(userId, full_name.trim(), cleanEmail, passwordHash, phone ? phone.trim() : null);

    const token = generateToken({ id: userId, email: cleanEmail, full_name: full_name.trim() });
    
    // Create default sample contact for convenience if user has none
    const contactId = uuidv4();
    db.prepare(`
      INSERT INTO trusted_contacts (id, user_id, name, relationship, phone, email, priority, active)
      VALUES (?, ?, 'Mom', 'Family', '+1-555-0199', 'mom.emergency@safeguard.demo', 1, 1)
    `).run(contactId, userId);

    res.status(201).json({
      user: { id: userId, full_name: full_name.trim(), email: cleanEmail, phone },
      token
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

router.post('/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = db.prepare('SELECT * FROM profiles WHERE email = ?').get(cleanEmail);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isMatch = comparePassword(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateToken({ id: user.id, email: user.email, full_name: user.full_name });
    res.json({
      user: { id: user.id, full_name: user.full_name, email: user.email, phone: user.phone },
      token
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

router.get('/auth/me', authenticateToken, (req, res) => {
  try {
    const user = db.prepare('SELECT id, full_name, email, phone, created_at FROM profiles WHERE id = ?').get(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User profile not found' });
    }
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ----------------------------------------------------
// TRUSTED CONTACTS ROUTES (Limit 5 per user)
// ----------------------------------------------------

router.get('/contacts', authenticateToken, (req, res) => {
  try {
    const contacts = db.prepare(`
      SELECT * FROM trusted_contacts
      WHERE user_id = ?
      ORDER BY priority ASC, created_at ASC
    `).all(req.user.id);
    res.json({ contacts });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch contacts' });
  }
});

router.post('/contacts', authenticateToken, (req, res) => {
  try {
    const { name, relationship, phone, email, priority } = req.body;
    if (!name || !phone || !email) {
      return res.status(400).json({ error: 'Name, phone, and email are required' });
    }

    // Check 5 contact limit
    const countRow = db.prepare('SELECT COUNT(*) as count FROM trusted_contacts WHERE user_id = ?').get(req.user.id);
    if (countRow.count >= 5) {
      return res.status(400).json({ error: 'Contact limit reached. You can add up to 5 trusted contacts.' });
    }

    const id = uuidv4();
    const rank = priority ? parseInt(priority, 10) : countRow.count + 1;

    db.prepare(`
      INSERT INTO trusted_contacts (id, user_id, name, relationship, phone, email, priority, active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `).run(id, req.user.id, name.trim(), (relationship || 'Friend').trim(), phone.trim(), email.trim().toLowerCase(), rank);

    const created = db.prepare('SELECT * FROM trusted_contacts WHERE id = ?').get(id);
    res.status(201).json({ contact: created });
  } catch (err) {
    console.error('Create contact error:', err);
    res.status(500).json({ error: 'Failed to create contact' });
  }
});

router.put('/contacts/:id', authenticateToken, (req, res) => {
  try {
    const { name, relationship, phone, email, priority, active } = req.body;
    const existing = db.prepare('SELECT * FROM trusted_contacts WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!existing) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    db.prepare(`
      UPDATE trusted_contacts
      SET name = COALESCE(?, name),
          relationship = COALESCE(?, relationship),
          phone = COALESCE(?, phone),
          email = COALESCE(?, email),
          priority = COALESCE(?, priority),
          active = COALESCE(?, active),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(
      name ? name.trim() : null,
      relationship ? relationship.trim() : null,
      phone ? phone.trim() : null,
      email ? email.trim().toLowerCase() : null,
      priority !== undefined ? parseInt(priority, 10) : null,
      active !== undefined ? (active ? 1 : 0) : null,
      req.params.id,
      req.user.id
    );

    const updated = db.prepare('SELECT * FROM trusted_contacts WHERE id = ?').get(req.params.id);
    res.json({ contact: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update contact' });
  }
});

router.delete('/contacts/:id', authenticateToken, (req, res) => {
  try {
    const result = db.prepare('DELETE FROM trusted_contacts WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }
    res.json({ success: true, message: 'Contact removed' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete contact' });
  }
});

router.patch('/contacts/:id/toggle', authenticateToken, (req, res) => {
  try {
    const contact = db.prepare('SELECT active FROM trusted_contacts WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }
    const nextState = contact.active === 1 ? 0 : 1;
    db.prepare('UPDATE trusted_contacts SET active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(nextState, req.params.id);
    res.json({ id: req.params.id, active: nextState });
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle contact' });
  }
});

// ----------------------------------------------------
// SAFETY SESSIONS ROUTES
// ----------------------------------------------------

router.get('/sessions/active', authenticateToken, (req, res) => {
  try {
    const session = db.prepare(`
      SELECT * FROM safety_sessions
      WHERE user_id = ? AND status IN ('ACTIVE', 'CHECK_IN_REQUIRED', 'SOS_TRIGGERED')
      ORDER BY created_at DESC
      LIMIT 1
    `).get(req.user.id);

    if (!session) {
      return res.json({ session: null });
    }

    // Attach selected contacts
    const contacts = db.prepare(`
      SELECT tc.*
      FROM trusted_contacts tc
      JOIN session_contacts sc ON tc.id = sc.contact_id
      WHERE sc.session_id = ?
    `).all(session.id);

    // Attach active emergency event if in SOS
    let emergencyEvent = null;
    if (session.status === 'SOS_TRIGGERED') {
      emergencyEvent = db.prepare(`
        SELECT * FROM emergency_events
        WHERE session_id = ? AND status = 'ACTIVE'
        ORDER BY triggered_at DESC
        LIMIT 1
      `).get(session.id);
    }

    res.json({
      session: {
        ...session,
        contacts,
        emergencyEvent
      }
    });
  } catch (err) {
    console.error('Fetch active session error:', err);
    res.status(500).json({ error: 'Failed to fetch active session' });
  }
});

router.post('/sessions/start', authenticateToken, (req, res) => {
  try {
    const { destination, expected_arrival, check_in_interval, grace_period_seconds, contact_ids, initial_location } = req.body;
    
    if (!destination || !expected_arrival) {
      return res.status(400).json({ error: 'Destination and expected arrival time are required' });
    }

    // Cancel or complete any lingering active sessions for safety
    db.prepare(`
      UPDATE safety_sessions
      SET status = 'CANCELLED', ended_at = CURRENT_TIMESTAMP
      WHERE user_id = ? AND status IN ('ACTIVE', 'CHECK_IN_REQUIRED')
    `).run(req.user.id);

    const sessionId = uuidv4();
    const intervalSeconds = check_in_interval ? parseInt(check_in_interval, 10) : 900; // default 15 mins (900s)
    const graceSeconds = grace_period_seconds ? parseInt(grace_period_seconds, 10) : 180; // default 3 mins (180s)
    
    // First check-in is scheduled for now + intervalSeconds
    const nextCheckIn = new Date(Date.now() + intervalSeconds * 1000).toISOString();

    const lat = initial_location ? initial_location.latitude : null;
    const lng = initial_location ? initial_location.longitude : null;
    const acc = initial_location ? initial_location.accuracy : null;

    db.prepare(`
      INSERT INTO safety_sessions (
        id, user_id, destination, status, started_at, expected_arrival,
        check_in_interval, next_check_in, grace_period_seconds,
        last_location_latitude, last_location_longitude, last_location_accuracy, last_location_at
      ) VALUES (?, ?, ?, 'ACTIVE', CURRENT_TIMESTAMP, ?, ?, ?, ?, ?, ?, ?, ${lat ? 'CURRENT_TIMESTAMP' : 'NULL'})
    `).run(
      sessionId,
      req.user.id,
      destination.trim(),
      new Date(expected_arrival).toISOString(),
      intervalSeconds,
      nextCheckIn,
      graceSeconds,
      lat,
      lng,
      acc
    );

    // Link chosen contacts
    if (contact_ids && Array.isArray(contact_ids) && contact_ids.length > 0) {
      const insertContact = db.prepare('INSERT OR IGNORE INTO session_contacts (session_id, contact_id) VALUES (?, ?)');
      for (const cid of contact_ids) {
        insertContact.run(sessionId, cid);
      }
    } else {
      // Auto link all active contacts
      const allActive = db.prepare('SELECT id FROM trusted_contacts WHERE user_id = ? AND active = 1').all(req.user.id);
      const insertContact = db.prepare('INSERT OR IGNORE INTO session_contacts (session_id, contact_id) VALUES (?, ?)');
      for (const c of allActive) {
        insertContact.run(sessionId, c.id);
      }
    }

    // Log location if provided
    if (lat && lng) {
      db.prepare(`
        INSERT INTO location_updates (id, session_id, latitude, longitude, accuracy)
        VALUES (?, ?, ?, ?, ?)
      `).run(uuidv4(), sessionId, lat, lng, acc);
    }

    // Log timeline event
    db.prepare(`
      INSERT INTO timeline_events (id, session_id, event_type, title, description, latitude, longitude)
      VALUES (?, ?, 'SESSION_STARTED', 'Safety Session Started', ?, ?, ?)
    `).run(
      uuidv4(),
      sessionId,
      `Destination: ${destination}. Expected arrival: ${new Date(expected_arrival).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. Check-in every ${Math.round(intervalSeconds / 60)} min(s).`,
      lat,
      lng
    );

    const created = db.prepare('SELECT * FROM safety_sessions WHERE id = ?').get(sessionId);
    res.status(201).json({ session: created });
  } catch (err) {
    console.error('Start session error:', err);
    res.status(500).json({ error: 'Failed to start safety session' });
  }
});

// User responds "I'M SAFE"
router.post('/sessions/:id/checkin', authenticateToken, (req, res) => {
  try {
    const session = db.prepare('SELECT * FROM safety_sessions WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    if (session.status !== 'ACTIVE' && session.status !== 'CHECK_IN_REQUIRED') {
      return res.status(400).json({ error: `Cannot check in when session status is ${session.status}` });
    }

    const nextCheckIn = new Date(Date.now() + session.check_in_interval * 1000).toISOString();

    // Reset status to ACTIVE and schedule next check-in
    db.prepare(`
      UPDATE safety_sessions
      SET status = 'ACTIVE', next_check_in = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(nextCheckIn, session.id);

    // Update pending check-in record
    db.prepare(`
      UPDATE check_ins
      SET status = 'COMPLETED', responded_at = CURRENT_TIMESTAMP
      WHERE session_id = ? AND status = 'PENDING'
    `).run(session.id);

    // Log timeline
    db.prepare(`
      INSERT INTO timeline_events (id, session_id, event_type, title, description)
      VALUES (?, ?, 'CHECK_IN_CONFIRMED', 'User Confirmed Safety', 'User responded safely. Next check-in reset.')
    `).run(uuidv4(), session.id);

    const updated = db.prepare('SELECT * FROM safety_sessions WHERE id = ?').get(session.id);
    res.json({ session: updated, message: 'Safety check-in confirmed' });
  } catch (err) {
    console.error('Check-in error:', err);
    res.status(500).json({ error: 'Failed to confirm check-in' });
  }
});

// Throttled Geolocation update
router.post('/sessions/:id/location', authenticateToken, (req, res) => {
  try {
    const { latitude, longitude, accuracy } = req.body;
    if (latitude === undefined || longitude === undefined) {
      return res.status(400).json({ error: 'Latitude and longitude required' });
    }

    const session = db.prepare('SELECT * FROM safety_sessions WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Update session latest coordinates
    db.prepare(`
      UPDATE safety_sessions
      SET last_location_latitude = ?,
          last_location_longitude = ?,
          last_location_accuracy = ?,
          last_location_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(latitude, longitude, accuracy || null, session.id);

    // Record in location history
    db.prepare(`
      INSERT INTO location_updates (id, session_id, latitude, longitude, accuracy)
      VALUES (?, ?, ?, ?, ?)
    `).run(uuidv4(), session.id, latitude, longitude, accuracy || null);

    res.json({ success: true, timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ error: 'Failed to record location' });
  }
});

// Manual SOS Trigger (3-second hold)
router.post('/sessions/:id/sos', authenticateToken, async (req, res) => {
  try {
    const { latitude, longitude, accuracy } = req.body;
    const session = db.prepare('SELECT * FROM safety_sessions WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const baseUrl = getBaseUrl(req);
    const result = await triggerSosForSession({
      sessionId: session.id,
      eventType: 'MANUAL_SOS',
      latitude,
      longitude,
      accuracy,
      baseUrl
    });

    res.json(result);
  } catch (err) {
    console.error('Manual SOS trigger error:', err);
    res.status(500).json({ error: 'Failed to trigger SOS' });
  }
});

// Standalone SOS Trigger (even if no session was pre-started)
router.post('/sos/quick-trigger', authenticateToken, async (req, res) => {
  try {
    const { latitude, longitude, accuracy } = req.body;

    // Check if active session exists
    let session = db.prepare(`
      SELECT * FROM safety_sessions
      WHERE user_id = ? AND status IN ('ACTIVE', 'CHECK_IN_REQUIRED', 'SOS_TRIGGERED')
      ORDER BY created_at DESC LIMIT 1
    `).get(req.user.id);

    if (!session) {
      // Create quick emergency session
      const sessionId = uuidv4();
      db.prepare(`
        INSERT INTO safety_sessions (
          id, user_id, destination, status, started_at, expected_arrival,
          check_in_interval, next_check_in, last_location_latitude, last_location_longitude, last_location_accuracy, last_location_at
        ) VALUES (?, ?, 'Quick Emergency SOS', 'SOS_TRIGGERED', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 900, CURRENT_TIMESTAMP, ?, ?, ?, CURRENT_TIMESTAMP)
      `).run(sessionId, req.user.id, latitude || null, longitude || null, accuracy || null);

      session = db.prepare('SELECT * FROM safety_sessions WHERE id = ?').get(sessionId);
    }

    const baseUrl = getBaseUrl(req);
    const result = await triggerSosForSession({
      sessionId: session.id,
      eventType: 'MANUAL_SOS',
      latitude,
      longitude,
      accuracy,
      baseUrl
    });

    res.json(result);
  } catch (err) {
    console.error('Quick SOS trigger error:', err);
    res.status(500).json({ error: 'Failed to trigger quick SOS' });
  }
});

// Resolve Emergency ("I'M SAFE — RESOLVE EMERGENCY")
router.post('/sessions/:id/resolve', authenticateToken, async (req, res) => {
  try {
    const { notes } = req.body;
    const session = db.prepare(`
      SELECT s.*, p.full_name
      FROM safety_sessions s
      JOIN profiles p ON s.user_id = p.id
      WHERE s.id = ? AND s.user_id = ?
    `).get(req.params.id, req.user.id);

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const nowIso = new Date().toISOString();

    // 1. Mark session as RESOLVED
    db.prepare(`
      UPDATE safety_sessions
      SET status = 'RESOLVED', ended_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(session.id);

    // 2. Mark emergency event as RESOLVED
    const emergencyEvent = db.prepare(`
      SELECT * FROM emergency_events
      WHERE session_id = ? AND status = 'ACTIVE'
      ORDER BY triggered_at DESC LIMIT 1
    `).get(session.id);

    if (emergencyEvent) {
      db.prepare(`
        UPDATE emergency_events
        SET status = 'RESOLVED', resolved_at = CURRENT_TIMESTAMP, resolution_notes = ?
        WHERE id = ?
      `).run(notes ? notes.trim() : 'User confirmed safety.', emergencyEvent.id);

      // 3. Send resolution notifications to trusted contacts
      const contacts = db.prepare(`
        SELECT tc.*
        FROM trusted_contacts tc
        JOIN emergency_access_tokens eat ON tc.id = eat.contact_id
        WHERE eat.emergency_event_id = ?
      `).all(emergencyEvent.id);

      const baseUrl = getBaseUrl(req);
      for (const contact of contacts) {
        try {
          await sendResolutionAlert({
            emergencyEventId: emergencyEvent.id,
            contact,
            userName: session.full_name,
            resolvedAt: nowIso,
            notes,
            baseUrl
          });
        } catch (e) {
          console.error('Failed to dispatch resolution email:', e);
        }
      }
    }

    // 4. Log timeline event
    db.prepare(`
      INSERT INTO timeline_events (id, session_id, event_type, title, description)
      VALUES (?, ?, 'EMERGENCY_RESOLVED', 'Emergency Resolved by User', ?)
    `).run(
      uuidv4(),
      session.id,
      notes ? `User confirmed safety: "${notes}"` : 'User confirmed safe status and concluded emergency tracking.'
    );

    const updated = db.prepare('SELECT * FROM safety_sessions WHERE id = ?').get(session.id);
    res.json({ session: updated, message: 'Emergency successfully resolved' });
  } catch (err) {
    console.error('Resolve emergency error:', err);
    res.status(500).json({ error: 'Failed to resolve emergency' });
  }
});

// Cancel / Safely end journey
router.post('/sessions/:id/cancel', authenticateToken, (req, res) => {
  try {
    const session = db.prepare('SELECT * FROM safety_sessions WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    db.prepare(`
      UPDATE safety_sessions
      SET status = 'CANCELLED', ended_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(session.id);

    db.prepare(`
      INSERT INTO timeline_events (id, session_id, event_type, title, description)
      VALUES (?, ?, 'SESSION_CANCELLED', 'Safety Session Concluded Safely', 'User arrived at destination or ended tracking.')
    `).run(uuidv4(), session.id);

    res.json({ message: 'Safety session ended safely' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to end session' });
  }
});

// ----------------------------------------------------
// SECURE EMERGENCY ACCESS PAGE (/emergency/:token)
// ----------------------------------------------------

router.get('/emergency-view/:token', (req, res) => {
  try {
    const tokenRecord = db.prepare(`
      SELECT eat.*, ee.user_id, ee.session_id, ee.event_type, ee.status as emergency_status,
             ee.triggered_at, ee.resolved_at, ee.resolution_notes,
             ss.destination, ss.last_location_latitude, ss.last_location_longitude,
             ss.last_location_accuracy, ss.last_location_at,
             p.full_name as user_name, p.phone as user_phone,
             tc.name as contact_name, tc.relationship as contact_relationship
      FROM emergency_access_tokens eat
      JOIN emergency_events ee ON eat.emergency_event_id = ee.id
      JOIN safety_sessions ss ON ee.session_id = ss.id
      JOIN profiles p ON ee.user_id = p.id
      LEFT JOIN trusted_contacts tc ON eat.contact_id = tc.id
      WHERE eat.token_hash = ?
    `).get(req.params.token);

    if (!tokenRecord) {
      return res.status(404).json({ error: 'Emergency access link is invalid or expired' });
    }

    // Masked, sanitized public payload (strict security: no passwords, no other users' data)
    res.json({
      emergency: {
        token: req.params.token,
        userName: tokenRecord.user_name,
        userPhone: tokenRecord.user_phone,
        contactName: tokenRecord.contact_name,
        relationship: tokenRecord.contact_relationship,
        destination: tokenRecord.destination,
        eventType: tokenRecord.event_type,
        status: tokenRecord.emergency_status, // ACTIVE or RESOLVED
        triggeredAt: tokenRecord.triggered_at,
        resolvedAt: tokenRecord.resolved_at,
        resolutionNotes: tokenRecord.resolution_notes,
        lastLocation: {
          latitude: tokenRecord.last_location_latitude,
          longitude: tokenRecord.last_location_longitude,
          accuracy: tokenRecord.last_location_accuracy,
          updatedAt: tokenRecord.last_location_at
        }
      }
    });
  } catch (err) {
    console.error('Emergency access view error:', err);
    res.status(500).json({ error: 'Failed to load emergency data' });
  }
});

// ----------------------------------------------------
// SAFETY HISTORY & TIMELINE ROUTES
// ----------------------------------------------------

router.get('/history', authenticateToken, (req, res) => {
  try {
    const sessions = db.prepare(`
      SELECT s.*,
        (SELECT COUNT(*) FROM check_ins WHERE session_id = s.id) as total_checkins,
        (SELECT COUNT(*) FROM check_ins WHERE session_id = s.id AND status = 'COMPLETED') as successful_checkins,
        (SELECT COUNT(*) FROM emergency_events WHERE session_id = s.id) as emergency_count
      FROM safety_sessions s
      WHERE s.user_id = ?
      ORDER BY s.created_at DESC
      LIMIT 50
    `).all(req.user.id);

    res.json({ sessions });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch safety history' });
  }
});

router.get('/sessions/:id/timeline', authenticateToken, (req, res) => {
  try {
    const session = db.prepare('SELECT id FROM safety_sessions WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const events = db.prepare(`
      SELECT * FROM timeline_events
      WHERE session_id = ?
      ORDER BY created_at ASC
    `).all(req.params.id);

    res.json({ events });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch timeline' });
  }
});

// ----------------------------------------------------
// DEMO & SIMULATION ENDPOINTS (For Hackathon Presentation)
// ----------------------------------------------------

// Fast-forward check-in to make check-in prompt appear immediately
router.post('/demo/fast-forward-checkin', authenticateToken, (req, res) => {
  try {
    const session = db.prepare(`
      SELECT * FROM safety_sessions
      WHERE user_id = ? AND status = 'ACTIVE'
      ORDER BY created_at DESC LIMIT 1
    `).get(req.user.id);

    if (!session) {
      return res.status(404).json({ error: 'No active session found to fast-forward' });
    }

    // Set next_check_in to 1 second in past
    const immediateCheckIn = new Date(Date.now() - 1000).toISOString();
    db.prepare(`
      UPDATE safety_sessions
      SET next_check_in = ?, status = 'CHECK_IN_REQUIRED', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(immediateCheckIn, session.id);

    // Record check in requested
    const checkInId = uuidv4();
    db.prepare(`
      INSERT INTO check_ins (id, session_id, requested_at, status)
      VALUES (?, ?, CURRENT_TIMESTAMP, 'PENDING')
    `).run(checkInId, session.id);

    db.prepare(`
      INSERT INTO timeline_events (id, session_id, event_type, title, description)
      VALUES (?, ?, 'CHECK_IN_REQUESTED', 'Safety Check-In Due (Demo Fast-Forward)', 'Check-in interval reached. Grace period activated.')
    `).run(uuidv4(), session.id);

    const updated = db.prepare('SELECT * FROM safety_sessions WHERE id = ?').get(session.id);
    res.json({ session: updated, message: 'Check-in is now due!' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fast forward check-in' });
  }
});

// Simulate missed check-in auto-escalation (The core hackathon scenario!)
router.post('/demo/simulate-missed-checkin', authenticateToken, async (req, res) => {
  try {
    let session = db.prepare(`
      SELECT * FROM safety_sessions
      WHERE user_id = ? AND status IN ('ACTIVE', 'CHECK_IN_REQUIRED')
      ORDER BY created_at DESC LIMIT 1
    `).get(req.user.id);

    if (!session) {
      return res.status(404).json({ error: 'No active safety session found to simulate missed check-in.' });
    }

    const baseUrl = getBaseUrl(req);
    const result = await triggerSosForSession({
      sessionId: session.id,
      eventType: 'MISSED_CHECKIN',
      baseUrl
    });

    res.json(result);
  } catch (err) {
    console.error('Simulate missed check-in error:', err);
    res.status(500).json({ error: 'Failed to simulate missed check-in' });
  }
});

// Get recent notification logs for hackathon proof & token inspection
router.get('/demo/notifications', authenticateToken, (req, res) => {
  try {
    const logs = db.prepare(`
      SELECT n.*, eat.token_hash, tc.name as contact_name, tc.relationship, ee.event_type
      FROM notifications n
      JOIN emergency_events ee ON n.emergency_event_id = ee.id
      LEFT JOIN emergency_access_tokens eat ON (eat.emergency_event_id = ee.id AND eat.contact_id = n.contact_id)
      LEFT JOIN trusted_contacts tc ON n.contact_id = tc.id
      WHERE ee.user_id = ?
      ORDER BY n.created_at DESC
      LIMIT 20
    `).all(req.user.id);

    res.json({ notifications: logs });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notification logs' });
  }
});

export default router;
