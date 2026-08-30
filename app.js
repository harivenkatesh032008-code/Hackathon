(function () {
      'use strict';

      /* Datasets */
      const DEFAULT_CARE = [
        {
          id: "c1",
          name: "Chester Medical Center & Clinic",
          miles: 18,
          driveMin: 22,
          types: ["primary", "emergency"],
          address: "435 S Main St, Chester, MT 59522",
          phone: "(406) 759-5181",
          hours: "24/7 ER â€¢ Clinic Mon-Fri 8am-5pm",
          confirmedBy: "Liberty County Health Dept (Nurse J. Miller)",
          confirmedDate: "2026-08-28",
          svgType: "emergency"
        },
        {
          id: "c2",
          name: "Havre Regional Dialysis & Medical Center",
          miles: 42,
          driveMin: 55,
          types: ["dialysis", "emergency", "primary"],
          address: "30 13th St, Havre, MT 59501",
          phone: "(406) 265-2211",
          hours: "24/7 Full Trauma â€¢ Dialysis Unit M/W/F",
          confirmedBy: "Volunteer Coordinator (D. Kowalski)",
          confirmedDate: "2026-08-29",
          svgType: "dialysis"
        },
        {
          id: "c3",
          name: "Hi-Line Apothecary & Pharmacy",
          miles: 19,
          driveMin: 24,
          types: ["pharmacy"],
          address: "128 Main St, Chester, MT 59522",
          phone: "(406) 759-5412",
          hours: "Mon-Sat 9am-6pm (After-hours lockbox available)",
          confirmedBy: "Local Pharmacist (R. Vance, PharmD)",
          confirmedDate: "2026-08-27",
          svgType: "pharmacy"
        },
        {
          id: "c4",
          name: "Northern Montana Hospital Specialty Clinic",
          miles: 68,
          driveMin: 80,
          types: ["emergency", "dialysis"],
          address: "30 13th St, Havre, MT 59501",
          phone: "(406) 265-9555",
          hours: "24/7 Cardiac & Hemodialysis",
          confirmedBy: "Montana Rural Health Alliance",
          confirmedDate: "2026-08-25",
          svgType: "emergency"
        },
        {
          id: "c5",
          name: "Shelby Community Health Care & Rx",
          miles: 48,
          driveMin: 58,
          types: ["primary", "pharmacy"],
          address: "640 Park Dr, Shelby, MT 59474",
          phone: "(406) 434-3100",
          hours: "Mon-Fri 8am-6pm",
          confirmedBy: "Toole County EMS Volunteer Unit",
          confirmedDate: "2026-08-26",
          svgType: "primary"
        }
      ];

      const DEFAULT_HAZARDS = [
        { id: "hz-1", route: "County Rd 14 (North of Joplin)", type: "washout", time: "2026-08-30T07:15", reporter: "Hank M. (Chester)", note: "Box culvert overflowing. 18 in of running muddy water. Impassable for sedans.", status: "confirmed" },
        { id: "hz-2", route: "US Highway 2 at Mile Marker 98", type: "tree", time: "2026-08-30T09:30", reporter: "Unit 12 Road Crew", note: "Cottonwood tree across westbound lane. Highway patrol conducting one-lane control.", status: "confirmed" },
        { id: "hz-3", route: "Forest Reserve Road 44N", type: "closure", time: "2026-08-30T10:45", reporter: "Volunteer Fire Dept", note: "Controlled burn jumped north bank. Road temporarily blocked by tankers.", status: "confirmed" }
      ];

      const DEFAULT_RIDES = [
        { id: "ride-1", type: "needed", destination: "Havre Dialysis Unit (Northern MT Hospital)", origin: "Chester Town Hall", date: "2026-09-02", contact: "(406) 555-8120 (Martha S.)", seats: 1, status: "confirmed" },
        { id: "ride-2", type: "offered", destination: "Great Falls Benefis Medical (Chemo / Errand)", origin: "Joplin Co-op Elevator", date: "2026-09-03", contact: "(406) 555-3419 (Doug B.)", seats: 3, status: "confirmed" }
      ];

      const KEYS = {
        CARE: 'br_care_v3',
        HAZARDS: 'br_hz_v3',
        RIDES: 'br_rd_v3',
        QUEUE: 'br_q_v3',
        LAST_SYNC: 'br_sync_v3',
        PROFILE: 'br_resident_user_v3'
      };

      function loadStorage(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } }
      function saveStorage(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

      let careData = loadStorage(KEYS.CARE, DEFAULT_CARE);
      let hazardData = loadStorage(KEYS.HAZARDS, DEFAULT_HAZARDS);
      let rideData = loadStorage(KEYS.RIDES, DEFAULT_RIDES);
      let offlineQueue = loadStorage(KEYS.QUEUE, []);
      let residentProfile = loadStorage(KEYS.PROFILE, {
        phone: "(406) 555-0142",
        name: "Hank Miller",
        location: "Chester, MT (Liberty County)",
        emergency: "Martha Miller (406) 555-0199",
        gps: "48.5108Â° N, 110.9634Â° W (District 4)"
      });

      saveStorage(KEYS.CARE, careData);
      saveStorage(KEYS.HAZARDS, hazardData);
      saveStorage(KEYS.RIDES, rideData);

      /* Network State */
      let isOnline = navigator.onLine;
      const statusBadge = document.getElementById('status-badge');
      const statusText = document.getElementById('status-text');
      const queueIndicator = document.getElementById('queue-indicator');
      const lastSyncTimeEl = document.getElementById('last-sync-time');
      const manualSyncBtn = document.getElementById('manual-sync-btn');
      const connectivityBanner = document.getElementById('connectivity-banner');

      function updateNetworkUI() {
        if (isOnline) {
          statusBadge.className = 'status-badge';
          statusText.textContent = 'ONLINE';
          connectivityBanner.classList.remove('offline');
        } else {
          statusBadge.className = 'status-badge offline';
          statusText.textContent = 'OFFLINE';
          connectivityBanner.classList.add('offline');
        }
        const pending = offlineQueue.length;
        if (pending > 0) {
          queueIndicator.style.display = 'inline-flex';
          queueIndicator.className = 'bandwidth-tag high';
          queueIndicator.textContent = pending + ' QUEUED (PENDING SYNC)';
        } else {
          queueIndicator.style.display = 'none';
        }
        manualSyncBtn.disabled = !isOnline || pending === 0;
      }

      window.addEventListener('online', () => { isOnline = true; updateNetworkUI(); showToast("Online connection restored. Syncing...", "success"); processSyncQueue(); });
      window.addEventListener('offline', () => { isOnline = false; updateNetworkUI(); showToast("Offline mode active. All actions queue locally.", "warn"); });

      function updateSyncTimeDisplay() {
        const last = localStorage.getItem(KEYS.LAST_SYNC);
        if (last) {
          const s = Math.round((Date.now() - parseInt(last, 10)) / 1000);
          lastSyncTimeEl.textContent = s < 60 ? 'Just now' : (s < 3600 ? Math.floor(s / 60) + 'm ago' : Math.floor(s / 3600) + 'h ago');
        } else lastSyncTimeEl.textContent = 'Just now';
      }
      setInterval(updateSyncTimeDisplay, 30000);

      function queueSubmission(type, payload) {
        offlineQueue.push({ qId: 'q-' + Date.now(), type, payload, queuedAt: new Date().toISOString() });
        saveStorage(KEYS.QUEUE, offlineQueue);
        updateNetworkUI();
        showToast("Saved locally to offline queue. Will sync when online.", "warn");
      }

      function processSyncQueue() {
        if (!isOnline || offlineQueue.length === 0) return;
        manualSyncBtn.disabled = true;
        manualSyncBtn.textContent = "Syncing...";

        setTimeout(() => {
          let count = 0;
          while (offlineQueue.length > 0) {
            const item = offlineQueue.shift();
            count++;
            if (item.type === 'hazard') {
              const m = hazardData.find(h => h.id === item.payload.id);
              if (m) m.status = 'confirmed';
            } else if (item.type === 'ride') {
              const m = rideData.find(r => r.id === item.payload.id);
              if (m) m.status = 'confirmed';
            }
          }
          saveStorage(KEYS.QUEUE, offlineQueue);
          saveStorage(KEYS.HAZARDS, hazardData);
          saveStorage(KEYS.RIDES, rideData);
          localStorage.setItem(KEYS.LAST_SYNC, Date.now().toString());

          renderHazards();
          renderRides();
          updateNetworkUI();
          updateSyncTimeDisplay();
          manualSyncBtn.textContent = "Synced!";
          showToast("Transmitted " + count + " queued report(s) successfully.", "success");
          setTimeout(() => { manualSyncBtn.textContent = "Sync Now"; manualSyncBtn.disabled = offlineQueue.length === 0; }, 2000);
        }, 600);
      }
      manualSyncBtn.addEventListener('click', processSyncQueue);

      /* Toast Notification */
      const toastContainer = document.getElementById('toast-container');
      function showToast(msg, type) {
        const t = document.createElement('div');
        t.className = 'toast ' + (type || 'info');
        t.setAttribute('role', 'status');
        t.innerHTML = `<span>${type === 'success' ? 'âœ“' : (type === 'warn' ? '!' : 'â„¹')}</span><span>${escapeHtml(msg)}</span>`;
        toastContainer.appendChild(t);
        setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateY(8px)'; t.style.transition = 'all .3s'; setTimeout(() => t.remove(), 300); }, 3800);
      }

      function escapeHtml(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

      /* ====================================================================
         PROFILE & LOCATION IN NAVIGATION BAR
         ==================================================================== */
      const profileModal = document.getElementById('profile-modal');
      const navProfileBtn = document.getElementById('nav-profile-btn');
      const navProfileLabel = document.getElementById('nav-profile-label');
      const navLocationBtn = document.getElementById('nav-location-btn');
      const navLocationLabel = document.getElementById('nav-location-label');
      const btnCloseModal = document.getElementById('btn-close-modal');
      const profileForm = document.getElementById('profile-form');
      const profPhone = document.getElementById('prof-phone');
      const profName = document.getElementById('prof-name');
      const profLocation = document.getElementById('prof-location');
      const profEmergency = document.getElementById('prof-emergency');
      const btnLogout = document.getElementById('btn-logout');
      const btnDetectGps = document.getElementById('btn-detect-gps');
      const gpsCoordsDisplay = document.getElementById('gps-coords-display');

      function updateProfileUI() {
        if (residentProfile && residentProfile.name) {
          navProfileBtn.classList.add('logged-in');
          navProfileLabel.textContent = residentProfile.name;
          navProfileBtn.setAttribute('title', 'Logged in as ' + residentProfile.name + ' â€¢ ' + residentProfile.phone);

          const locShort = residentProfile.location ? residentProfile.location.split('(')[0].trim() : 'Chester, MT';
          navLocationLabel.textContent = 'ðŸ“ ' + locShort;
          navLocationBtn.setAttribute('title', 'Current Location: ' + residentProfile.location + (residentProfile.gps ? ' (' + residentProfile.gps + ')' : ''));

          // Pre-populate forms
          const reporterInput = document.getElementById('hazard-reporter');
          if (reporterInput && !reporterInput.value) {
            reporterInput.value = residentProfile.name + ' (' + locShort + ')';
          }
          const contactInput = document.getElementById('ride-contact');
          if (contactInput && !contactInput.value) {
            contactInput.value = residentProfile.phone + ' (' + residentProfile.name + ')';
          }
          const originInput = document.getElementById('ride-origin');
          if (originInput && !originInput.value && residentProfile.location) {
            originInput.value = locShort;
          }

          btnLogout.style.display = 'inline-block';
        } else {
          navProfileBtn.classList.remove('logged-in');
          navProfileLabel.textContent = 'Resident Login';
          navLocationLabel.textContent = 'ðŸ“ Set Location';
          btnLogout.style.display = 'none';
        }
      }

      function openProfileModal() {
        if (residentProfile) {
          profPhone.value = residentProfile.phone || '';
          profName.value = residentProfile.name || '';
          profLocation.value = residentProfile.location || '';
          profEmergency.value = residentProfile.emergency || '';
          if (residentProfile.gps) {
            gpsCoordsDisplay.style.display = 'block';
            gpsCoordsDisplay.textContent = 'GPS: ' + residentProfile.gps;
          }
        }
        profileModal.classList.add('open');
        navProfileBtn.setAttribute('aria-expanded', 'true');
        profPhone.focus();
      }

      function closeProfileModal() {
        profileModal.classList.remove('open');
        navProfileBtn.setAttribute('aria-expanded', 'false');
      }

      navProfileBtn.addEventListener('click', openProfileModal);
      navLocationBtn.addEventListener('click', openProfileModal);
      btnCloseModal.addEventListener('click', closeProfileModal);
      profileModal.addEventListener('click', (e) => { if (e.target === profileModal) closeProfileModal(); });

      btnDetectGps.addEventListener('click', function () {
        if (!navigator.geolocation) {
          showToast("Geolocation not supported by your browser.", "warn");
          return;
        }
        btnDetectGps.textContent = "Detecting GPS...";
        navigator.geolocation.getCurrentPosition(
          function (pos) {
            const lat = pos.coords.latitude.toFixed(4);
            const lng = pos.coords.longitude.toFixed(4);
            const coordsStr = `${lat}Â° N, ${lng}Â° W (Liberty County District 4)`;
            gpsCoordsDisplay.style.display = 'block';
            gpsCoordsDisplay.textContent = 'Detected GPS: ' + coordsStr;
            btnDetectGps.textContent = "ðŸ“ Location Verified";
            if (!profLocation.value) profLocation.value = "Chester, MT (Liberty County)";
            showToast("GPS coordinates verified: " + coordsStr, "success");
          },
          function (err) {
            btnDetectGps.textContent = "ðŸ“ Detect My GPS Location";
            gpsCoordsDisplay.style.display = 'block';
            gpsCoordsDisplay.textContent = "Using default district coords: 48.5108Â° N, 110.9634Â° W (Liberty County)";
            if (!profLocation.value) profLocation.value = "Chester, MT (Liberty County)";
            showToast("GPS timeout/denied. Assigned District 4 coordinates.", "warn");
          },
          { timeout: 8000, maximumAge: 60000 }
        );
      });

      profileForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const phone = profPhone.value.trim();
        const name = profName.value.trim();
        const loc = profLocation.value;
        const em = profEmergency.value.trim();
        const gps = gpsCoordsDisplay.textContent.replace('Detected GPS: ', '').replace('GPS: ', '').trim();

        if (!phone || !name) {
          showToast("Please provide both phone number and your name.", "error");
          return;
        }

        residentProfile = { phone, name, location: loc, emergency: em, gps: gps || "48.5108Â° N, 110.9634Â° W" };
        saveStorage(KEYS.PROFILE, residentProfile);
        updateProfileUI();
        closeProfileModal();
        showToast("Profile & Location updated in navigation bar!", "success");
      });

      btnLogout.addEventListener('click', function () {
        residentProfile = null;
        localStorage.removeItem(KEYS.PROFILE);
        profileForm.reset();
        gpsCoordsDisplay.style.display = 'none';
        btnDetectGps.textContent = "ðŸ“ Detect My GPS Location";
        updateProfileUI();
        closeProfileModal();
        showToast("You have been logged out.", "info");
      });

      /* ====================================================================
         VIEW 1: FIND CARE
         ==================================================================== */
      const careContainer = document.getElementById('care-list-container');
      let currentCareFilter = 'all';

      function renderCare() {
        const filtered = careData.filter(c => currentCareFilter === 'all' || c.types.includes(currentCareFilter)).sort((a, b) => a.driveMin - b.driveMin);
        careContainer.innerHTML = filtered.map(c => {
          let badgeIcon = '';
          if (c.svgType === 'emergency') {
            badgeIcon = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
          } else if (c.svgType === 'dialysis') {
            badgeIcon = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2.5"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>';
          } else if (c.svgType === 'pharmacy') {
            badgeIcon = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>';
          } else {
            badgeIcon = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.5"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>';
          }

          return `
            <article class="card-3d" tabindex="0">
              <div class="card-visual-header" aria-hidden="true">${badgeIcon}</div>
              <div class="care-priority-banner" aria-label="Distance and drive time">
                <span class="care-distance-lead">${c.miles} MILES</span>
                <span class="care-drive-lead">~${c.driveMin} MIN DRIVE</span>
              </div>
              <h3 class="care-facility-name">${escapeHtml(c.name)}</h3>
              <p class="care-address">${escapeHtml(c.address)}</p>
              <div class="care-tags">${c.types.map(t => {
                let cleanLabel = t.toUpperCase();
                if (t === 'emergency') cleanLabel = 'EMERGENCY 24/7';
                if (t === 'dialysis') cleanLabel = 'DIALYSIS UNIT';
                if (t === 'primary') cleanLabel = 'PRIMARY CARE';
                if (t === 'pharmacy') cleanLabel = 'PHARMACY';
                return `<span class="care-tag ${t}">${cleanLabel}</span>`;
              }).join(' ')}</div>
              <p style="font-size:.825rem; color:var(--text-secondary); margin-bottom:.5rem;"><strong>Hours:</strong> ${escapeHtml(c.hours)}</p>
              <div class="care-confirmation-meta">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                <span>Last confirmed by <strong>${escapeHtml(c.confirmedBy)}</strong> on <time datetime="${c.confirmedDate}">${c.confirmedDate}</time></span>
              </div>
              <a href="tel:${c.phone.replace(/[^0-9]/g, '')}" class="btn-call">Direct Call ${escapeHtml(c.phone)}</a>
            </article>
          `;
        }).join('');

        attach3DCardTilt(careContainer);
      }

      document.querySelectorAll('.filter-chip').forEach(b => b.addEventListener('click', function () {
        document.querySelectorAll('.filter-chip').forEach(x => { x.classList.remove('active'); x.setAttribute('aria-pressed', 'false'); });
        this.classList.add('active'); this.setAttribute('aria-pressed', 'true');
        currentCareFilter = this.dataset.filter; renderCare();
      }));

      /* ====================================================================
         VIEW 2: ROAD HAZARDS
         ==================================================================== */
      const hazardsFeed = document.getElementById('hazards-feed-container');
      const hazardForm = document.getElementById('hazard-form');
      const now = new Date(); now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
      document.getElementById('hazard-time').value = now.toISOString().slice(0, 16);

      function renderHazards() {
        const labels = {
          washout: 'WASHOUT / FLOODING',
          tree: 'DOWNED TREE / POWER LINE',
          ice: 'BLACK ICE / DRIFTS',
          pothole: 'ROAD DAMAGE / HEAVE',
          closure: 'ROAD CLOSURE',
          fire: 'FIRE / DENSE SMOKE'
        };

        hazardsFeed.innerHTML = hazardData.map(h => `
          <article class="hazard-item ${h.type} ${h.status === 'queued' ? 'queued' : ''}">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:.5rem;">
              <div>
                <span style="font-size:1.15rem; font-weight:900;">${escapeHtml(h.route)}</span>
                <div style="font-size:.85rem; font-weight:700; color:var(--accent-gold); margin-top:.2rem;">${labels[h.type] || 'HAZARD'}</div>
              </div>
              <span class="hazard-status-pill ${h.status === 'queued' ? 'pending' : 'confirmed'}">
                ${h.status === 'queued' ? 'â³ Queued (Pending Sync)' : 'âœ“ Verified Confirmed'}
              </span>
            </div>
            <div style="margin-top:.5rem; font-size:.95rem; color:var(--text-secondary);">${escapeHtml(h.note || 'No specific detour notes.')}</div>
            <div style="margin-top:.75rem; display:flex; justify-content:space-between; font-size:.8rem; color:var(--text-muted); border-top:1px dashed var(--border-subtle); padding-top:.5rem;">
              <span>Observed: <strong>${new Date(h.time).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</strong></span>
              <span>Reported by: <strong>${escapeHtml(h.reporter || 'Local Resident')}</strong></span>
            </div>
          </article>
        `).join('');
      }

      hazardForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const route = document.getElementById('hazard-route').value.trim();
        const type = document.getElementById('hazard-type').value;
        const time = document.getElementById('hazard-time').value;
        const reporter = document.getElementById('hazard-reporter').value.trim();
        const note = document.getElementById('hazard-note').value.trim();
        if (!route || !type || !time) { showToast("Please fill in Route, Hazard Type, and Time.", "error"); return; }

        const newH = {
          id: 'hz-' + Date.now(),
          route,
          type,
          time,
          reporter: reporter || (residentProfile ? residentProfile.name : 'Local Resident'),
          note,
          status: isOnline ? 'confirmed' : 'queued'
        };

        hazardData.unshift(newH);
        saveStorage(KEYS.HAZARDS, hazardData);
        if (!isOnline) queueSubmission('hazard', newH);
        else showToast("Road hazard report posted live to district feed.", "success");

        renderHazards();
        hazardForm.reset();
        document.getElementById('hazard-time').value = new Date().toISOString().slice(0, 16);
      });

      /* ====================================================================
         VIEW 3: RIDE BOARD
         ==================================================================== */
      const ridesContainer = document.getElementById('rides-list-container');
      const rideFormCard = document.getElementById('ride-form-card');
      const rideForm = document.getElementById('ride-form');
      let currentRideTab = 'needed';

      function renderRides() {
        const list = rideData.filter(r => r.type === currentRideTab);
        ridesContainer.innerHTML = list.length === 0 ? '<p style="color:var(--text-muted); text-align:center; padding:2rem;">No listings in this category.</p>' : list.map(r => `
          <article class="ride-card ${r.type}">
            <div style="display:flex; justify-content:space-between; align-items:baseline; flex-wrap:wrap; gap:.5rem;">
              <span style="font-size:.8rem; font-weight:800; color:${r.type === 'needed' ? '#38bdf8' : '#4ade80'};">
                ${r.type === 'needed' ? 'PASSENGER SEEKING RIDE' : 'EMPTY SEATS AVAILABLE'}
              </span>
              <span class="hazard-status-pill ${r.status === 'queued' ? 'pending' : 'confirmed'}">
                ${r.status === 'queued' ? 'â³ Queued' : 'âœ“ Active'}
              </span>
            </div>
            <div style="font-size:1.1rem; font-weight:800; margin-top:.35rem;">${escapeHtml(r.origin)} &rarr; ${escapeHtml(r.destination)}</div>
            <div style="display:flex; flex-wrap:wrap; gap:1rem; font-size:.85rem; color:var(--text-secondary); margin:.5rem 0;">
              <span>Target Date: <strong>${r.date}</strong></span>
              <span>Seats: <strong>${r.seats}</strong></span>
              <span>Contact: <strong>${escapeHtml(r.contact)}</strong></span>
            </div>
          </article>
        `).join('');
      }

      function setRideTab(t) {
        currentRideTab = t;
        ['needed', 'offered', 'post'].forEach(k => {
          const btn = document.getElementById('btn-rides-' + k);
          const active = (k === t);
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        if (t === 'post') { rideFormCard.style.display = 'block'; ridesContainer.style.display = 'none'; }
        else { rideFormCard.style.display = 'none'; ridesContainer.style.display = 'block'; renderRides(); }
      }

      document.getElementById('btn-rides-needed').addEventListener('click', () => setRideTab('needed'));
      document.getElementById('btn-rides-offered').addEventListener('click', () => setRideTab('offered'));
      document.getElementById('btn-rides-post').addEventListener('click', () => setRideTab('post'));

      rideForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const type = document.getElementById('ride-type').value;
        const dest = document.getElementById('ride-destination').value.trim();
        const origin = document.getElementById('ride-origin').value.trim();
        const date = document.getElementById('ride-date').value;
        const contact = document.getElementById('ride-contact').value.trim();
        const seats = parseInt(document.getElementById('ride-seats').value, 10) || 1;
        if (!dest || !origin || !date || !contact) { showToast("Please fill all required fields.", "error"); return; }

        const newR = { id: 'ride-' + Date.now(), type, destination: dest, origin, date, contact, seats, status: isOnline ? 'confirmed' : 'queued' };
        rideData.unshift(newR);
        saveStorage(KEYS.RIDES, rideData);
        if (!isOnline) queueSubmission('ride', newR);
        else showToast("Ride listing posted.", "success");

        rideForm.reset();
        setRideTab(type);
      });

      /* ====================================================================
         VIEW 4: TELEHEALTH
         ==================================================================== */
      const cardAudio = document.getElementById('mode-card-audio');
      const cardVideo = document.getElementById('mode-card-video');
      const videoWarningBox = document.getElementById('video-warning-box');
      const summaryEl = document.getElementById('selected-mode-summary');
      let selectedTeleMode = 'audio';

      function selectMode(m) {
        selectedTeleMode = m;
        const isAudio = m === 'audio';
        cardAudio.classList.toggle('selected', isAudio);
        cardAudio.setAttribute('aria-checked', isAudio ? 'true' : 'false');
        cardVideo.classList.toggle('selected', !isAudio);
        cardVideo.setAttribute('aria-checked', isAudio ? 'false' : 'true');
        videoWarningBox.classList.toggle('visible', !isAudio);
        summaryEl.innerHTML = isAudio ? 'Current: <strong>Audio Mode (~1 MB/min)</strong>' : 'Current: <strong style="color:#f87171;">Video Mode (~15 MB/min - High Consumption)</strong>';
      }

      cardAudio.addEventListener('click', () => selectMode('audio'));
      cardVideo.addEventListener('click', () => selectMode('video'));
      document.getElementById('btn-launch-telehealth').addEventListener('click', () => {
        if (!isOnline) { showToast("Network offline. Use telephone fallback lines.", "error"); return; }
        if (selectedTeleMode === 'video') {
          if (!confirm("CONFIRM: Video consumes ~15 MB/min. Continue?")) return;
          showToast("Starting encrypted video stream (~15 MB/min)...", "info");
        } else {
          showToast("Launching Low-Bandwidth Audio Clinic (~1 MB/min)...", "success");
        }
      });

      /* ====================================================================
         DEFAULT SMOOTH CONTINUOUS SCROLL NAVIGATION & SCROLLSPY
         ==================================================================== */
      const navButtons = document.querySelectorAll('.tab-btn');
      const sections = document.querySelectorAll('.section-panel');

      // Clicking any navigation tab smoothly scrolls down to that section
      navButtons.forEach(btn => {
        btn.addEventListener('click', function () {
          const targetId = this.dataset.target;
          const targetSection = document.getElementById(targetId);
          if (targetSection) {
            targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      });

      // ScrollSpy using IntersectionObserver: highlights current section as you scroll down
      const observerOptions = {
        root: null,
        rootMargin: '-120px 0px -50% 0px',
        threshold: 0
      };

      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const activeId = entry.target.id;
            navButtons.forEach(btn => {
              const isMatch = btn.dataset.target === activeId;
              btn.classList.toggle('active-section', isMatch);
              btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
            });
          }
        });
      }, observerOptions);

      sections.forEach(sec => observer.observe(sec));

      // Floating Navigation Buttons
      document.getElementById('btn-quick-top').addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });

      document.getElementById('btn-quick-bottom').addEventListener('click', () => {
        document.getElementById('site-footer').scrollIntoView({ behavior: 'smooth' });
      });

      /* ====================================================================
         3D SCROLL & CARD TILT ENGINE
         ==================================================================== */
      let lastScrollY = window.scrollY;
      let ticking = false;
      function attach3DScrollEffects() {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const cards = document.querySelectorAll('.card-3d');
        const delta = window.scrollY - lastScrollY;
        lastScrollY = window.scrollY;
        const tiltClass = delta > 1 ? 'scroll-tilt-down' : (delta < -1 ? 'scroll-tilt-up' : '');
        cards.forEach(c => {
          const r = c.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0 && tiltClass) {
            c.classList.remove('scroll-tilt-down', 'scroll-tilt-up');
            c.classList.add(tiltClass);
          }
        });
        clearTimeout(window.__tiltT);
        window.__tiltT = setTimeout(() => cards.forEach(c => c.classList.remove('scroll-tilt-down', 'scroll-tilt-up')), 180);
        ticking = false;
      }
      window.addEventListener('scroll', () => { if (!ticking) { window.requestAnimationFrame(attach3DScrollEffects); ticking = true; } }, { passive: true });

      function attach3DCardTilt(container) {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        container.querySelectorAll('.card-3d').forEach(card => {
          card.addEventListener('mousemove', e => {
            const r = card.getBoundingClientRect();
            const x = (e.clientX - r.left - r.width / 2) / (r.width / 2);
            const y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
            card.style.transform = `perspective(1000px) rotateX(${y * -4}deg) rotateY(${x * 4}deg) translateZ(6px)`;
          });
          card.addEventListener('mouseleave', () => { card.style.transform = ''; });
        });
      }

      /* Initialize */
      updateNetworkUI();
      updateSyncTimeDisplay();
      updateProfileUI();
      renderCare();
      renderHazards();
      renderRides();
      attach3DCardTilt(document);
    })();