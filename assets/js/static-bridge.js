/**
 * OVPRE I-Record - Static Bridge
 * ------------------------------------------------------------------
 * Small helper layer that sits next to the ORIGINAL assets/js/app.js so the
 * static HTML build behaves exactly like the PHP build:
 *   - app.js builds the data-table toolbar (search / show N entries / column
 *     filters / Export CSV), sorting, pagination, sidebar toggle, profile
 *     dropdown, [data-open-modal] / [data-close-modal], bulk selection, etc.
 *   - this file adds the bits that PHP did on the server (flash notices,
 *     status classes, number/date formatting, localStorage "database",
 *     role flags) and re-binds dynamic content that is rendered by JS.
 *
 * Load order on every page:  page script  ->  app.js  ->  static-bridge.js  ->  role-system.js
 */
(function () {
    'use strict';

    const OVPRE = (window.OVPRE = window.OVPRE || {});

    /* ---------------------------------------------------------------
       Auth Guard for Protected Pages (blocks direct URL access when logged out)
       --------------------------------------------------------------- */
    (function enforceAuthGuard() {
        const path = (window.location.pathname || '').toLowerCase();
        const file = path.split('/').pop() || 'index.html';
        const publicPages = new Set([
            '', 'index', 'index.html',
            'landing', 'landing.html',
            'login', 'login.html',
            'register', 'register.html',
            'forgot-password', 'forgot-password.html',
            'reset-password', 'reset-password.html',
            '403', '403.html', '404', '404.html', '500', '500.html'
        ]);
        if (publicPages.has(file)) return;

        let activeUser = null;
        try {
            activeUser = JSON.parse(sessionStorage.getItem('irecord_user') || 'null');
            if (!activeUser && localStorage.getItem('ovpre_remember_enabled') === '1') {
                const remUser = localStorage.getItem('ovpre_remembered_user');
                if (remUser) {
                    activeUser = JSON.parse(remUser);
                    if (activeUser && activeUser.logged_in !== false) {
                        sessionStorage.setItem('irecord_user', remUser);
                        const remTokens = JSON.parse(localStorage.getItem('ovpre_remembered_tokens') || 'null');
                        if (remTokens && remTokens.access_token) {
                            sessionStorage.setItem('supabase_access_token', remTokens.access_token);
                            sessionStorage.setItem('supabase_refresh_token', remTokens.refresh_token || '');
                        }
                    }
                }
            }
        } catch (e) {
            activeUser = null;
        }

        if (!activeUser || activeUser.logged_in === false) {
            document.documentElement.style.visibility = 'hidden';
            window.location.replace('login.html');
            return;
        }
    })();

    // Ensure any logout link clears all auth/session tokens
    document.addEventListener('click', function (e) {
        const logoutLink = e.target && e.target.closest ? e.target.closest('a[href*="logout=1"]') : null;
        if (!logoutLink) return;
        try { localStorage.removeItem('ovpre_remembered_user'); localStorage.removeItem('ovpre_remembered_tokens'); } catch (err) {}
        try {
            sessionStorage.removeItem('irecord_user');

            
            sessionStorage.removeItem('supabase_access_token');
            
            sessionStorage.removeItem('supabase_refresh_token');
            
            if (window.OVPRE_SUPABASE && OVPRE_SUPABASE.client && OVPRE_SUPABASE.client.auth) {
                OVPRE_SUPABASE.client.auth.signOut().catch(function () {});
            }
        } catch (err) {}
    });

    /* ---------------------------------------------------------------
       Formatting helpers (PHP equivalents)
       --------------------------------------------------------------- */
    OVPRE.h = function (value) {
        return String(value === null || value === undefined ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    };

    // statusClass(): strtolower(str_replace([' ', '/'], '-', $status))
    OVPRE.statusClass = function (status) {
        return String(status || '').toLowerCase().replace(/[ /]/g, '-');
    };

    // number_format($n, 2)
    OVPRE.money = function (value) {
        return Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    // date('M d, Y', ...)
    OVPRE.date = function (value) {
        if (!value) return '';
        const d = new Date(String(value).length <= 10 ? value + 'T00:00:00' : value);
        if (Number.isNaN(d.getTime())) return String(value);
        return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
    };

    /* ---------------------------------------------------------------
       localStorage "database"
       --------------------------------------------------------------- */
    OVPRE.store = {
        get(key, seed) {
            try {
                window.__OVPRE_MEM_STORE__ = window.__OVPRE_MEM_STORE__ || {};
            if (Object.prototype.hasOwnProperty.call(window.__OVPRE_MEM_STORE__, key)) return window.__OVPRE_MEM_STORE__[key];
            } catch (e) { /* fall through to seed */ }
            const fresh = JSON.parse(JSON.stringify(seed === undefined ? [] : seed));
            try { window.__OVPRE_MEM_STORE__[key] = fresh; } catch (e) { /* ignore */ }
            return fresh;
        },
        set(key, value) {
            try { window.__OVPRE_MEM_STORE__ = window.__OVPRE_MEM_STORE__ || {}; window.__OVPRE_MEM_STORE__[key] = value; } catch (e) { /* ignore */ }
            return value;
        },
        nextId(list) {
            return list.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
        }
    };

    /* ---------------------------------------------------------------
       Current user + role flags (same normalisation as role-system.js)
       --------------------------------------------------------------- */
    function normalizeRole(role) {
        if (!role) return 'Super Admin';
        const lower = String(role).toLowerCase();
        if (lower.includes('research') && lower.includes('director')) return 'Research Director';
        if (lower.includes('extension') && lower.includes('director')) return 'Extension Director';
        if (lower.includes('riuh/coordinator') && lower.includes('research')) return 'Research Coordinator';
        if (lower.includes('extensionist') && lower.includes('coordinator')) return 'Extension Coordinator';
        if (lower.includes('council') && lower.includes('research')) return 'COUNCIL Research';
        if (lower.includes('research') && lower.includes('coord')) return 'Research Coordinator';
        if (lower.includes('extension') && lower.includes('coord')) return 'Extension Coordinator';
        if (lower.includes('faculty') && lower.includes('extension')) return 'Faculty Extensionist';
        if (lower.includes('extensionist')) return 'Faculty Extensionist';
        if (lower.includes('faculty') && lower.includes('research')) return 'Faculty Researcher';
        if (lower.includes('researcher')) return 'Faculty Researcher';
        if (lower.includes('ovpre') || lower.includes('admin office')) return 'OVPRE Admin';
        return 'Super Admin';
    }

    OVPRE.user = function () {
        let user = null;
        try {
            const rawUser = sessionStorage.getItem('irecord_user') || (localStorage.getItem('ovpre_remember_enabled') === '1' ? localStorage.getItem('ovpre_remembered_user') : null);
            user = JSON.parse(rawUser || 'null');
        } catch (e) { user = null; }
        user = user || { id: 1, fullname: 'Super Administrator', role: 'Super Admin', department: '' };
        user.role = normalizeRole(user.role);
        return user;
    };

    OVPRE.roleFlags = function () {
        const user = OVPRE.user();
        const role = user.role;
        const isSuperAdmin = role === 'Super Admin';
        const isOVPREAdmin = role === 'OVPRE Admin';
        return {
            user,
            role,
            isSuperAdmin,
            isOVPREAdmin,
            isAdmin: isSuperAdmin || isOVPREAdmin,
            isExecutive: isSuperAdmin || isOVPREAdmin,
            isResearchDirector: role === 'Research Director',
            isExtensionDirector: role === 'Extension Director',
            isDirector: role === 'Research Director' || role === 'Extension Director',
            isResearchCoordinator: role === 'Research Coordinator' || role === 'COUNCIL Research',
            isExtensionCoordinator: role === 'Extension Coordinator',
            isCoordinator: role === 'Research Coordinator' || role === 'Extension Coordinator' || role === 'COUNCIL Research',
            isFacultyResearcher: role === 'Faculty Researcher',
            isFacultyExtensionist: role === 'Faculty Extensionist',
            isFaculty: role === 'Faculty Researcher' || role === 'Faculty Extensionist'
        };
    };

    /* ---------------------------------------------------------------
       Modals ( .modal / .modal-card / [data-open-modal] / [data-close-modal] )
       --------------------------------------------------------------- */
    OVPRE.openModal = function (idOrEl) {
        const modal = typeof idOrEl === 'string' ? document.getElementById(idOrEl) : idOrEl;
        if (!modal) return null;
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        return modal;
    };

    OVPRE.closeModal = function (idOrEl) {
        const modal = typeof idOrEl === 'string' ? document.getElementById(idOrEl) : idOrEl;
        if (!modal) return;
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        if (!document.querySelector('.modal.open')) document.body.style.overflow = '';
    };

    // Delegated so buttons / modals that are rendered later by JS also work.
    document.addEventListener('click', function (event) {
        const opener = event.target.closest('[data-open-modal]');
        if (opener) {
            if (opener.hasAttribute('data-dismiss-modal')) {
                const current = opener.closest('.modal');
                if (current) OVPRE.closeModal(current);
            }
            const target = document.getElementById(opener.getAttribute('data-open-modal'));
            if (target) {
                target.querySelectorAll('[data-src]').forEach(function (el) {
                    if (el.dataset.src && el.getAttribute('src') !== el.dataset.src) el.setAttribute('src', el.dataset.src);
                });
                OVPRE.openModal(target);
            }
            return;
        }
        const closer = event.target.closest('[data-close-modal]');
        if (closer) {
            const modal = closer.closest('.modal');
            if (modal) OVPRE.closeModal(modal);
        }
    });

    /* ---------------------------------------------------------------
       Flash notice (PHP flash() -> <div class="notice success|error">)
       --------------------------------------------------------------- */
    OVPRE.toast = function (message, type) {
        type = type || 'success';
        const host = document.querySelector('.content-area') || document.body;
        let box = document.getElementById('ovpreFlash');
        if (!box) {
            box = document.createElement('div');
            box.id = 'ovpreFlash';
            host.insertBefore(box, host.firstChild);
        }
        const icon = type === 'success' ? 'ri-checkbox-circle-line' : 'ri-information-line';
        box.innerHTML = '<div class="notice ' + OVPRE.h(type) + '"><i class="' + icon + '"></i> ' + OVPRE.h(message) + '</div>';
        window.clearTimeout(OVPRE._toastTimer);
        OVPRE._toastTimer = window.setTimeout(function () { box.innerHTML = ''; }, 5000);
        box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    /* ---------------------------------------------------------------
       Data table helper - call after JS re-renders <tbody> rows
       --------------------------------------------------------------- */
    OVPRE.reloadTable = function (idOrEl) {
        const table = typeof idOrEl === 'string' ? document.getElementById(idOrEl) : idOrEl;
        if (table && typeof window.reloadAdminTablePagination === 'function') {
            window.reloadAdminTablePagination(table);
        }
    };

    /* ---------------------------------------------------------------
       Download helper (CSV / JSON exports used by a few pages)
       --------------------------------------------------------------- */
    OVPRE.download = function (filename, content, mime) {
        const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    };

    /* ---------------------------------------------------------------
       Supabase Live Sync Layer (Realtime + Change-Detected Auto-Sync)
       --------------------------------------------------------------- */
    const _syncHashes = Object.create(null);
    let _syncInFlight = false;
    let _deferredSync = false;
    let _liveSyncChannel = null;
    let _liveSyncDebounce = null;

    function hasActiveUiInteraction() {
        return Boolean(
            document.querySelector('.modal.open') ||
            document.querySelector('[data-row-select]:checked')
        );
    }

    function applyLiveStoreUpdate(key, mapped, renderCallbacks, isBackground) {
        let nextHash = '';
        try {
            nextHash = JSON.stringify(mapped);
        } catch (e) {
            nextHash = String(Date.now());
        }
        const prevHash = _syncHashes[key];
        if (isBackground && prevHash !== undefined && prevHash === nextHash) {
            return false;
        }
        if (isBackground && prevHash !== undefined && hasActiveUiInteraction()) {
            _deferredSync = true;
            return false;
        }
        _syncHashes[key] = nextHash;
        OVPRE.store.set(key, mapped);
        if (Array.isArray(renderCallbacks)) {
            renderCallbacks.forEach(function (fn) {
                if (typeof fn === 'function') fn();
            });
        }
        return true;
    }

    OVPRE.syncWithSupabase = async function (moduleOrOpts) {
        if (!window.OVPRE_SUPABASE || !window.OVPRE_SUPABASE.isReady()) return;
        if (_syncInFlight) {
            _deferredSync = true;
            return;
        }
        _syncInFlight = true;

        const isOptsObj = moduleOrOpts && typeof moduleOrOpts === 'object';
        const module = isOptsObj ? moduleOrOpts.module : moduleOrOpts;
        const isBackground = Boolean(isOptsObj && moduleOrOpts.background);

        try {
            if (typeof OVPRE_SUPABASE.getSessionStatus === 'function' && typeof OVPRE_SUPABASE.getMyLoginProfile === 'function') {
                const sess = await OVPRE_SUPABASE.getSessionStatus();
                if (sess && sess.hasSession) {
                    const liveProf = await OVPRE_SUPABASE.getMyLoginProfile(sess.uid, sess.email);
                    if (liveProf && liveProf.status && String(liveProf.status).toLowerCase() !== 'active') {
                        try {
                            if (OVPRE_SUPABASE.client && OVPRE_SUPABASE.client.auth) {
                                await OVPRE_SUPABASE.client.auth.signOut().catch(function () {});
                            }
                            sessionStorage.removeItem('irecord_user');
                            localStorage.removeItem('ovpre_remember_enabled');
                            localStorage.removeItem('ovpre_remembered_login');
                            localStorage.removeItem('ovpre_remembered_user');
                            localStorage.removeItem('ovpre_remembered_tokens');

                            sessionStorage.removeItem('supabase_access_token');
                            sessionStorage.removeItem('supabase_refresh_token');
                        } catch (e) {}
                        window.location.replace('login.html?inactive=1');
                        return;
                    }
                }
            }
            const curU = OVPRE.user ? OVPRE.user() : null;
            if (curU && !/^\d+$/.test(String(curU.id || '')) && typeof OVPRE_SUPABASE.resolveNumericUserId === 'function') {
                const numId = await OVPRE_SUPABASE.resolveNumericUserId(curU);
                if (numId) {
                    curU.id = numId;
                    try { sessionStorage.setItem('irecord_user', JSON.stringify(curU)); if (localStorage.getItem('ovpre_remember_enabled') === '1') localStorage.setItem('ovpre_remembered_user', JSON.stringify(curU)); } catch (e) {}
                }
            }
            const page = window.location.pathname.toLowerCase().replace(/\/+$/, '');
            const hasPage = function (name) {
                return page === '/' + name || page.endsWith('/' + name) || page.includes(name + '.html');
            };
            const isDashboardPage = hasPage('dashboard');
            const handleDashboardExternally = isDashboardPage && !module && typeof window.refreshDashboardAnalytics === 'function';

            if (handleDashboardExternally) {
                if (isBackground && hasActiveUiInteraction()) {
                    _deferredSync = true;
                } else {
                    await window.refreshDashboardAnalytics(isBackground);
                }
            }

            const isResearch = module === 'research' || hasPage('research') || (!handleDashboardExternally && isDashboardPage) || hasPage('admin-documents');
            const isExtension = module === 'extension' || hasPage('extension') || (!handleDashboardExternally && isDashboardPage) || hasPage('admin-documents');
            const isAnnouncements = module === 'announcements' || hasPage('announcements') || isDashboardPage;
            const isActivities = module === 'activities' || hasPage('activities') || (!handleDashboardExternally && isDashboardPage) || hasPage('admin-documents');
            const isDocuments = module === 'documents' || hasPage('admin-documents') || hasPage('submitted-files') || (!handleDashboardExternally && isDashboardPage);
            const isNotifications = module === 'notifications' || hasPage('notifications');

            if (isResearch) {
                const projects = await OVPRE_SUPABASE.fetchResearchProjects();
                if (Array.isArray(projects) && (projects.length || _syncHashes['ovpre_research_projects'] !== undefined)) {
                    const mapped = projects.map(p => OVPRE_SUPABASE.mapResearchToLocal ? OVPRE_SUPABASE.mapResearchToLocal(p) : p);
                    applyLiveStoreUpdate('ovpre_research_projects', mapped, [
                        window.renderTable,
                        window.renderCompletedColleges,
                        window.renderDocuments
                    ], isBackground);
                }
            }

            if (isExtension) {
                const exts = await OVPRE_SUPABASE.fetchExtensionProjects();
                if (Array.isArray(exts) && (exts.length || _syncHashes['ovpre_extension_projects'] !== undefined)) {
                    const mapped = exts.map(p => OVPRE_SUPABASE.mapExtensionToLocal ? OVPRE_SUPABASE.mapExtensionToLocal(p) : p);
                    applyLiveStoreUpdate('ovpre_extension_projects', mapped, [
                        window.renderTable,
                        window.renderCompletedColleges,
                        window.renderDocuments
                    ], isBackground);
                }
            }

            if (isAnnouncements) {
                const anns = await OVPRE_SUPABASE.fetchAnnouncements();
                if (Array.isArray(anns) && (anns.length || _syncHashes['ovpre_announcements'] !== undefined)) {
                    const mapped = anns.map(a => (
                        OVPRE_SUPABASE.mapAnnouncementToLocal
                            ? OVPRE_SUPABASE.mapAnnouncementToLocal(a)
                            : {
                                id: a.id,
                                title: a.title,
                                audience: a.audience || 'All',
                                priority: a.priority || 'Normal',
                                date: a.created_at ? new Date(a.created_at).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }) : 'Nov 01, 2026',
                                expiry: a.expiry_date || '',
                                content: a.content || '',
                                status: a.status || 'Published'
                            }
                    ));
                    applyLiveStoreUpdate('ovpre_announcements', mapped, [window.renderAnnouncements], isBackground);
                }
            }

            if (isActivities && typeof OVPRE_SUPABASE.fetchActivities === 'function') {
                const acts = await OVPRE_SUPABASE.fetchActivities();
                if (Array.isArray(acts) && (acts.length || _syncHashes['ovpre_activities'] !== undefined)) {
                    const mapped = acts.map(a => OVPRE_SUPABASE.mapActivityToLocal ? OVPRE_SUPABASE.mapActivityToLocal(a) : a);
                    applyLiveStoreUpdate('ovpre_activities', mapped, [
                        function () { OVPRE.store.set('ovpre_calendar_activities', mapped); },
                        window.renderActivities,
                        window.renderCalendar,
                        window.renderDocuments,
                        window.renderUpcomingActivitiesModule
                    ], isBackground);
                }
            }
            if (!isBackground && typeof window.handleLocationHashTarget === 'function') {
                setTimeout(window.handleLocationHashTarget, 80);
            }

            if (isDocuments && typeof OVPRE_SUPABASE.fetchDocuments === 'function') {
                const docs = await OVPRE_SUPABASE.fetchDocuments();
                if (Array.isArray(docs) && (docs.length || _syncHashes['ovpre_admin_documents'] !== undefined)) {
                    const mapped = docs.map(d => OVPRE_SUPABASE.mapDocumentToLocal ? OVPRE_SUPABASE.mapDocumentToLocal(d) : d);
                    applyLiveStoreUpdate('ovpre_admin_documents', mapped, [
                        function () { OVPRE.store.set('irecord_submitted_files', mapped); },
                        window.renderDocuments,
                        window.renderSubmittedFiles
                    ], isBackground);
                }
            }

            if (isNotifications && typeof OVPRE_SUPABASE.fetchLiveNotifications === 'function') {
                const u = OVPRE.user ? OVPRE.user() : null;
                const notifs = await OVPRE_SUPABASE.fetchLiveNotifications(u);
                if (Array.isArray(notifs)) {
                    applyLiveStoreUpdate('ovpre_notifications', notifs, [window.renderNotifications], isBackground);
                }
            }
        } catch (e) {
            console.warn('[OVPRE Supabase] Live sync error:', e);
        } finally {
            _syncInFlight = false;
        }
    };

    function scheduleLiveSync(delayMs) {
        window.clearTimeout(_liveSyncDebounce);
        _liveSyncDebounce = window.setTimeout(function () {
            if (document.visibilityState === 'hidden') return;
            if (OVPRE.syncWithSupabase) OVPRE.syncWithSupabase({ background: true });
            if (OVPRE.refreshNotificationBadge) OVPRE.refreshNotificationBadge();
        }, delayMs || 400);
    }

    function initGlobalRealtimeSync() {
        if (_liveSyncChannel || !window.OVPRE_SUPABASE || !OVPRE_SUPABASE.isReady()) return;
        const client = OVPRE_SUPABASE.client;
        if (!client || typeof client.channel !== 'function') return;

        const path = (window.location.pathname || '').toLowerCase();
        if (path.includes('login') || path.includes('register') || path.includes('forgot-password') || path.includes('reset-password') || path.includes('landing')) {
            return;
        }

        try {
            const channel = client.channel('ovpre-portal-live-sync');
            ['research_projects', 'extension_projects', 'documents', 'announcements', 'activities', 'notifications'].forEach(function (tbl) {
                channel.on('postgres_changes', { event: '*', schema: 'public', table: tbl }, function () {
                    scheduleLiveSync(350);
                });
            });
            channel.subscribe();
            _liveSyncChannel = channel;
        } catch (e) {
            console.warn('[OVPRE] Realtime live sync notice:', e);
        }
    }

    OVPRE.renderNotificationBadge = function (count) {
        const num = Math.max(0, Number(count) || 0);
        const label = num > 99 ? '99+' : String(num);
        document.querySelectorAll('a.topbar-icon[href*="notifications.html"]').forEach(function (bell) {
            let badge = bell.querySelector('.topbar-notif-badge');
            if (!badge) {
                badge = document.createElement('span');
                badge.className = 'topbar-notif-badge is-empty';
                badge.setAttribute('aria-live', 'polite');
                bell.appendChild(badge);
            }
            if (num > 0) {
                badge.textContent = label;
                badge.classList.remove('is-empty');
                bell.classList.add('has-notifications');
                bell.setAttribute('title', num + ' unread notification' + (num === 1 ? '' : 's'));
                bell.setAttribute('aria-label', 'Notifications (' + num + ' unread)');
            } else {
                badge.textContent = '';
                badge.classList.add('is-empty');
                bell.classList.remove('has-notifications');
                bell.setAttribute('title', 'Notifications');
                bell.setAttribute('aria-label', 'Notifications');
            }
        });
    };

    OVPRE.refreshNotificationBadge = async function () {
        if (!window.OVPRE_SUPABASE || !window.OVPRE_SUPABASE.isReady()) return 0;
        try {
            const u = OVPRE.user ? OVPRE.user() : null;
            if (!u || !u.role) return 0;
            if (typeof OVPRE_SUPABASE.getUnreadNotificationCount === 'function') {
                const count = await OVPRE_SUPABASE.getUnreadNotificationCount(u);
                OVPRE.renderNotificationBadge(count);
                return count;
            }
        } catch (e) {
            console.warn('[OVPRE] Notification badge refresh notice:', e);
        }
        return 0;
    };

    document.addEventListener('DOMContentLoaded', function () {
        if (window.OVPRE_SUPABASE) {
            ['createDocument', 'createResearchProject', 'createExtensionProject', 'updateDocument', 'updateResearchProject', 'updateExtensionProject'].forEach(function (fnName) {
                const orig = window.OVPRE_SUPABASE[fnName];
                if (typeof orig === 'function' && !orig._notifWrapped) {
                    const wrapped = async function () {
                        const res = await orig.apply(this, arguments);
                        if (OVPRE.refreshNotificationBadge) OVPRE.refreshNotificationBadge();
                        return res;
                    };
                    wrapped._notifWrapped = true;
                    window.OVPRE_SUPABASE[fnName] = wrapped;
                }
            });
        }

        // Auto-sync in background after DOM is ready (initial sync + Realtime + 10s fallback polling)
        setTimeout(function () {
            if (OVPRE.syncWithSupabase) OVPRE.syncWithSupabase();
            if (OVPRE.refreshNotificationBadge) OVPRE.refreshNotificationBadge();
            initGlobalRealtimeSync();
        }, 120);

        document.addEventListener('click', function (e) {
            if (_deferredSync && e.target && e.target.closest && e.target.closest('[data-close-modal], .modal-close, .modal-cancel-btn')) {
                setTimeout(function () {
                    if (_deferredSync && !hasActiveUiInteraction()) {
                        _deferredSync = false;
                        scheduleLiveSync(150);
                    }
                }, 80);
            }
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && _deferredSync) {
                setTimeout(function () {
                    if (_deferredSync && !hasActiveUiInteraction()) {
                        _deferredSync = false;
                        scheduleLiveSync(150);
                    }
                }, 80);
            }
        });

        window.addEventListener('focus', function () {
            scheduleLiveSync(150);
        });

        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'visible') {
                scheduleLiveSync(150);
            }
        });

        setInterval(function () {
            if (document.visibilityState === 'visible') {
                if (_deferredSync && !hasActiveUiInteraction()) {
                    _deferredSync = false;
                }
                if (OVPRE.syncWithSupabase) OVPRE.syncWithSupabase({ background: true });
                if (OVPRE.refreshNotificationBadge) OVPRE.refreshNotificationBadge();
            }
        }, 10000);
    });
})();
