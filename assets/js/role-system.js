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
            subtitle: 'Institutional research evaluation, policy enforcement, review of RIUH faculty proposals, and grant recommendations.',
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
            title: 'RIUH/COUNCIL Research',
            roleName: 'Research Coordinator',
            portalTitle: 'RIUH/COUNCIL Research Portal',
            subtitle: 'Evaluate and endorse research proposals, submit institutional research documents & proposals, and monitor college progress.',
            division: 'RIUH/COUNCIL Research',
            avatar: 'RR',
            nav: ['dashboard', 'records', 'research', 'reports', 'announcements', 'activities'],
            primaryAction: { label: 'Evaluate & Submit Research', href: 'research.html', icon: 'ri-check-double-line' },
            canAccessSettings: false,
            canAccessRecords: true,
            canReviewResearch: true,
            canReviewExtension: false
        },
        'Extension Coordinator': {
            title: 'RIUH/COUNCIL Extension',
            roleName: 'Extension Coordinator',
            portalTitle: 'RIUH/COUNCIL Extension Portal',
            subtitle: 'Evaluate and endorse extension proposals, submit community extension documents & proposals, and monitor college progress.',
            division: 'RIUH/COUNCIL Extension',
            avatar: 'RE',
            nav: ['dashboard', 'records', 'extension', 'reports', 'announcements', 'activities'],
            primaryAction: { label: 'Evaluate & Submit Extension', href: 'extension.html', icon: 'ri-check-double-line' },
            canAccessSettings: false,
            canAccessRecords: true,
            canReviewResearch: false,
            canReviewExtension: true
        },
        'Faculty Researcher': {
            title: 'Faculty Researcher (RIUH)',
            roleName: 'Faculty Researcher',
            portalTitle: 'RIUH Faculty Researcher Portal',
            subtitle: 'Submit research proposals, report milestones, monitor screening, and track grant status.',
            division: 'RIUH Faculty Research Proponent',
            avatar: 'FR',
            nav: ['dashboard', 'research', 'announcements', 'activities'],
            primaryAction: { label: 'Submit Research Proposal', href: 'research.html?action=new', icon: 'ri-add-circle-line' },
            canAccessSettings: false,
            canAccessRecords: false,
            canReviewResearch: false,
            canReviewExtension: false
        },
        'Faculty Extensionist': {
            title: 'Faculty Extensionist (RIUH)',
            roleName: 'Faculty Extensionist',
            portalTitle: 'RIUH Faculty Extensionist Portal',
            subtitle: 'Submit extension proposals, community milestones, liquidation, and impact documentation.',
            division: 'RIUH Faculty Extension Practitioner',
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
        if (lower.includes('riuh/council') && lower.includes('research')) return 'Research Coordinator';
        if (lower.includes('riuh/council') && lower.includes('extension')) return 'Extension Coordinator';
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
            const raw = localStorage.getItem('irecord_user') || sessionStorage.getItem('irecord_user');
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
                localStorage.setItem('irecord_user', JSON.stringify(parsed));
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
        localStorage.setItem('irecord_user', JSON.stringify(defaultUser));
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
        if (s.includes('cpag') || s.includes('public administration') || s.includes('governance') || s.includes('coa') || s.includes('accountancy')) return 'CPAG';
        if (s.includes('chk') || s.includes('human kinetics') || s.includes('cpe') || s.includes('physical education')) return 'CPE';
        return s.trim().toUpperCase();
    }
    window.OVPRE_normalizeDeptCode = normalizeDeptCode;

    const DEPARTMENT_COORDINATOR_ACCOUNTS = [
        // Research Coordinators by Department
        { id: 'rc_ccst', username: 'rc_ccst', fullname: 'Prof. Engr. Mark Santos', role: 'Research Coordinator', email: 'rc.ccst@plsp.edu.ph', department: 'College of Computer Studies and Technology (CCST)', college: 'CCST', status: 'Active', is_registered: true },
        { id: 'rc_coe', username: 'rc_coe', fullname: 'Engr. Paolo Mendoza', role: 'Research Coordinator', email: 'rc.coe@plsp.edu.ph', department: 'College of Engineering (COE)', college: 'COE', status: 'Active', is_registered: true },
        { id: 'rc_conahs', username: 'rc_conahs', fullname: 'Prof. Lorna De Guzman', role: 'Research Coordinator', email: 'rc.conahs@plsp.edu.ph', department: 'College of Nursing and Allied Health Sciences (CONAHS)', college: 'CONAHS', status: 'Active', is_registered: true },
        { id: 'rc_cba', username: 'rc_cba', fullname: 'Prof. Noel Villanueva', role: 'Research Coordinator', email: 'rc.cba@plsp.edu.ph', department: 'College of Business Administration (CBA)', college: 'CBA', status: 'Active', is_registered: true },
        { id: 'rc_cas', username: 'rc_cas', fullname: 'Dr. Clara Soriano', role: 'Research Coordinator', email: 'rc.cas@plsp.edu.ph', department: 'College of Arts and Sciences (CAS)', college: 'CAS', status: 'Active', is_registered: true },
        { id: 'rc_cte', username: 'rc_cte', fullname: 'Prof. Evelyn Salazar', role: 'Research Coordinator', email: 'rc.cte@plsp.edu.ph', department: 'College of Teacher Education (CTE)', college: 'CTE', status: 'Active', is_registered: true },
        { id: 'rc_cthm', username: 'rc_cthm', fullname: 'Prof. Marco Reyes', role: 'Research Coordinator', email: 'rc.cthm@plsp.edu.ph', department: 'College of Tourism and Hospitality Management (CTHM)', college: 'CTHM', status: 'Active', is_registered: true },
        { id: 'rc_cpag', username: 'rc_cpag', fullname: 'Prof. Diana Lim', role: 'Research Coordinator', email: 'rc.cpag@plsp.edu.ph', department: 'College of Public Administration and Governance (CPAG)', college: 'CPAG', status: 'Active', is_registered: true },
        { id: 'rc_chk', username: 'rc_chk', fullname: 'Prof. Rico Fernandez', role: 'Research Coordinator', email: 'rc.chk@plsp.edu.ph', department: 'College of Physical Education (CPE)', college: 'CPE', status: 'Active', is_registered: true },

        // Extension Coordinators by Department
        { id: 'ec_ccst', username: 'ec_ccst', fullname: 'Prof. Kevin Navarro', role: 'Extension Coordinator', email: 'ec.ccst@plsp.edu.ph', department: 'College of Computer Studies and Technology (CCST)', college: 'CCST', status: 'Active', is_registered: true },
        { id: 'ec_coe', username: 'ec_coe', fullname: 'Engr. Dennis Ramos', role: 'Extension Coordinator', email: 'ec.coe@plsp.edu.ph', department: 'College of Engineering (COE)', college: 'COE', status: 'Active', is_registered: true },
        { id: 'ec_conahs', username: 'ec_conahs', fullname: 'Prof. Grace Aquino', role: 'Extension Coordinator', email: 'ec.conahs@plsp.edu.ph', department: 'College of Nursing and Allied Health Sciences (CONAHS)', college: 'CONAHS', status: 'Active', is_registered: true },
        { id: 'ec_cba', username: 'ec_cba', fullname: 'Prof. Elena Cruz', role: 'Extension Coordinator', email: 'ec.cba@plsp.edu.ph', department: 'College of Business Administration (CBA)', college: 'CBA', status: 'Active', is_registered: true },
        { id: 'ec_cas', username: 'ec_cas', fullname: 'Prof. Teresa Bautista', role: 'Extension Coordinator', email: 'ec.cas@plsp.edu.ph', department: 'College of Arts and Sciences (CAS)', college: 'CAS', status: 'Active', is_registered: true },
        { id: 'ec_cte', username: 'ec_cte', fullname: 'Prof. Alma Mercado', role: 'Extension Coordinator', email: 'ec.cte@plsp.edu.ph', department: 'College of Teacher Education (CTE)', college: 'CTE', status: 'Active', is_registered: true },
        { id: 'ec_cthm', username: 'ec_cthm', fullname: 'Prof. Sheila Dizon', role: 'Extension Coordinator', email: 'ec.cthm@plsp.edu.ph', department: 'College of Tourism and Hospitality Management (CTHM)', college: 'CTHM', status: 'Active', is_registered: true },
        { id: 'ec_cpag', username: 'ec_cpag', fullname: 'Prof. Carlo Tan', role: 'Extension Coordinator', email: 'ec.cpag@plsp.edu.ph', department: 'College of Public Administration and Governance (CPAG)', college: 'CPAG', status: 'Active', is_registered: true },
        { id: 'ec_chk', username: 'ec_chk', fullname: 'Prof. Allan Castillo', role: 'Extension Coordinator', email: 'ec.chk@plsp.edu.ph', department: 'College of Physical Education (CPE)', college: 'CPE', status: 'Active', is_registered: true }
    ];

    const ZYRUS_DEFAULT_ACCOUNT = {
        id: 'usr_zyrus',
        username: 'zyrus',
        fullname: 'Zyrus',
        role: 'Faculty Researcher',
        email: 'zyrus@plsp.edu.ph',
        department: 'College of Computer Studies and Technology (CCST)',
        college: 'CCST',
        status: 'Active',
        is_registered: true,
        is_demo: false,
        logged_in: true
    };

    function ensureZyrusInRegisteredUsers() {
        try {
            let list = JSON.parse(localStorage.getItem('irecord_registered_users') || '[]');
            if (!Array.isArray(list)) list = [];
            let changed = false;

            const hasZyrus = list.some(u =>
                (u.username && String(u.username).toLowerCase().includes('zyrus')) ||
                (u.fullname && String(u.fullname).toLowerCase().includes('zyrus'))
            );
            if (!hasZyrus) {
                list.push({ ...ZYRUS_DEFAULT_ACCOUNT });
                changed = true;
            }

            DEPARTMENT_COORDINATOR_ACCOUNTS.forEach(coordAcc => {
                const exists = list.some(u => u && u.username && String(u.username).toLowerCase() === coordAcc.username.toLowerCase());
                if (!exists) {
                    list.push({ ...coordAcc });
                    changed = true;
                }
            });

            if (changed) {
                localStorage.setItem('irecord_registered_users', JSON.stringify(list));
            }
            return list;
        } catch (e) {
            return [{ ...ZYRUS_DEFAULT_ACCOUNT }, ...DEPARTMENT_COORDINATOR_ACCOUNTS];
        }
    }

    function getCustomFacultyAccounts() {
        const list = ensureZyrusInRegisteredUsers();
        const defaultUsernames = [
            'admin', 'aramos_rd', 'mgomez_ed', 'msantos_ccst', 'ecruz_cba', 'jdelacruz', 'mbautista', 'lbautista',
            ...DEPARTMENT_COORDINATOR_ACCOUNTS.map(a => a.username.toLowerCase())
        ];
        return list.filter(u => {
            if (!u || !u.username) return false;
            const uname = String(u.username).toLowerCase();
            if (defaultUsernames.includes(uname)) return false;
            const r = normalizeRole(u.role || 'Faculty Researcher');
            return r === 'Faculty Researcher' || r === 'Faculty Extensionist';
        });
    }

    function getDepartmentCoordinators(targetRole) {
        const list = ensureZyrusInRegisteredUsers();
        return list.filter(u => u && normalizeRole(u.role || '') === targetRole && normalizeDeptCode(u.department || u.college));
    }

    window.switchAccount = function (identifier) {
        const list = ensureZyrusInRegisteredUsers();
        const key = String(identifier || '').toLowerCase();
        const target = list.find(u =>
            String(u.id).toLowerCase() === key ||
            (u.username && String(u.username).toLowerCase() === key) ||
            (u.fullname && String(u.fullname).toLowerCase().includes(key))
        ) || DEPARTMENT_COORDINATOR_ACCOUNTS.find(u => u.username.toLowerCase() === key) || ZYRUS_DEFAULT_ACCOUNT;

        const normalized = normalizeRole(target.role || 'Faculty Researcher');
        const nextUser = {
            id: target.id || ('usr_' + (target.username || 'zyrus').toLowerCase()),
            username: target.username || 'zyrus',
            fullname: target.fullname || 'Zyrus',
            role: normalized,
            email: target.email || 'zyrus@plsp.edu.ph',
            phone: target.phone || '',
            birthday: target.birthday || '',
            gender: target.gender || '',
            photo: target.photo || '',
            department: target.department || target.college || ROLE_DEMO_DEPARTMENTS[normalized] || '',
            college: normalizeDeptCode(target.department || target.college || ''),
            is_registered: true,
            is_demo: false,
            logged_in: true
        };

        sessionStorage.setItem('irecord_user', JSON.stringify(nextUser));
        localStorage.setItem('irecord_user', JSON.stringify(nextUser));

        const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';
        const roleConf = ROLE_PORTALS[normalized] || ROLE_PORTALS['Faculty Researcher'];
        if (currentPage === 'admin-settings.html' && !roleConf.canAccessSettings) {
            window.location.href = 'dashboard.html';
            return;
        }
        if (currentPage === 'admin-documents.html' && !roleConf.canAccessRecords) {
            window.location.href = 'dashboard.html';
            return;
        }
        window.location.reload();
    };

    window.switchRole = function (targetRole) {
        const normalized = normalizeRole(targetRole);
        const currentUser = getCurrentUser();
        currentUser.id = 'demo_' + normalized.toLowerCase().replace(/\s+/g, '_');
        currentUser.username = normalized.toLowerCase().replace(/\s+/g, '_');
        currentUser.email = normalized.toLowerCase().replace(/\s+/g, '.') + '@plsp.edu.ph';
        currentUser.role = normalized;
        currentUser.fullname = ROLE_DEMO_NAMES[normalized] || (normalized + ' User');
        currentUser.department = ROLE_DEMO_DEPARTMENTS[normalized] !== undefined
            ? ROLE_DEMO_DEPARTMENTS[normalized]
            : '';
        currentUser.college = normalizeDeptCode(currentUser.department);
        currentUser.is_demo = true;
        currentUser.is_registered = false;
        delete currentUser.photo;

        sessionStorage.setItem('irecord_user', JSON.stringify(currentUser));
        localStorage.setItem('irecord_user', JSON.stringify(currentUser));

        // Re-route appropriately if page is restricted
        const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';
        const roleConf = ROLE_PORTALS[normalized];

        if (currentPage === 'admin-settings.html' && !roleConf.canAccessSettings) {
            window.location.href = 'dashboard.html';
            return;
        }
        if (currentPage === 'admin-documents.html' && !roleConf.canAccessRecords) {
            window.location.href = 'dashboard.html';
            return;
        }

        window.location.reload();
    };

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
        ensureZyrusInRegisteredUsers();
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

        // 2. Custom Role & Department Account Switcher inside Profile Dropdown
        const profileDropdown = document.getElementById('profileDropdown');
        if (profileDropdown && !document.getElementById('roleSwitcherBox')) {
            const switcherBox = document.createElement('div');
            switcherBox.id = 'roleSwitcherBox';
            switcherBox.style.cssText = 'padding: 10px 12px; background: #f8fafc; border-top: 1px solid #f1f5f9; border-bottom: 1px solid #f1f5f9; margin: 4px 0; max-height: 350px; overflow-y: auto;';

            let switcherHTML = `
                <div style="font-size: 0.68rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 5px; display: flex; align-items: center; justify-content: space-between;">
                    <span>Executive &amp; Directors</span>
                    <i class="ri-shield-star-line"></i>
                </div>
                <div style="display: flex; flex-direction: column; gap: 2px;">
            `;

            const execRoles = [
                { role: 'Super Admin', label: 'Super Administrator', icon: 'ri-shield-star-line', color: '#15803d' },
                { role: 'Research Director', label: 'Research Director', icon: 'ri-flask-line', color: '#0284c7' },
                { role: 'Extension Director', label: 'Extension Director', icon: 'ri-community-line', color: '#0d9488' }
            ];

            execRoles.forEach(r => {
                const isActive = (!isCustomUser && r.role === roleKey);
                switcherHTML += `
                    <button type="button" onclick="window.switchRole('${r.role}')" style="display: flex; align-items: center; justify-content: space-between; padding: 5px 8px; border-radius: 6px; border: none; background: ${isActive ? '#dcfce7' : 'transparent'}; color: ${isActive ? '#15803d' : '#334155'}; font-size: 0.78rem; font-weight: ${isActive ? '700' : '500'}; cursor: pointer; text-align: left;">
                        <span style="display: flex; align-items: center; gap: 6px;">
                            <i class="${r.icon}" style="color: ${r.color};"></i> ${r.label}
                        </span>
                        ${isActive ? '<i class="ri-check-line" style="font-weight: 800; color: #15803d;"></i>' : ''}
                    </button>
                `;
            });

            // Faculty Accounts Section (Zyrus + Demo Faculty + Custom Registered Faculty)
            switcherHTML += `
                <div style="font-size: 0.68rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; margin: 7px 0 3px; padding-top: 6px; border-top: 1px dashed #e2e8f0; display: flex; align-items: center; justify-content: space-between;">
                    <span>RIUH Accounts (Faculty Researchers &amp; Extensionists)</span>
                    <i class="ri-user-star-line"></i>
                </div>
            `;

            const customFaculty = getCustomFacultyAccounts();
            customFaculty.forEach(acc => {
                const isAccActive = isCustomUser && (
                    (user.id && acc.id && String(user.id) === String(acc.id)) ||
                    (user.username && acc.username && String(user.username).toLowerCase() === String(acc.username).toLowerCase())
                );
                const accRole = normalizeRole(acc.role || 'Faculty Researcher');
                const shortRole = accRole === 'Faculty Extensionist' ? 'Extensionist' : 'Researcher';
                const deptBadge = normalizeDeptCode(acc.department || acc.college || 'CCST') || 'CCST';
                const safeKey = String(acc.username || acc.id).replace(/'/g, "\\'");
                switcherHTML += `
                    <button type="button" onclick="window.switchAccount('${safeKey}')" style="display: flex; align-items: center; justify-content: space-between; padding: 5px 8px; border-radius: 6px; border: none; background: ${isAccActive ? '#dcfce7' : 'transparent'}; color: ${isAccActive ? '#15803d' : '#334155'}; font-size: 0.78rem; font-weight: ${isAccActive ? '700' : '600'}; cursor: pointer; text-align: left;">
                        <span style="display: flex; align-items: center; gap: 6px; min-width: 0;">
                            <i class="ri-user-follow-line" style="color: #2563eb; flex-shrink: 0;"></i>
                            <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${acc.fullname} <small style="color: #1d4ed8; background: #eff6ff; padding: 1px 5px; border-radius: 4px; font-weight: 700; font-size: 0.68rem;">${deptBadge} • ${shortRole}</small></span>
                        </span>
                        ${isAccActive ? '<i class="ri-check-line" style="font-weight: 800; color: #15803d; flex-shrink: 0;"></i>' : ''}
                    </button>
                `;
            });

            // Built-in Demo Faculty options
            const demoFaculty = [
                { role: 'Faculty Researcher', label: 'Prof. Juan Dela Cruz', badge: 'CCST • Researcher', icon: 'ri-file-text-line', color: '#2563eb' },
                { role: 'Faculty Extensionist', label: 'Prof. Maria Bautista', badge: 'CONAHS • Extensionist', icon: 'ri-team-line', color: '#16a34a' }
            ];
            demoFaculty.forEach(df => {
                const isActive = (!isCustomUser && df.role === roleKey);
                switcherHTML += `
                    <button type="button" onclick="window.switchRole('${df.role}')" style="display: flex; align-items: center; justify-content: space-between; padding: 5px 8px; border-radius: 6px; border: none; background: ${isActive ? '#dcfce7' : 'transparent'}; color: ${isActive ? '#15803d' : '#334155'}; font-size: 0.78rem; font-weight: ${isActive ? '700' : '500'}; cursor: pointer; text-align: left;">
                        <span style="display: flex; align-items: center; gap: 6px; min-width: 0;">
                            <i class="${df.icon}" style="color: ${df.color}; flex-shrink: 0;"></i>
                            <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${df.label} <small style="color: #64748b; font-size: 0.68rem;">(${df.badge})</small></span>
                        </span>
                        ${isActive ? '<i class="ri-check-line" style="font-weight: 800; color: #15803d; flex-shrink: 0;"></i>' : ''}
                    </button>
                `;
            });

            // Research Coordinators by Department
            switcherHTML += `
                <div style="font-size: 0.68rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; margin: 7px 0 3px; padding-top: 6px; border-top: 1px dashed #e2e8f0; display: flex; align-items: center; justify-content: space-between;">
                    <span>Research Coordinators (By Dept)</span>
                    <i class="ri-user-settings-line"></i>
                </div>
            `;
            const resCoords = getDepartmentCoordinators('Research Coordinator');
            resCoords.forEach(rc => {
                const deptBadge = normalizeDeptCode(rc.department || rc.college);
                const isRcActive = (roleKey === 'Research Coordinator' && userDeptCode === deptBadge && String(user.username || '').toLowerCase() === String(rc.username || '').toLowerCase());
                const safeKey = String(rc.username || rc.id).replace(/'/g, "\\'");
                switcherHTML += `
                    <button type="button" onclick="window.switchAccount('${safeKey}')" style="display: flex; align-items: center; justify-content: space-between; padding: 5px 8px; border-radius: 6px; border: none; background: ${isRcActive ? '#dcfce7' : 'transparent'}; color: ${isRcActive ? '#15803d' : '#334155'}; font-size: 0.77rem; font-weight: ${isRcActive ? '700' : '500'}; cursor: pointer; text-align: left;">
                        <span style="display: flex; align-items: center; gap: 6px; min-width: 0;">
                            <i class="ri-user-settings-line" style="color: #7c3aed; flex-shrink: 0;"></i>
                            <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"><strong style="color: #6d28d9;">[${deptBadge}]</strong> ${rc.fullname}</span>
                        </span>
                        ${isRcActive ? '<i class="ri-check-line" style="font-weight: 800; color: #15803d; flex-shrink: 0;"></i>' : ''}
                    </button>
                `;
            });

            // Extension Coordinators by Department
            switcherHTML += `
                <div style="font-size: 0.68rem; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; margin: 7px 0 3px; padding-top: 6px; border-top: 1px dashed #e2e8f0; display: flex; align-items: center; justify-content: space-between;">
                    <span>Extension Coordinators (By Dept)</span>
                    <i class="ri-user-shared-line"></i>
                </div>
            `;
            const extCoords = getDepartmentCoordinators('Extension Coordinator');
            extCoords.forEach(ec => {
                const deptBadge = normalizeDeptCode(ec.department || ec.college);
                const isEcActive = (roleKey === 'Extension Coordinator' && userDeptCode === deptBadge && String(user.username || '').toLowerCase() === String(ec.username || '').toLowerCase());
                const safeKey = String(ec.username || ec.id).replace(/'/g, "\\'");
                switcherHTML += `
                    <button type="button" onclick="window.switchAccount('${safeKey}')" style="display: flex; align-items: center; justify-content: space-between; padding: 5px 8px; border-radius: 6px; border: none; background: ${isEcActive ? '#dcfce7' : 'transparent'}; color: ${isEcActive ? '#15803d' : '#334155'}; font-size: 0.77rem; font-weight: ${isEcActive ? '700' : '500'}; cursor: pointer; text-align: left;">
                        <span style="display: flex; align-items: center; gap: 6px; min-width: 0;">
                            <i class="ri-user-shared-line" style="color: #d97706; flex-shrink: 0;"></i>
                            <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"><strong style="color: #b45309;">[${deptBadge}]</strong> ${ec.fullname}</span>
                        </span>
                        ${isEcActive ? '<i class="ri-check-line" style="font-weight: 800; color: #15803d; flex-shrink: 0;"></i>' : ''}
                    </button>
                `;
            });

            switcherHTML += `</div>`;
            switcherBox.innerHTML = switcherHTML;

            // Insert before logout link
            const logoutLink = profileDropdown.querySelector('a[href*="logout"]');
            if (logoutLink) {
                profileDropdown.insertBefore(switcherBox, logoutLink);
            } else {
                profileDropdown.appendChild(switcherBox);
            }
        }
        // 3. Filter Sidebar Navigation according to Role Permissions
        const sidebarNav = document.querySelector('.sidebar-nav');
        if (sidebarNav) {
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

            sidebarNav.querySelectorAll('a').forEach(link => {
                const href = link.getAttribute('href') || '';
                const baseHref = href.split('?')[0];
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
        const currentPath = window.location.pathname.split('/').pop() || 'dashboard.html';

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
        }

        if (document.getElementById('researchFolder') || document.getElementById('extensionFolder')) {
            adaptDocumentsPage(config, user);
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

        // Specific customizations when viewing as Research Director, Research Coordinator, or Faculty Researcher
        if (config.roleName === 'Research Director' || config.roleName === 'Research Coordinator' || config.roleName === 'Faculty Researcher') {
            let roleClass = 'role-research-director';
            if (config.roleName === 'Research Coordinator') roleClass = 'role-research-coordinator';
            else if (config.roleName === 'Faculty Researcher') roleClass = 'role-faculty-researcher';

            document.documentElement.classList.add(roleClass);
            document.body.classList.add(roleClass);
            ['role-research-director', 'role-research-coordinator', 'role-faculty-researcher'].forEach(c => {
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

            // 1. Hide extension initiatives, registered users, and academic records KPI cards
            const extCard = document.getElementById('kpiExtensionCard');
            if (extCard) extCard.style.display = 'none';
            const usersCard = document.getElementById('kpiUsersCard');
            if (usersCard) usersCard.style.display = 'none';
            const academicCard = document.getElementById('kpiAcademicRecordsCard');
            if (academicCard) academicCard.style.display = 'none';

            // 2. Update Academic Records KPI card
            const recCount = document.getElementById('kpiAcademicRecordsCount');
            if (recCount) recCount.textContent = '16';
            const recSub = document.getElementById('kpiAcademicRecordsSub');
            if (recSub) recSub.textContent = 'Research records cataloged';

            // 3. Update Primary Spotlight subtitle & badge
            const deptChartSubtitle = document.getElementById('deptChartSubtitle');
            if (deptChartSubtitle) {
                deptChartSubtitle.textContent = 'Programs are grouped under their college; institutional research submissions repeat for each listed program';
            }
            const deptBadge = document.getElementById('deptSubmissionsBadge');
            if (deptBadge) {
                deptBadge.textContent = '16 Research Proposals';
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
                statusBadge.textContent = '16 Tracked Research Submissions';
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
                    queueSub.textContent = 'Research proposals endorsed by College Coordinators and Research Director awaiting Final Executive Grant Release & Activation.';
                } else if (config.roleName === 'Research Coordinator') {
                    queueSub.textContent = 'Research proposals awaiting College Coordinator endorsement and Executive Grant Release.';
                } else {
                    queueSub.textContent = 'Faculty research proposals undergoing institutional review, coordinator endorsement, and executive grant approval.';
                }
            }
            const queueBadge = document.getElementById('queueAwaitingBadge');
            if (queueBadge) {
                queueBadge.textContent = '2 Awaiting Decision';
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
            if (recCount) recCount.textContent = '7';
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
                deptBadge.textContent = '7 Extension Proposals';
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
                statusBadge.textContent = '7 Tracked Extension Submissions';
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
                queueBadge.textContent = '1 Awaiting Decision';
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
                usersCard.style.display = (config.roleName === 'Super Admin') ? '' : 'none';
            }
            const academicCard = document.getElementById('kpiAcademicRecordsCard');
            if (academicCard) {
                academicCard.style.display = (config.roleName === 'Super Admin') ? '' : 'none';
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
                if (sub) sub.textContent = `Stage 1 (${deptBadge || 'Department'} Exclusive): Screen proposals submitted by ${deptBadge || 'your college'} faculty, endorse to Research Director, or return for revision.`;
            } else if (config.roleName === 'Research Director') {
                if (h2) h2.innerHTML = `Research Management <span style="font-size: 0.82rem; font-weight: 600; color: #1d4ed8; background: #eff6ff; padding: 2px 10px; border-radius: 12px; margin-left: 8px;">Director Review &amp; Approval</span>`;
                if (sub) sub.textContent = `Stage 2: Evaluate Coordinator-endorsed research proposals from RIUH faculty across all colleges, enter evaluation rating and budget allocation, and endorse to Executive VP.`;
            } else if (config.roleName === 'Super Admin' || config.roleName === 'OVPRE Admin') {
                if (h2) h2.innerHTML = `Research Management <span style="font-size: 0.82rem; font-weight: 600; color: #7e22ce; background: #faf5ff; padding: 2px 10px; border-radius: 12px; margin-left: 8px;">Executive Oversight</span>`;
                if (sub) sub.innerHTML = `Academic Pipeline: RIUH Proponent (Faculty Researcher) &rarr; College Coordinator &rarr; Research Director &rarr; Executive Final Approval`;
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
                if (sub) sub.innerHTML = `Academic Pipeline: RIUH Proponent (Faculty Extensionist) &rarr; College Coordinator &rarr; Extension Director &rarr; Executive Final Approval`;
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
                            <button type="button" onclick="window.switchRole('Super Admin')" style="display: inline-flex; align-items: center; gap: 6px; padding: 10px 20px; border-radius: 10px; background: #facc15; color: #0f172a; border: none; font-weight: 700; font-size: 0.9rem; cursor: pointer;">
                                <i class="ri-shield-star-line"></i> Switch to Super Admin View
                            </button>
                        </div>
                    </div>
                `;
            }
        }
    }

    function adaptDocumentsPage(config, user) {
        const isResearchDir = (config.roleName === 'Research Director' || config.roleName === 'Research Coordinator');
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
