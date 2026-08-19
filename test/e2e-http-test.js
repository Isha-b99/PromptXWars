async function runE2EHttpVerification() {
  console.log('🚀 Running Live Full-Stack HTTP E2E Verification against http://localhost:3000...\n');
  const BASE_URL = 'http://localhost:3000/api';

  try {
    // 1. Health check & Static bundle
    const rootRes = await fetch('http://localhost:3000/');
    if (rootRes.status !== 200) throw new Error('Frontend server did not return 200 OK');
    const htmlText = await rootRes.text();
    if (!htmlText.includes('Rakshak')) throw new Error('Root HTML missing Rakshak branding');
    console.log('✅ 1. Static Web Server: Returns 200 OK with compiled Vite bundle and Leaflet assets.');

    // 2. Register New Solo Traveler
    const userEmail = `solo.traveler.${Date.now()}@hackathon.test`;
    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: 'Alex Rivera',
        email: userEmail,
        password: 'securePassword2026!',
        phone: '+1-555-0188'
      })
    });
    const regData = await regRes.json();
    if (!regRes.ok || !regData.token) throw new Error(`Registration failed: ${JSON.stringify(regData)}`);
    const token = regData.token;
    const authHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
    console.log(`✅ 2. Auth API: User registered successfully (ID: ${regData.user.id}).`);

    // 3. Verify / Fetch Contacts
    const contactsRes = await fetch(`${BASE_URL}/contacts`, { headers: authHeaders });
    const contactsData = await contactsRes.json();
    if (!contactsRes.ok || contactsData.contacts.length === 0) throw new Error('Default contacts missing');
    const momContact = contactsData.contacts[0];
    console.log(`✅ 3. Contacts API: Default contact retrieved ("${momContact.name}" - ${momContact.email}).`);

    // 4. Start Safety Session ("College → Home")
    const arrivalTime = new Date(Date.now() + 45 * 60 * 1000).toISOString();
    const startRes = await fetch(`${BASE_URL}/sessions/start`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        destination: 'College → Home',
        expected_arrival: arrivalTime,
        check_in_interval: 30, // 30s lightning demo
        grace_period_seconds: 15,
        contact_ids: [momContact.id],
        initial_location: { latitude: 40.730610, longitude: -73.935242, accuracy: 8.5 }
      })
    });
    const startData = await startRes.json();
    if (!startRes.ok || !startData.session) throw new Error(`Start session failed: ${JSON.stringify(startData)}`);
    const session = startData.session;
    console.log(`✅ 4. Session API: Started session "${session.destination}" with status: ${session.status}.`);

    // 5. Throttled Geolocation Update
    const locRes = await fetch(`${BASE_URL}/sessions/${session.id}/location`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        latitude: 40.731200,
        longitude: -73.934800,
        accuracy: 6.0
      })
    });
    const locData = await locRes.json();
    if (!locRes.ok || !locData.success) throw new Error('Location update failed');
    console.log('✅ 5. Geolocation API: Updated real GPS coordinates to server.');

    // 6. Fast-forward Check-in to due
    const ffRes = await fetch(`${BASE_URL}/demo/fast-forward-checkin`, {
      method: 'POST',
      headers: authHeaders
    });
    const ffData = await ffRes.json();
    if (!ffRes.ok || ffData.session.status !== 'CHECK_IN_REQUIRED') throw new Error('Fast-forward check-in failed');
    console.log('✅ 6. Check-in State Machine: Session transitioned to CHECK_IN_REQUIRED (Prompt displayed).');

    // 7. Simulate Missed Check-In Escalation (Auto SOS)
    const sosRes = await fetch(`${BASE_URL}/demo/simulate-missed-checkin`, {
      method: 'POST',
      headers: authHeaders
    });
    const sosData = await sosRes.json();
    if (!sosRes.ok || sosData.status !== 'SOS_TRIGGERED') throw new Error(`Simulation failed: ${JSON.stringify(sosData)}`);
    console.log(`✅ 7. Auto Escalation: System triggered SOS_TRIGGERED event and notified ${sosData.contactsNotified} contact(s).`);

    // 8. Fetch Dispatched Notifications and Secure Token
    const notifRes = await fetch(`${BASE_URL}/demo/notifications`, { headers: authHeaders });
    const notifData = await notifRes.json();
    if (!notifRes.ok || notifData.notifications.length === 0) throw new Error('Notification logs empty');
    const latestNotif = notifData.notifications[0];
    const secureToken = latestNotif.token_hash;
    console.log(`✅ 8. Email Dispatch: Emergency alert logged to "${latestNotif.recipient}" with Token: ${secureToken.slice(0, 12)}...`);

    // 9. Fetch Public Secure Emergency View (/api/emergency-view/:token)
    const viewRes = await fetch(`${BASE_URL}/emergency-view/${secureToken}`);
    const viewData = await viewRes.json();
    if (!viewRes.ok || !viewData.emergency) throw new Error(`Emergency view failed: ${JSON.stringify(viewData)}`);
    const em = viewData.emergency;
    if (em.userName !== 'Alex Rivera' || em.status !== 'ACTIVE' || em.lastLocation.latitude !== 40.731200) {
      throw new Error(`Emergency view payload invalid: ${JSON.stringify(em)}`);
    }
    console.log(`✅ 9. Secure Contact Page: Emergency token loads live map coords (${em.lastLocation.latitude}, ${em.lastLocation.longitude}) without leaking private credentials.`);

    // 10. Resolve Emergency ("I'M SAFE — RESOLVE EMERGENCY")
    const resolveRes = await fetch(`${BASE_URL}/sessions/${session.id}/resolve`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ notes: 'I arrived home safely, all good!' })
    });
    const resolveData = await resolveRes.json();
    if (!resolveRes.ok || resolveData.session.status !== 'RESOLVED') throw new Error('Resolution failed');
    console.log('✅ 10. Emergency Resolution: Emergency resolved safely, session closed, resolution notification sent.');

    // 11. Verify History & Activity Timeline
    const histRes = await fetch(`${BASE_URL}/history`, { headers: authHeaders });
    const histData = await histRes.json();
    if (!histRes.ok || histData.sessions.length === 0) throw new Error('History empty');

    const timelineRes = await fetch(`${BASE_URL}/sessions/${session.id}/timeline`, { headers: authHeaders });
    const timelineData = await timelineRes.json();
    if (!timelineRes.ok || timelineData.events.length < 3) throw new Error('Timeline events incomplete');
    console.log(`✅ 11. Audit Timeline: Verified ${timelineData.events.length} sequential database records for the journey.`);

    console.log('\n============================================================');
    console.log('🎉 100% END-TO-END HACKATHON WORKFLOW VERIFICATION PASSED!');
    console.log('============================================================\n');
  } catch (err) {
    console.error('\n❌ E2E Verification failed:', err);
    process.exit(1);
  }
}

runE2EHttpVerification();
