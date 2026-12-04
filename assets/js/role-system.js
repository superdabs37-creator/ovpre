/**
 * OVPRE I-Record Role System & Multi-Tier Workflow Engine
 * Accurately replicates the original PHP role-portal flows for:
 *  - Super Admin / OVPRE Admin
 *  - Research Director
 *  - Extension Director
 *  - Research Coordinator
 *  - Extension Coordinator
 *  - Faculty Researcher
 *  - Faculty Extensionist
 */

(function () {
    'use strict';

    const ROLE_PORTALS = {
        'Super Admin': {
            title: 'Super Administrator',
            roleName: 'Super Admin',
            portalTitle: 'Executive Analytical Command Center',
            subtitle: 'Institutional executive oversight, policy governance, and final approvals.',
            division: 'Executive Administration',
            avatar: 'SA',
            nav: ['dashboard', 'records', 'research', 'extension', 'reports', 'users', 'activity', 'backup', 'announcements', 'activities', 'settings'],
            primaryAction: { label: 'Review Proposals & Records', href: 'research.html', icon: 'ri-file-list-3-line' },
            canAccessSettings: true,
            canAccessRecords: true,
            canReviewResearch: true,
            canReviewExtension: true
        },
        'OVPRE Admin': {
            title: 'OVPRE Administrator',
            roleName: 'OVPRE Admin',
            portalTitle: 'OVPRE Admin Portal',
            subtitle: 'Manage authorized research and extension office operations and institutional records.',
            division: 'Office Administration',
            avatar: 'OA',
            nav: ['dashboard', 'records', 'research', 'extension', 'reports', 'users', 'activity', 'backup', 'announcements', 'activities', 'settings'],
            primaryAction: { label: 'Review Proposals & Records', href: 'research.html', icon: 'ri-file-list-3-line' },
            canAccessSettings: true,
            canAccessRecords: true,
            canReviewResearch: true,
            canReviewExtension: true
        },
        'Research Director': {
            title: 'Research Director',
            roleName: 'Research Director',
            portalTitle: 'Research Director Command Portal',
            subtitle: 'Institutional research evaluation, policy enforcement, review of faculty proposals, and grant recommendations.',
            division: 'Research Division',
            avatar: 'RD',
            nav: ['dashboard', 'records', 'research', 'reports', 'backup', 'announcements', 'activities'],
            primaryAction: { label: 'Review Research Proposals', href: 'research.html', icon: 'ri-flask-line' },
            canAccessSettings: false,
            canAccessRecords: true,
            canReviewResearch: true,
            canReviewExtension: false
        },
        'Extension Director': {
            title: 'Extension Director',
            roleName: 'Extension Director',
            portalTitle: 'Extension Director Command Portal',
            subtitle: 'Institutional extension oversight, community policy guidelines, project evaluation, and resource allocation.',
            division: 'Community Extension Division',
            avatar: 'ED',
            nav: ['dashboard', 'records', 'extension', 'reports', 'backup', 'announcements', 'activities'],
            primaryAction: { label: 'Review Extension Proposals', href: 'extension.html', icon: 'ri-community-line' },
            canAccessSettings: false,
            canAccessRecords: true,
            canReviewResearch: false,
            canReviewExtension: true
        },
        'Research Coordinator': {
            title: 'RIUH/COORDINATOR Research',
            roleName: 'Research Coordinator',
            portalTitle: 'RIUH/COORDINATOR Research Portal',
            subtitle: 'Evaluate and endorse research proposals, submit institutional research documents & proposals, and monitor college progress.',
            division: 'RIUH/COORDINATOR Research',
            avatar: 'RR',
            nav: ['dashboard', 'records', 'research', 'reports', 'announcements', 'activities'],
            primaryAction: { label: 'Evaluate & Submit Research', href: 'research.html', icon: 'ri-check-double-line' },
            canAccessSettings: false,
            canAccessRecords: true,
            canReviewResearch: true,
            canReviewExtension: false
        },
        'Extension Coordinator': {
            title: 'Extensionist COORDINATOR',
            roleName: 'Extension Coordinator',
            portalTitle: 'Extensionist COORDINATOR Portal',
            subtitle: 'Evaluate and endorse extension proposals, submit community extension documents & proposals, and monitor college progress.',
            division: 'Extensionist COORDINATOR',
            avatar: 'EC',
            nav: ['dashboard', 'records', 'extension', 'reports', 'announcements', 'activities'],
            primaryAction: { label: 'Evaluate & Submit Extension', href: 'extension.html', icon: 'ri-check-double-line' },
            canAccessSettings: false,
            canAccessRecords: true,
            canReviewResearch: false,
            canReviewExtension: true,
            canSubmitDocuments: true,
            canSubmitProposals: true
        },
        'COUNCIL Research': {
            title: 'COUNCIL Research',
            roleName: 'COUNCIL Research',
            portalTitle: 'COUNCIL Research Portal',
            subtitle: 'Evaluate coordinator-endorsed research proposals, review college research documents, and monitor college progress.',
            division: 'COUNCIL Research',
            avatar: 'CR',
            nav: ['dashboard', 'records', 'research', 'reports', 'announcements', 'activities'],
            primaryAction: { label: 'Evaluate Research Proposals', href: 'research.html', icon: 'ri-check-double-line' },
            canAccessSettings: false,
            canAccessRecords: true,
            canReviewResearch: true,
            canReviewExtension: false,
            canSubmitDocuments: true,
            canSubmitProposals: false
        },
        'Faculty Researcher': {
            title: 'Faculty Researcher',
            roleName: 'Faculty Researcher',
            portalTitle: 'Faculty Researcher Portal',
            subtitle: 'Submit research proposals, report milestones, monitor screening, and track grant status.',
            division: 'Faculty Research Proponent',
            avatar: 'FR',
            nav: ['dashboard', 'research', 'announcements', 'activities'],
            primaryAction: { label: 'Submit Research Proposal', href: 'research.html?action=new', icon: 'ri-add-circle-line' },
            canAccessSettings: false,
            canAccessRecords: false,
            canReviewResearch: false,
            canReviewExtension: false
        },
        'Faculty Extensionist': {
            title: 'Faculty Extensionist',
            roleName: 'Faculty Extensionist',
            portalTitle: 'Faculty Extensionist Portal',
            subtitle: 'Submit extension proposals, community milestones, liquidation, and impact documentation.',
            division: 'Faculty Extension Practitioner',
            avatar: 'FE',
            nav: ['dashboard', 'extension', 'announcements', 'activities'],
            primaryAction: { label: 'Submit Extension Proposal', href: 'extension.html?action=new', icon: 'ri-add-circle-line' },
            canAccessSettings: false,
            canAccessRecords: false,
            canReviewResearch: false,
            canReviewExtension: false
        }
    };

    // Default demo names
    const ROLE_DEMO_NAMES = {
        'Super Admin': 'Super Administrator',
        'OVPRE Admin': 'OVPRE Admin Office',
        'Research Director': 'Dr. Aris Ramos',
        'Extension Director': 'Dr. Maricel Gomez',
        'Research Coordinator': 'Prof. Engr. Mark Santos',
        'Extension Coordinator': 'Prof. Elena Cruz',
        'Faculty Researcher': 'Prof. Juan Dela Cruz',
        'Faculty Extensionist': 'Prof. Maria Bautista'
    };

    // Default demo college/department affiliations (only faculty & coordinators belong to colleges)
    const ROLE_DEMO_DEPARTMENTS = {
        'Super Admin': '',
        'OVPRE Admin': '',
        'Research Director': '',
        'Extension Director': '',
        'Research Coordinator': 'College of Computer Studies and Technology (CCST)',
        'Extension Coordinator': 'College of Business and Accountancy (CBA)',
        'Faculty Researcher': 'College of Computer Studies and Technology (CCST)',
        'Faculty Extensionist': 'College of Nursing and Allied Health Sciences (CONAHS)'
    };

    function normalizeRole(role) {
        if (!role) return 'Super Admin';
        const lower = role.toLowerCase();
        if (lower.includes('research') && lower.includes('director')) return 'Research Director';
        if (lower.includes('extension') && lower.includes('director')) return 'Extension Director';
        if (lower.includes('riuh/coordinator') && lower.includes('research')) return 'Research Coordinator';
        if (lower.includes('extensionist') && lower.includes('coordinator')) return 'Extension Coordinator';
        if (lower.includes('council') && lower.includes('research')) return 'COUNCIL Research';
        // COUNCIL Extension removed
        if (lower.includes('research') && lower.includes('coord')) return 'Research Coordinator';
        if (lower.includes('extension') && lower.includes('coord')) return 'Extension Coordinator';
        if (lower.includes('riuh') && lower.includes('extension')) return 'Faculty Extensionist';
        if (lower.includes('riuh')) return 'Faculty Researcher';
        if (lower.includes('faculty') && lower.includes('extension')) return 'Faculty Extensionist';
        if (lower.includes('extensionist')) return 'Faculty Extensionist';
        if (lower.includes('faculty') && lower.includes('research')) return 'Faculty Researcher';
        if (lower.includes('researcher')) return 'Faculty Researcher';
        if (lower.includes('ovpre') || lower.includes('admin office')) return 'OVPRE Admin';
        if (lower.includes('super') || lower.includes('admin')) return 'Super Admin';
        return 'Super Admin';
    }

    function getCurrentUser() {
        try {
            const raw = sessionStorage.getItem('irecord_user') || (localStorage.getItem('ovpre_remember_enabled') === '1' ? localStorage.getItem('ovpre_remembered_user') : null);
            if (raw) {
                const parsed = JSON.parse(raw);
                parsed.role = normalizeRole(parsed.role);
                // Institutional executive administration roles do NOT belong to any specific college
                if (['Super Admin', 'OVPRE Admin', 'Research Director', 'Extension Director'].includes(parsed.role)) {
                    parsed.department = '';
                } else if (!parsed.department && ROLE_DEMO_DEPARTMENTS[parsed.role]) {
                    parsed.department = ROLE_DEMO_DEPARTMENTS[parsed.role];
                }
                if (!parsed.fullname) {
                    parsed.fullname = ROLE_DEMO_NAMES[parsed.role] || 'User';
                }
                sessionStorage.setItem('irecord_user', JSON.stringify(parsed));
                return parsed;
            }
        } catch (e) {}

        const defaultUser = {
            id: 1,
            username: 'admin',
            fullname: 'Super Administrator',
            role: 'Super Admin',
            department: '',
            logged_in: true
        };
        sessionStorage.setItem('irecord_user', JSON.stringify(defaultUser));
        return defaultUser;
    }

    function normalizeDeptCode(dept) {
        const s = String(dept || '').toLowerCase();
        if (!s || s === 'institutional' || s === 'none') return '';
        if (s.includes('ccst') || s.includes('computer studies')) return 'CCST';
        if (s.includes('coe') || s.includes('engineering')) return 'COE';
        if (s.includes('conahs') || s.includes('cnahs') || s.includes('nursing')) return 'CONAHS';
        if (s.includes('cas') || s.includes('arts and sciences')) return 'CAS';
        if (s.includes('cba') || s.includes('business')) return 'CBA';
        if (s.includes('cte') || s.includes('teacher education')) return 'CTE';
        if (s.includes('cthm') || s.includes('tourism') || s.includes('hospitality')) return 'CTHM';
        if (s.includes('coa') || s.includes('accountancy')) return 'COA';
        if (s.includes('cpag') || s.includes('public administration') || s.includes('governance')) return 'CPAG';
        if (s.includes('chk') || s.includes('human kinetics') || s.includes('cpe') || s.includes('physical education')) return 'CHK';
        return s.trim().toUpperCase();
    }
    window.OVPRE_normalizeDeptCode = normalizeDeptCode;

    // Demo role switcher intentionally disabled in production to prevent privilege escalation.

    function computeUserInitials(name, fallback) {
        const clean = String(name || '').trim().replace(/^(prof\.|dr\.|engr\.)\s+/i, '');
        if (!clean) return fallback || 'U';
        const parts = clean.split(/\s+/).filter(Boolean);
        if (parts.length >= 2) {
            return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        }
        return clean.slice(0, 2).toUpperCase();
    }

    function initRoleUI() {
        const user = getCurrentUser();
        const roleKey = user.role;
        const config = ROLE_PORTALS[roleKey] || ROLE_PORTALS['Super Admin'];
        const userDeptCode = normalizeDeptCode(user.department || user.college || '');

        // 1. Update Profile identity in TopBar
        const nameDisplay = document.getElementById('userNameDisplay');
        if (nameDisplay) nameDisplay.textContent = user.fullname;

        const dropdownName = document.getElementById('dropdownUserName');
        if (dropdownName) dropdownName.textContent = user.fullname;

        const dropdownRole = document.getElementById('dropdownUserRole');
        if (dropdownRole) {
            const isInstitutional = ['Super Admin', 'OVPRE Admin', 'Research Director', 'Extension Director'].includes(roleKey);
            const deptText = (!isInstitutional && userDeptCode) ? ` • ${userDeptCode}` : '';
            dropdownRole.textContent = `${config.title}${deptText}`;
        }

        const isCustomUser = Boolean(user.is_registered && !user.is_demo);
        const avatarText = isCustomUser ? computeUserInitials(user.fullname, config.avatar) : config.avatar;

        const avatarElements = document.querySelectorAll('.avatar');
        avatarElements.forEach(el => {
            if (user.photo) {
                el.innerHTML = '';
                const img = document.createElement('img');
                img.src = user.photo;
                img.alt = user.fullname || 'Profile photo';
                el.appendChild(img);
            } else {
                el.textContent = avatarText;
            }
        });

        const dropdownAvatar = document.querySelector('.profile-dropdown-avatar');
        if (dropdownAvatar) {
            if (user.photo) {
                dropdownAvatar.innerHTML = '';
                const img = document.createElement('img');
                img.src = user.photo;
                img.alt = user.fullname || 'Profile photo';
                dropdownAvatar.appendChild(img);
            } else {
                dropdownAvatar.innerHTML = '<i class="ri-user-3-fill"></i>';
            }
        }

        const navMap = {
            'dashboard.html': 'dashboard',
            'admin-documents.html': 'records',
            'research.html': 'research',
            'extension.html': 'extension',
            'admin-reports.html': 'reports',
            'admin-users.html': 'users',
            'system-activity.html': 'activity',
            'system-backup.html': 'backup',
            'announcements.html': 'announcements',
            'activities.html': 'activities',
            'admin-settings.html': 'settings'
        };
        const normalizePathSegment = (raw) => {
            const seg = String(raw || '').split('?')[0].split('#')[0].split('/').pop() || 'dashboard.html';
            const lower = seg.toLowerCase();
            return lower.endsWith('.html') ? lower : (lower + '.html');
        };
        const currentPath = normalizePathSegment(window.location.pathname);

        // Enforce module-level access on direct URL navigation (e.g., clean URLs /extension, /admin-users)
        if (currentPath === 'admin-documents.html' && !config.canAccessRecords) {
            window.location.replace('dashboard.html');
            return;
        }
        const currentPermissionKey = navMap[currentPath];
        if (currentPermissionKey && currentPermissionKey !== 'settings' && !config.nav.includes(currentPermissionKey)) {
            window.location.replace('dashboard.html');
            return;
        }

        // 2. Role Switcher removed for production Supabase Auth
        // 3. Filter Sidebar Navigation according to Role Permissions
        const sidebarNav = document.querySelector('.sidebar-nav');
        if (sidebarNav) {
            sidebarNav.querySelectorAll('a').forEach(link => {
                const href = link.getAttribute('href') || '';
                const baseHref = normalizePathSegment(href);
                const permissionKey = navMap[baseHref];

                if (permissionKey) {
                    if (config.nav.includes(permissionKey)) {
                        link.style.display = 'flex';
                    } else {
                        link.style.display = 'none';
                    }
                }
            });
        }

        // Hide System Settings link inside topbar profile dropdown for roles without settings access
        document.querySelectorAll('.profile-dropdown-menu a, .profile-menu a').forEach(link => {
            const href = (link.getAttribute('href') || '').toLowerCase();
            if (href.includes('admin-settings')) {
                link.style.display = config.canAccessSettings ? '' : 'none';
            }
        });

        // 4. Update Sidebar Footer Title
        const sidebarFooter = document.querySelector('.sidebar-footer');
        const sidebarFooterSpan = document.querySelector('.sidebar-footer span');
        if (sidebarFooter && config.division) {
            sidebarFooter.setAttribute('title', config.division);
        }
        if (sidebarFooterSpan && config.division) {
            sidebarFooterSpan.textContent = config.division;
        }

        // 5. Page-Specific Adaptations

        if (currentPath === 'dashboard.html') {
            adaptDashboardPage(config, user);
        } else if (currentPath === 'research.html') {
            adaptResearchPage(config, user);
        } else if (currentPath === 'extension.html') {
            adaptExtensionPage(config, user);
        } else if (currentPath === 'admin-settings.html') {
            adaptSettingsPage(config, user);
        } else if (currentPath === 'admin-documents.html' || currentPath.includes('documents')) {
            adaptDocumentsPage(config, user);
        } else if (currentPath === 'activities.html') {
            if (typeof window.renderActivities === 'function') window.renderActivities();
        }

        if (document.getElementById('researchFolder') || document.getElementById('extensionFolder')) {
            adaptDocumentsPage(config, user);
        }

        initTopbarOnlinePresenceUI(config, user);
    }

    function escapePresenceHtml(str) {
        return String(str || '').replace(/[&<>"']/g, s => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[s]));
    }

    function getPresenceRoleDisplay(roleStr) {
        if (roleStr === 'Research Coordinator') return 'RIUH/COORDINATOR Research';
        if (roleStr === 'Extension Coordinator') return 'Extensionist COORDINATOR';
        return roleStr || 'Portal User';
    }

    function getPresenceScopeNote(config) {
        const r = config && config.roleName ? config.roleName : '';
        if (r === 'Super Admin' || r === 'OVPRE Admin') return 'All institutional portal accounts';
        if (r === 'Research Director') return 'Research pipeline & Executive admins';
        if (r === 'Extension Director') return 'Extension pipeline & Executive admins';
        if (r === 'Research Coordinator' || r === 'COUNCIL Research') return 'Your college Research team, Director & Admins';
        if (r === 'Extension Coordinator') return 'Your college Extension team, Director & Admins';
        if (r === 'Faculty Researcher') return 'Your Research reviewers & Admins';
        if (r === 'Faculty Extensionist') return 'Your Extension reviewers & Admins';
        return 'Authorized accounts';
    }

    function initTopbarOnlinePresenceUI(config, user) {
        const topbar = document.querySelector('.topbar');
        if (!topbar || document.getElementById('ovprePresenceWrap')) return;

        const notifBell = topbar.querySelector('.topbar-icon[href*="notifications"], .topbar-icon');
        const profileWrap = topbar.querySelector('.profile-menu');

        const wrap = document.createElement('div');
        wrap.className = 'presence-wrapper';
        wrap.id = 'ovprePresenceWrap';
        wrap.innerHTML = `
            <button type="button" class="presence-trigger-btn" id="ovprePresenceBtn" aria-expanded="false" title="Active &amp; Recently Online Accounts">
                <span class="presence-status-dot"></span>
                <span id="ovprePresenceCount">1</span>
                <span class="presence-trigger-text-full">Online</span>
                <i class="ri-arrow-down-s-line" style="font-size: 0.9rem; opacity: 0.75;"></i>
            </button>
            <div class="presence-popover" id="ovprePresencePopover" role="dialog" aria-label="Online Accounts Directory">
                <div class="presence-popover-header">
                    <div>
                        <strong style="display: block; font-size: 0.88rem; color: #0f172a;">Active &amp; Online Accounts</strong>
                        <small style="font-size: 0.73rem; color: #64748b;">${escapePresenceHtml(getPresenceScopeNote(config))}</small>
                    </div>
                    <button type="button" id="ovprePresenceRefreshBtn" title="Refresh status" style="border: 1px solid #cbd5e1; background: #ffffff; color: #334155; width: 28px; height: 28px; border-radius: 7px; cursor: pointer; display: inline-grid; place-items: center;">
                        <i class="ri-refresh-line" style="font-size: 0.88rem;"></i>
                    </button>
                </div>
                <div class="presence-popover-list" id="ovprePresenceList">
                    <div style="padding: 18px; text-align: center; color: #64748b; font-size: 0.8rem;">Checking live status...</div>
                </div>
            </div>
        `;

        if (notifBell && notifBell.parentNode === topbar) {
            topbar.insertBefore(wrap, notifBell);
        } else if (profileWrap && profileWrap.parentNode === topbar) {
            topbar.insertBefore(wrap, profileWrap);
        } else {
            topbar.appendChild(wrap);
        }

        const btn = document.getElementById('ovprePresenceBtn');
        const popover = document.getElementById('ovprePresencePopover');
        const refreshBtn = document.getElementById('ovprePresenceRefreshBtn');
        const listEl = document.getElementById('ovprePresenceList');
        const countEl = document.getElementById('ovprePresenceCount');

        const togglePopover = (openState) => {
            const next = typeof openState === 'boolean' ? openState : !popover.classList.contains('is-open');
            popover.classList.toggle('is-open', next);
            btn.setAttribute('aria-expanded', next ? 'true' : 'false');
        };

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            togglePopover();
        });

        popover.addEventListener('click', (e) => e.stopPropagation());
        document.addEventListener('click', () => togglePopover(false));
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') togglePopover(false);
        });

        if (refreshBtn) {
            refreshBtn.addEventListener('click', async () => {
                if (window.OVPRE_PRESENCE && typeof window.OVPRE_PRESENCE.refreshNow === 'function') {
                    await window.OVPRE_PRESENCE.refreshNow();
                }
            });
        }

        const myId = user && user.id ? String(user.id) : '';
        const myUsername = String((user && user.username) || '').trim().toLowerCase();

        const renderPresenceList = (visibleUsers) => {
            const rows = Array.isArray(visibleUsers) ? visibleUsers : [];
            const onlineRows = rows.filter(r => r.isOnline);
            const offlineRows = rows.filter(r => !r.isOnline);
            if (countEl) countEl.textContent = String(onlineRows.length || 1);

            if (!rows.length) {
                listEl.innerHTML = '<div style="padding: 18px; text-align: center; color: #64748b; font-size: 0.8rem;">No visible accounts right now.</div>';
                return;
            }

            const renderRow = (u) => {
                const isSelf = (myId && u.id && String(u.id) === myId) || (myUsername && u.username && String(u.username).toLowerCase() === myUsername);
                const roleLabel = getPresenceRoleDisplay(u.role);
                const deptLabel = u.college && u.college !== 'Institutional' ? u.college : '';
                const seenText = window.OVPRE_PRESENCE && window.OVPRE_PRESENCE.formatLastSeen
                    ? window.OVPRE_PRESENCE.formatLastSeen(u.last_seen_at, u.isOnline)
                    : (u.isOnline ? 'Online now' : 'Offline');

                return `
                    <div class="presence-item">
                        <div style="display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1;">
                            <span class="presence-item-dot ${u.isOnline ? 'is-online' : 'is-offline'}"></span>
                            <div style="min-width: 0; flex: 1;">
                                <div style="font-size: 0.82rem; font-weight: 700; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                    ${escapePresenceHtml(u.fullname)}${isSelf ? ' <span style="font-size:0.7rem;color:#15803d;font-weight:700;">(You)</span>' : ''}
                                </div>
                                <div style="font-size: 0.72rem; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                    ${escapePresenceHtml(roleLabel)}${deptLabel ? ' · ' + escapePresenceHtml(deptLabel) : ''}
                                </div>
                            </div>
                        </div>
                        <span style="font-size: 0.7rem; font-weight: 700; white-space: nowrap; color: ${u.isOnline ? '#15803d' : '#64748b'};">
                            ${escapePresenceHtml(seenText)}
                        </span>
                    </div>
                `;
            };

            let html = '';
            if (onlineRows.length) {
                html += `<div class="presence-section-label">Online Now (${onlineRows.length})</div>`;
                html += onlineRows.map(renderRow).join('');
            }
            if (offlineRows.length) {
                html += `<div class="presence-section-label">Offline / Recently Active (${offlineRows.length})</div>`;
                html += offlineRows.slice(0, 15).map(renderRow).join('');
            }
            listEl.innerHTML = html;
        };

        const bindPresenceSubscription = () => {
            if (window.OVPRE_PRESENCE && typeof window.OVPRE_PRESENCE.subscribe === 'function') {
                if (wrap.dataset.presenceBound === '1') return true;
                wrap.dataset.presenceBound = '1';
                window.OVPRE_PRESENCE.subscribe(({ visible }) => renderPresenceList(visible));
                return true;
            }
            return false;
        };

        if (!bindPresenceSubscription()) {
            renderPresenceList([{
                id: myId,
                fullname: (user && user.fullname) || 'Current User',
                username: myUsername,
                role: config.roleName,
                college: (user && (user.college || user.department)) || '',
                isOnline: true,
                last_seen_at: new Date().toISOString()
            }]);
            window.addEventListener('ovpre-presence-ready', bindPresenceSubscription, { once: true });
        }
    }

    function adaptDashboardPage(config, user) {
        // Welcome panel title and subtitle
        const welcomePanel = document.querySelector('.welcome-panel');
        if (welcomePanel) {
            const h2 = welcomePanel.querySelector('h2');
            const p = welcomePanel.querySelector('p');
            if (h2) {
                let iconClass = 'ri-bar-chart-box-line';
                if (config.roleName.includes('Research')) iconClass = 'ri-flask-line';
                else if (config.roleName.includes('Extension')) iconClass = 'ri-community-line';
                h2.innerHTML = `<i class="${iconClass}" style="color: #15803d;"></i> ${config.portalTitle}`;
            }
            if (p) {
                p.textContent = config.subtitle;
            }

            // Check if hero action button exists or add one
            let heroActionArea = welcomePanel.querySelector('.welcome-hero-action');
            if (!heroActionArea) {
                heroActionArea = document.createElement('div');
                heroActionArea.className = 'welcome-hero-action';
                heroActionArea.style.cssText = 'margin-top: 14px; display: flex; gap: 10px; align-items: center; flex-wrap: wrap;';
                welcomePanel.appendChild(heroActionArea);
            }

            heroActionArea.innerHTML = `
                <a href="${config.primaryAction.href}" class="primary-btn" style="display: inline-flex; align-items: center; gap: 8px; background: #15803d; color: #fff; padding: 10px 18px; border-radius: 10px; font-weight: 700; text-decoration: none; box-shadow: 0 4px 12px rgba(21, 128, 61, 0.2);">
                    <i class="${config.primaryAction.icon}"></i> ${config.primaryAction.label}
                </a>
                <span style="font-size: 0.84rem; font-weight: 600; color: #475569; background: #f1f5f9; padding: 6px 14px; border-radius: 20px;">
                    Active Role: <strong style="color: #0f172a;">${config.roleName}</strong>
                </span>
            `;
        }

        // Specific customizations when viewing as Research Director, Research Coordinator, COUNCIL Research, or Faculty Researcher
        if (config.roleName === 'Research Director' || config.roleName === 'Research Coordinator' || config.roleName === 'COUNCIL Research' || config.roleName === 'Faculty Researcher') {
            let roleClass = 'role-research-director';
            if (config.roleName === 'Research Coordinator') roleClass = 'role-research-coordinator';
            else if (config.roleName === 'COUNCIL Research') roleClass = 'role-council-research';
            else if (config.roleName === 'Faculty Researcher') roleClass = 'role-faculty-researcher';

            document.documentElement.classList.add(roleClass);
            document.body.classList.add(roleClass);
            ['role-research-director', 'role-research-coordinator', 'role-council-research', 'role-faculty-researcher'].forEach(c => {
                if (c !== roleClass) {
                    document.documentElement.classList.remove(c);
                    document.body.classList.remove(c);
                }
            });
            document.documentElement.classList.remove('role-extension-director');
            document.body.classList.remove('role-extension-director');
            document.documentElement.classList.remove('role-extension-coordinator');
            document.body.classList.remove('role-extension-coordinator');
            document.documentElement.classList.remove('role-faculty-extensionist');
            document.body.classList.remove('role-faculty-extensionist');

            // 1. Hide extension initiatives, registered users, and academic records KPI cards (override .kpi-solid-card !important)
            const extCard = document.getElementById('kpiExtensionCard');
            if (extCard) extCard.style.setProperty('display', 'none', 'important');
            const usersCard = document.getElementById('kpiUsersCard');
            if (usersCard) usersCard.style.setProperty('display', 'none', 'important');
            const academicCard = document.getElementById('kpiAcademicRecordsCard');
            if (academicCard) academicCard.style.setProperty('display', 'none', 'important');

            // 2. Update Academic Records KPI card
            const recCount = document.getElementById('kpiAcademicRecordsCount');
            if (recCount && !String(recCount.textContent || '').trim()) recCount.textContent = '0';
            const recSub = document.getElementById('kpiAcademicRecordsSub');
            if (recSub) recSub.textContent = 'Research records cataloged';

            // 3. Update Primary Spotlight subtitle & badge
            const deptChartSubtitle = document.getElementById('deptChartSubtitle');
            if (deptChartSubtitle) {
                deptChartSubtitle.textContent = 'Programs are grouped under their college; institutional research submissions repeat for each listed program';
            }
            const deptBadge = document.getElementById('deptSubmissionsBadge');
            if (deptBadge) {
                if (!String(deptBadge.textContent || '').trim()) deptBadge.textContent = '0 Research Submissions';
            }

            // 4. Update Monthly Submission Trends subtitle
            const monthlySub = document.getElementById('monthlySubmissionSubtitle');
            if (monthlySub) {
                monthlySub.textContent = 'Research proposals and accomplishment reports submitted each month';
            }

            // 5. Update Submission Status Distribution subtitle & badge
            const statusSub = document.getElementById('statusDistributionSubtitle');
            if (statusSub) {
                statusSub.textContent = 'Distribution of pending, review, revision, and approved research submissions';
            }
            const statusBadge = document.getElementById('statusTrackedBadge');
            if (statusBadge) {
                if (!String(statusBadge.textContent || '').trim()) statusBadge.textContent = '0 Tracked Research Submissions';
            }



            // 7. Update Person Submissions Table Subtitle
            const personSub = document.getElementById('personTableSubtitle');
            if (personSub) {
                personSub.textContent = 'Research submissions grouped by submitter, with approved totals.';
            }

            // 8. Update Matrix Subtitle
            const matrixSub = document.getElementById('matrixSubtitle');
            if (matrixSub) {
                matrixSub.textContent = 'Granular breakdown differentiating Research Proposals, Publications, and Accomplishment Reports per college.';
            }

            // 9. Update Executive Queue Subtitle & Badge
            const queueSub = document.getElementById('queueSubtitle');
            if (queueSub) {
                if (config.roleName === 'Research Director') {
                    queueSub.textContent = 'COUNCIL-endorsed research proposals across all colleges awaiting Research Director evaluation before Executive Final Approval.';
                } else if (config.roleName === 'Research Coordinator') {
                    queueSub.textContent = 'Research proposals awaiting College Coordinator endorsement and Executive Grant Release.';
                } else if (config.roleName === 'COUNCIL Research') {
                    queueSub.textContent = 'Research proposals endorsed by College Coordinators awaiting COUNCIL Research endorsement before Research Director evaluation.';
                } else {
                    queueSub.textContent = 'Faculty research proposals undergoing institutional review, coordinator endorsement, and executive grant approval.';
                }
            }
            const queueBadge = document.getElementById('queueAwaitingBadge');
            if (queueBadge) {
                if (!String(queueBadge.textContent || '').trim()) queueBadge.textContent = 'Pending Review';
            }

            // 10. Completed project filter: remove extension option & select research
            const compFilter = document.getElementById('completedProjectTypeFilter');
            if (compFilter) {
                const extOpt = compFilter.querySelector('option[value="extension"]');
                if (extOpt) extOpt.remove();
                const allOpt = compFilter.querySelector('option[value="all"]');
                if (allOpt) allOpt.textContent = 'All Research Projects';
                compFilter.value = 'research';
            }
        } else if (config.roleName === 'Extension Director' || config.roleName === 'Extension Coordinator' || config.roleName === 'Faculty Extensionist') {
            let roleClass = 'role-extension-director';
            if (config.roleName === 'Extension Coordinator') roleClass = 'role-extension-coordinator';
            else if (config.roleName === 'Faculty Extensionist') roleClass = 'role-faculty-extensionist';

            document.documentElement.classList.add(roleClass);
            document.body.classList.add(roleClass);
            ['role-extension-director', 'role-extension-coordinator', 'role-faculty-extensionist'].forEach(c => {
                if (c !== roleClass) {
                    document.documentElement.classList.remove(c);
                    document.body.classList.remove(c);
                }
            });
            document.documentElement.classList.remove('role-research-director');
            document.body.classList.remove('role-research-director');
            document.documentElement.classList.remove('role-research-coordinator');
            document.body.classList.remove('role-research-coordinator');
            document.documentElement.classList.remove('role-faculty-researcher');
            document.body.classList.remove('role-faculty-researcher');

            // 1. Hide research proposals, registered users, and academic records KPI cards
            const resCard = document.getElementById('kpiResearchCard');
            if (resCard) resCard.style.display = 'none';
            const usersCard = document.getElementById('kpiUsersCard');
            if (usersCard) usersCard.style.display = 'none';
            const academicCard = document.getElementById('kpiAcademicRecordsCard');
            if (academicCard) academicCard.style.display = 'none';

            // 2. Update Academic Records KPI card
            const recCount = document.getElementById('kpiAcademicRecordsCount');
            if (recCount && !String(recCount.textContent || '').trim()) recCount.textContent = '0';
            const recSub = document.getElementById('kpiAcademicRecordsSub');
            if (recSub) recSub.textContent = 'Extension records cataloged';

            // 3. Update Primary Spotlight title, subtitle & badge
            const deptChartTitle = document.getElementById('deptChartTitle');
            if (deptChartTitle) {
                deptChartTitle.innerHTML = '<i class="ri-building-line" style="color: #0d9488; font-size: 1.45rem;"></i> Extension Analytics by College and Program';
            }
            const deptChartSubtitle = document.getElementById('deptChartSubtitle');
            if (deptChartSubtitle) {
                deptChartSubtitle.textContent = 'Programs are grouped under their college; institutional extension submissions repeat for each listed program';
            }
            const deptBadge = document.getElementById('deptSubmissionsBadge');
            if (deptBadge) {
                if (!String(deptBadge.textContent || '').trim()) deptBadge.textContent = '0 Extension Submissions';
            }

            // 4. Update Monthly Submission Trends subtitle
            const monthlySub = document.getElementById('monthlySubmissionSubtitle');
            if (monthlySub) {
                monthlySub.textContent = 'Extension programs and accomplishment reports submitted each month';
            }

            // 5. Update Submission Status Distribution subtitle & badge
            const statusSub = document.getElementById('statusDistributionSubtitle');
            if (statusSub) {
                statusSub.textContent = 'Distribution of pending, review, revision, and approved extension submissions';
            }
            const statusBadge = document.getElementById('statusTrackedBadge');
            if (statusBadge) {
                if (!String(statusBadge.textContent || '').trim()) statusBadge.textContent = '0 Tracked Extension Submissions';
            }



            // 7. Update Person Submissions Table Subtitle
            const personSub = document.getElementById('personTableSubtitle');
            if (personSub) {
                personSub.textContent = 'Extension submissions grouped by submitter, with approved totals.';
            }

            // 8. Update Matrix Subtitle
            const matrixSub = document.getElementById('matrixSubtitle');
            if (matrixSub) {
                matrixSub.textContent = 'Granular breakdown differentiating Extension Proposals and Accomplishment Reports per college.';
            }

            // 9. Update Executive Queue Subtitle & Badge
            const queueSub = document.getElementById('queueSubtitle');
            if (queueSub) {
                if (config.roleName === 'Extension Director') {
                    queueSub.textContent = 'Extension proposals endorsed by College Coordinators and Extension Director awaiting Final Executive Grant Release & Activation.';
                } else if (config.roleName === 'Extension Coordinator') {
                    queueSub.textContent = 'Extension proposals awaiting College Coordinator endorsement and Executive Grant Release.';
                } else {
                    queueSub.textContent = 'Faculty community extension proposals undergoing college screening and executive grant approval.';
                }
            }
            const queueBadge = document.getElementById('queueAwaitingBadge');
            if (queueBadge) {
                if (!String(queueBadge.textContent || '').trim()) queueBadge.textContent = 'Pending Review';
            }

            // 10. Completed project filter: remove research option & select extension
            const compFilter = document.getElementById('completedProjectTypeFilter');
            if (compFilter) {
                const resOpt = compFilter.querySelector('option[value="research"]');
                if (resOpt) resOpt.remove();
                const allOpt = compFilter.querySelector('option[value="all"]');
                if (allOpt) allOpt.textContent = 'All Extension Projects';
                compFilter.value = 'extension';
            }
        } else {
            document.documentElement.classList.remove('role-research-director');
            document.body.classList.remove('role-research-director');
            document.documentElement.classList.remove('role-research-coordinator');
            document.body.classList.remove('role-research-coordinator');
            document.documentElement.classList.remove('role-council-research');
            document.body.classList.remove('role-council-research');
            document.documentElement.classList.remove('role-faculty-researcher');
            document.body.classList.remove('role-faculty-researcher');
            document.documentElement.classList.remove('role-extension-director');
            document.body.classList.remove('role-extension-director');
            document.documentElement.classList.remove('role-extension-coordinator');
            document.body.classList.remove('role-extension-coordinator');
            document.documentElement.classList.remove('role-faculty-extensionist');
            document.body.classList.remove('role-faculty-extensionist');

            const monthlyBadge = document.getElementById('monthlySubmissionTotalBadge');
            if (monthlyBadge) {
                monthlyBadge.innerHTML = '<i class="ri-bar-chart-box-line" style="color: #16a34a;"></i> 203 Total Submissions';
            }
            const kpiRes = document.getElementById('kpiResearchProposals');
            if (kpiRes) kpiRes.style.display = '';
            const kpiExt = document.getElementById('kpiExtensionPrograms');
            if (kpiExt) kpiExt.style.display = '';
            const kpiAcc = document.getElementById('kpiAccomplishmentCount');
            if (kpiAcc) kpiAcc.textContent = '45';
            const usersCard = document.getElementById('kpiUsersCard');
            if (usersCard) {
                if (config.roleName === 'Super Admin') usersCard.style.removeProperty('display');
                else usersCard.style.setProperty('display', 'none', 'important');
            }
            const academicCard = document.getElementById('kpiAcademicRecordsCard');
            if (academicCard) {
                if (config.roleName === 'Super Admin') academicCard.style.removeProperty('display');
                else academicCard.style.setProperty('display', 'none', 'important');
            }
        }
    }

    function adaptResearchPage(config, user) {
        const headerEl = document.querySelector('.module-header') || document.querySelector('.welcome-panel');
        const deptBadge = normalizeDeptCode((user && (user.department || user.college)) || '');
        if (headerEl) {
            const h2 = headerEl.querySelector('h2');
            const sub = headerEl.querySelector('span, p');

            if (config.roleName === 'Faculty Researcher') {
                const badgeLabel = deptBadge ? `${deptBadge} Proponent View` : 'Proponent View';
                if (h2) h2.innerHTML = `Research Management <span style="font-size: 0.82rem; font-weight: 600; color: #2563eb; background: #eff6ff; padding: 2px 10px; border-radius: 12px; margin-left: 8px;">${badgeLabel}</span>`;
                if (sub) sub.innerHTML = `Academic Pipeline: Submit Proposal &rarr; ${deptBadge || 'College'} Coordinator Screening &rarr; Director Evaluation &rarr; Executive Approval`;
            } else if (config.roleName === 'Research Coordinator') {
                const badgeLabel = deptBadge ? `${deptBadge} Coordinator Screening` : 'Coordinator Screening';
                if (h2) h2.innerHTML = `Research Management <span style="font-size: 0.82rem; font-weight: 600; color: #15803d; background: #f0fdf4; padding: 2px 10px; border-radius: 12px; margin-left: 8px;">${badgeLabel}</span>`;
                if (sub) sub.textContent = `Stage 1 (${deptBadge || 'Department'} Exclusive): Screen proposals submitted by ${deptBadge || 'your college'} faculty, endorse to COUNCIL Research, or return for revision.`;
            } else if (config.roleName === 'COUNCIL Research') {
                const badgeLabel = deptBadge ? `${deptBadge} COUNCIL Review` : 'COUNCIL Review';
                if (h2) h2.innerHTML = `Research Management <span style="font-size: 0.82rem; font-weight: 600; color: #0f766e; background: #f0fdfa; padding: 2px 10px; border-radius: 12px; margin-left: 8px;">${badgeLabel}</span>`;
                if (sub) sub.textContent = `Stage 2 (${deptBadge || 'Department'} COUNCIL): Review Coordinator-endorsed research proposals, endorse to Research Director, or decline.`;
            } else if (config.roleName === 'Research Director') {
                if (h2) h2.innerHTML = `Research Management <span style="font-size: 0.82rem; font-weight: 600; color: #1d4ed8; background: #eff6ff; padding: 2px 10px; border-radius: 12px; margin-left: 8px;">Director Review &amp; Approval</span>`;
                if (sub) sub.textContent = `Stage 3 (Research Division): Evaluate COUNCIL-endorsed research proposals across all colleges, enter evaluation rating and grant allocation, and endorse for Executive Final Approval.`;
            } else if (config.roleName === 'Super Admin' || config.roleName === 'OVPRE Admin') {
                if (h2) h2.innerHTML = `Research Management <span style="font-size: 0.82rem; font-weight: 600; color: #7e22ce; background: #faf5ff; padding: 2px 10px; border-radius: 12px; margin-left: 8px;">Executive Oversight</span>`;
                if (sub) sub.innerHTML = `Academic Pipeline: Faculty Researcher &rarr; College Coordinator &rarr; Research Director &rarr; Executive Final Approval`;
            }
        }
    }

    function adaptExtensionPage(config, user) {
        const headerEl = document.querySelector('.module-header') || document.querySelector('.welcome-panel');
        const deptBadge = normalizeDeptCode((user && (user.department || user.college)) || '');
        if (headerEl) {
            const h2 = headerEl.querySelector('h2');
            const sub = headerEl.querySelector('span, p');

            if (config.roleName === 'Faculty Extensionist') {
                const badgeLabel = deptBadge ? `${deptBadge} Practitioner View` : 'Practitioner View';
                if (h2) h2.innerHTML = `Extension Projects &amp; Workflow <span style="font-size: 0.82rem; font-weight: 600; color: #16a34a; background: #f0fdf4; padding: 2px 10px; border-radius: 12px; margin-left: 8px;">${badgeLabel}</span>`;
                if (sub) sub.innerHTML = `Academic Pipeline: Submit Proposal &rarr; ${deptBadge || 'College'} Coordinator Screening &rarr; Director Evaluation &rarr; Executive Approval`;
            } else if (config.roleName === 'Extension Coordinator') {
                const badgeLabel = deptBadge ? `${deptBadge} Coordinator Screening` : 'Coordinator Screening';
                if (h2) h2.innerHTML = `Extension Projects &amp; Workflow <span style="font-size: 0.82rem; font-weight: 600; color: #d97706; background: #fffbeb; padding: 2px 10px; border-radius: 12px; margin-left: 8px;">${badgeLabel}</span>`;
                if (sub) sub.textContent = `Stage 1 (${deptBadge || 'Department'} Exclusive): Screen community proposals submitted by ${deptBadge || 'your college'} faculty and endorse to Extension Director.`;
            } else if (config.roleName === 'Extension Director') {
                if (h2) h2.innerHTML = `Extension Projects &amp; Workflow <span style="font-size: 0.82rem; font-weight: 600; color: #0d9488; background: #f0fdfa; padding: 2px 10px; border-radius: 12px; margin-left: 8px;">Director Evaluation</span>`;
                if (sub) sub.textContent = `Stage 2: Evaluate Coordinator-endorsed extension initiatives across all colleges, assign rating and approved funding allocation, and endorse to Executive VP.`;
            } else if (config.roleName === 'Super Admin' || config.roleName === 'OVPRE Admin') {
                if (h2) h2.innerHTML = `Extension Projects &amp; Workflow <span style="font-size: 0.82rem; font-weight: 600; color: #7e22ce; background: #faf5ff; padding: 2px 10px; border-radius: 12px; margin-left: 8px;">Executive Oversight</span>`;
                if (sub) sub.innerHTML = `Academic Pipeline: Faculty Extensionist &rarr; College Coordinator &rarr; Extension Director &rarr; Executive Final Approval`;
            }
        }
    }
    function adaptSettingsPage(config, user) {
        if (!config.canAccessSettings) {
            const contentArea = document.querySelector('.content-area');
            if (contentArea) {
                contentArea.innerHTML = `
                    <div style="max-width: 650px; margin: 40px auto; padding: 32px 28px; background: #ffffff; border-radius: 16px; border: 1.5px solid #fecaca; box-shadow: 0 10px 30px rgba(0,0,0,0.06); text-align: center;">
                        <div style="width: 56px; height: 56px; border-radius: 50%; background: #fee2e2; color: #dc2626; display: inline-grid; place-items: center; font-size: 1.7rem; margin-bottom: 16px;">
                            <i class="ri-shield-keyhole-line"></i>
                        </div>
                        <h2 style="font-size: 1.35rem; font-weight: 800; color: #0f172a; margin: 0 0 8px;">Executive Administration Required</h2>
                        <p style="font-size: 0.92rem; color: #64748b; line-height: 1.5; margin: 0 0 24px;">
                            The System Configuration and Security module is reserved for <strong>Super Administrators</strong> and <strong>OVPRE Admin Officers</strong>. You are currently viewing as <strong>${config.roleName}</strong>.
                        </p>
                        <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
                            <a href="dashboard.html" style="display: inline-flex; align-items: center; gap: 6px; padding: 10px 20px; border-radius: 10px; background: #15803d; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 0.9rem;">
                                <i class="ri-arrow-left-line"></i> Return to Dashboard
                            </a>
                        </div>
                    </div>
                `;
            }
        }
    }

    function adaptDocumentsPage(config, user) {
        const isResearchDir = (config.roleName === 'Research Director' || config.roleName === 'Research Coordinator' || config.roleName === 'COUNCIL Research');
        const isExtensionDir = (config.roleName === 'Extension Director' || config.roleName === 'Extension Coordinator');

        const researchFolder = document.getElementById('researchFolder');
        const extensionFolder = document.getElementById('extensionFolder');
        const sfSubtitle = document.getElementById('submissionFoldersSubtitle');
        const foldersContainer = document.querySelector('.submission-folders');

        if (isResearchDir) {
            // Research Director: remove Extension Project Submissions
            if (extensionFolder) extensionFolder.style.display = 'none';
            if (researchFolder) researchFolder.style.display = '';
            if (sfSubtitle) {
                const isArchived = (typeof currentTab !== 'undefined' && currentTab === 'archived');
                sfSubtitle.textContent = isArchived ? 'Archived research and activity submissions' : 'Research and activity submissions';
            }
            if (foldersContainer) foldersContainer.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
        } else if (isExtensionDir) {
            // Extension Director: remove Research Management Submissions
            if (researchFolder) researchFolder.style.display = 'none';
            if (extensionFolder) extensionFolder.style.display = '';
            if (sfSubtitle) {
                const isArchived = (typeof currentTab !== 'undefined' && currentTab === 'archived');
                sfSubtitle.textContent = isArchived ? 'Archived extension and activity submissions' : 'Extension and activity submissions';
            }
            if (foldersContainer) foldersContainer.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
        } else {
            if (researchFolder) researchFolder.style.display = '';
            if (extensionFolder) extensionFolder.style.display = '';
            if (sfSubtitle) {
                const isArchived = (typeof currentTab !== 'undefined' && currentTab === 'archived');
                sfSubtitle.textContent = isArchived ? 'Archived research, extension, and activity submissions' : 'Research, extension, and activity submissions';
            }
            if (foldersContainer) foldersContainer.style.gridTemplateColumns = '';
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initRoleUI);
    } else {
        initRoleUI();
    }
})();
