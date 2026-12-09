/**
 * OVPRE I-Record - Supabase Client Bridge
 * ------------------------------------------------------------------
 * Connects HTML5, CSS3, JavaScript (ES6+), Remix Icon, and Font Awesome
 * directly to the Supabase Cloud Database & Storage.
 */
(function () {
    'use strict';

    const SUPABASE_CONFIG = {
        url: 'https://yolquvpmptfjblfldbuh.supabase.co',
        anonKey: 'sb_publishable_0tb6TAlGiK3xHBjZkNuCZw_l6ImNFmC',
        storageBucket: 'irecord-records'
    };

    function isRememberEnabled() {
        try { return localStorage.getItem('ovpre_remember_enabled') === '1'; } catch (e) { return false; }
    }
    const dynamicAuthStorage = {
        getItem: function (key) {
            try {
                const s = sessionStorage.getItem(key);
                if (s !== null) return s;
                if (isRememberEnabled()) return localStorage.getItem(key);
            } catch (e) {}
            return null;
        },
        setItem: function (key, val) {
            try {
                if (isRememberEnabled()) {
                    localStorage.setItem(key, val);
                } else {
                    sessionStorage.setItem(key, val);
                    localStorage.removeItem(key);
                }
            } catch (e) {}
        },
        removeItem: function (key) {
            try {
                sessionStorage.removeItem(key);
                localStorage.removeItem(key);
            } catch (e) {}
        }
    };
    let client = null;
    let sessionReadyPromise = Promise.resolve();
    if (window.supabase && typeof window.supabase.createClient === 'function') {
        try {
            client = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey, { auth: { storage: dynamicAuthStorage } });
            console.info('[OVPRE Supabase] Connected successfully to ' + SUPABASE_CONFIG.url);

            let rememberedTokens = null;
            if (isRememberEnabled()) {
                try {
                    rememberedTokens = JSON.parse(localStorage.getItem('ovpre_remembered_tokens') || 'null');
                } catch (e) { rememberedTokens = null; }
            }
            const token = window.SUPABASE_ACCESS_TOKEN || sessionStorage.getItem('supabase_access_token') || (rememberedTokens && rememberedTokens.access_token) || '';
            const refreshToken = window.SUPABASE_REFRESH_TOKEN || sessionStorage.getItem('supabase_refresh_token') || (rememberedTokens && rememberedTokens.refresh_token) || '';
            // refreshToken hydrated above
            if (client.auth && typeof client.auth.getSession === 'function') {
                sessionReadyPromise = client.auth.getSession()
                    .then(({ data }) => {
                        if (data && data.session) {
                            if (data.session.access_token) {
                                try {
                                    sessionStorage.setItem('supabase_access_token', data.session.access_token);
                                    sessionStorage.setItem('supabase_refresh_token', data.session.refresh_token || '');
                                    if (isRememberEnabled()) {
                                        localStorage.setItem('ovpre_remembered_tokens', JSON.stringify({
                                            access_token: data.session.access_token,
                                            refresh_token: data.session.refresh_token || ''
                                        }));
                                    }
                                } catch (e) {}
                            }
                            console.info('[OVPRE Supabase] Active session restored.');
                            return;
                        }
                        if (token && typeof client.auth.setSession === 'function') {
                            return client.auth.setSession({ access_token: token, refresh_token: refreshToken || '' })
                                .then((res) => {
                                    if (res && res.error) {
                                        sessionStorage.removeItem('supabase_access_token');
                                        
                                        localStorage.removeItem('ovpre_remembered_tokens');
                                        sessionStorage.removeItem('supabase_refresh_token');
                                        
                                    } else {
                                        const sess = res && res.data && res.data.session;
                                        if (sess && sess.access_token) {
                                            try {
                                                sessionStorage.setItem('supabase_access_token', sess.access_token);
                                                sessionStorage.setItem('supabase_refresh_token', sess.refresh_token || '');
                                                if (isRememberEnabled()) {
                                                    localStorage.setItem('ovpre_remembered_tokens', JSON.stringify({
                                                        access_token: sess.access_token,
                                                        refresh_token: sess.refresh_token || ''
                                                    }));
                                                }
                                            } catch (e) {}
                                        }
                                        console.info('[OVPRE Supabase] Authenticated session established.');
                                    }
                                });
                        }
                    })
                    .catch((err) => console.warn('[OVPRE Supabase] Session sync notice:', err.message));
            }
        } catch (e) {
            console.warn('[OVPRE Supabase] Init error:', e.message);
        }
    }

    // Client Session / Role Helper
    function getCurrentUser() {
        try {
            if (window.OVPRE && OVPRE.user) return OVPRE.user();
            const raw = sessionStorage.getItem('irecord_user') || (isRememberEnabled() ? localStorage.getItem('ovpre_remembered_user') : null);
            if (raw) return JSON.parse(raw);
        } catch (e) {}
        return { fullname: 'System User', role: 'Super Admin', id: 1 };
    }

    function normalizeDeptCode(val) {
        const s = String(val || '').toLowerCase();
        if (!s || s === 'institutional' || s === 'none') return '';
        if (s.includes('ccst') || s.includes('computer')) return 'CCST';
        if (s.includes('coe') || s.includes('engineering')) return 'COE';
        if (s.includes('conahs') || s.includes('cnahs') || s.includes('nursing')) return 'CONAHS';
        if (s.includes('cas') || s.includes('arts')) return 'CAS';
        if (s.includes('cba') || s.includes('business')) return 'CBA';
        if (s.includes('cte') || s.includes('teacher')) return 'CTE';
        if (s.includes('cthm') || s.includes('tourism') || s.includes('hospitality')) return 'CTHM';
        if (s.includes('cpag') || s.includes('public administration') || s.includes('governance')) return 'CPAG';
        if (s.includes('coa') || s.includes('accountancy')) return 'COA';
        if (s.includes('chk') || s.includes('human kinetics') || s.includes('cpe') || s.includes('physical education')) return 'CPE';
        return s.trim().toUpperCase();
    }

    async function updateRowWithColumnFallback(tableName, id, updates) {
        const payload = Object.assign({}, updates);
        for (let attempt = 0; attempt < 6; attempt++) {
            const res = await client
                .from(tableName)
                .update(payload)
                .eq('id', id)
                .select();
            if (!res.error) {
                return res.data ? res.data[0] : null;
            }
            const msg = String(res.error.message || '');
            const missingMatch = msg.match(/Could not find the '([^']+)' column|column ["']?([a-zA-Z0-9_]+)["']? of relation/i);
            const missingCol = missingMatch && (missingMatch[1] || missingMatch[2]);
            if (missingCol && Object.prototype.hasOwnProperty.call(payload, missingCol)) {
                delete payload[missingCol];
                continue;
            }
            throw res.error;
        }
        return null;
    }

    const clientId = 'client_' + Math.random().toString(36).substring(2, 9);

    const OVPRE_SUPABASE = (window.OVPRE_SUPABASE = {
        config: SUPABASE_CONFIG,
        client: client,
        clientId: clientId,
        isReady: function () {
            return client !== null;
        },

        // --- LOCAL REPOSITORY PDF RESOLUTION & SAFE STORAGE FALLBACK ---
        _localRecordFiles: new Set([
            'AI_Crop_Disease_Final_Paper.pdf', 'AI_Driven_Early_Crop_Dis_Doc.pdf', 'AI_Early_Blight_Detection_Study.pdf',
            'AREC_Minutes_14th_Session.pdf', 'Barangay_San_Gabriel_Com_Doc.pdf', 'Campus_Safety_Protocol_2021.pdf',
            'Clinical_Efficacy_of_Tel_Doc.pdf', 'Community_IoT_Flood_Earl_Doc.pdf', 'Digital_Financial_Litera_Doc.pdf',
            'Digital_Literacy_Impact_Study.pdf', 'Extension_Partnership_Manual_v2.pdf', 'Heritage_Docent_Manual.pdf',
            'Heritage_Tour_Guiding____Doc.pdf', 'Immunization_Hesitancy_Study.pdf', 'IoT_Flood_Sensor_Blueprints.pdf',
            'IoT_Flood_Sensor_Proposal.pdf', 'MSME_Ecommerce_Resiliency.pdf', 'Macro_Financial_Contagio_Doc.pdf',
            'Maternal_Nutrition_Recipes.pdf', 'MicroEnterprise_Ecommerce_Study.pdf', 'Micro_Enterprise_E_Comme_Doc.pdf',
            'Minutes_OVPRE_Council_Jan2026.pdf', 'Modern_Organic_Backyard__Doc.pdf', 'OVPRE_Form_1A_Proposal.docx',
            'OVPRE_Form_1A_Proposal.pdf', 'OVPRE_Research_Agenda_2024_2028.pdf', 'OVPRE_Research_Agenda_2026.pdf',
            'Oplan_Kalusugan_Activity_Summary.pdf', 'Organic_Tilapia_Aquaculture_Guide.docx', 'Organic_Tilapia_Aquaculture_Guide.pdf',
            'Pediatric_Immunization_H_Doc.pdf', 'Pediatric_Immunization_Proposal.pdf', 'Pediatric_Immunization_Study.pdf',
            'Phytoremediation_Capacit_Doc.pdf', 'Rainwater_Harvesting_Schematic.pdf', 'Rainwater_Potability_Station.pdf',
            'Rice_Husk_BioBricks.pdf', 'Rural_Bank_Contagion_Model.pdf', 'STEM_Robotics___Coding_B_Doc.pdf',
            'STEM_Youth_Bootcamp_Plan.pdf', 'San_Gabriel_Health_Extension.pdf', 'San_Pablo_Folk_Legends.pdf',
            'Screen_Fatigue_Educators.pdf', 'Smart_Urban_Backyard_Hyd_Doc.pdf', 'Solar_Powered_Automated__Doc.pdf',
            'Solar_Rainwater_Harvesting_Proposal.pdf', 'Stroke_TeleRehab_Protocol.pdf', 'Tilapia_Aquaculture_Extension.docx',
            'Tilapia_Aquaculture_Extension.pdf', 'Tour_Guide_Handbook_2025.pdf', 'Urban_Hydroponics_Manual.pdf',
            'Vendor_Cloud_Bookkeeping_Module.pdf', 'Vendor_Financial_Literacy_MOA.pdf', 'Vetiver_Phytoremediation_Report.pdf',
            'Water_Filtration_Terminal_Report.pdf', 'sample-1-a-benchmark-on-lightweight-cryptographi.pdf',
            'sample-1-a-benchmark-on-lightweight-cryptographic.pdf', 'sample-1-ai-driven-crop-disease-detection-for-cal.pdf',
            'sample-1-ai-driven-crop-disease-detection.pdf', 'sample-1-digital-literacy-and-cybersecurity-bootc.pdf',
            'sample-2-community-water-filtration-system-instal.pdf', 'sample-2-solar-powered-automated-rainwater-harves.pdf',
            'sample-2-thermal-performance-evaluation-of-bio-co.pdf', 'sample-3-oplan-kalusugan-barangay-maternal-and-n.pdf',
            'sample-3-oplan-kalusugan-barangay-maternal-and-ne.pdf', 'sample-3-pediatric-immunization-hesitancy-dynamic.pdf',
            'sample-3-terminal-accomplishment-report-oplan-ka.pdf', 'sample-3-terminal-accomplishment-report-oplan-kal.pdf',
            'sample-4-limnological-assessment-and-biodiversity.pdf', 'sample-4-preservation-of-san-pablo-indigenous-fol.pdf',
            'sample-5-micro-enterprise-e-commerce-adoption-and.pdf', 'sample-5-msme-financial-management-and-digital-bo.pdf',
            'sample-6-community-grassroots-sports-clinic-and-y.pdf', 'sample-6-high-intensity-tactical-conditioning-pro.pdf',
            'sample-7-adaptive-blended-learning-efficacy-in-se.pdf', 'sample-7-pedagogical-framework-for-multilingual-m.pdf',
            'sample-8-agri-tourism-destination-competitiveness.pdf', 'sample-8-barangay-homestay-hospitality-and-sanita.pdf',
            'sample-9-internal-audit-compliance-and-public-pro.pdf', 'sample-9-tax-literacy-barangay-financial-bookkee.pdf',
            'sample-9-terminal-accomplishment-report-tax-lite.pdf', 'sample-9-terminal-accomplishment-report-tax-liter.pdf'
        ]),
        _seededDemoAliasMap: {
            'ccst_research_proposal_stage1.pdf': 'sample-1-ai-driven-crop-disease-detection.pdf',
            'coe_research_proposal_stage1.pdf': 'sample-2-solar-powered-automated-rainwater-harves.pdf',
            'conahs_research_proposal_stage1.pdf': 'sample-3-pediatric-immunization-hesitancy-dynamic.pdf',
            'cas_research_proposal_stage1.pdf': 'sample-4-preservation-of-san-pablo-indigenous-fol.pdf',
            'cba_research_proposal_stage1.pdf': 'sample-5-micro-enterprise-e-commerce-adoption-and.pdf',
            'chk_research_proposal_stage1.pdf': 'sample-6-high-intensity-tactical-conditioning-pro.pdf',
            'cte_research_proposal_stage1.pdf': 'sample-7-adaptive-blended-learning-efficacy-in-se.pdf',
            'cthm_research_proposal_stage1.pdf': 'sample-8-agri-tourism-destination-competitiveness.pdf',
            'coa_research_proposal_stage1.pdf': 'sample-9-internal-audit-compliance-and-public-pro.pdf',
            'ccst_coordinator_proposal_stage2.pdf': 'sample-1-a-benchmark-on-lightweight-cryptographic.pdf',
            'coe_coordinator_proposal_stage2.pdf': 'sample-2-thermal-performance-evaluation-of-bio-co.pdf',
            'conahs_coordinator_proposal_stage2.pdf': 'Pediatric_Immunization_Proposal.pdf',
            'cas_coordinator_proposal_stage2.pdf': 'sample-4-limnological-assessment-and-biodiversity.pdf',
            'cba_coordinator_proposal_stage2.pdf': 'MSME_Ecommerce_Resiliency.pdf',
            'chk_coordinator_proposal_stage2.pdf': 'Campus_Safety_Protocol_2021.pdf',
            'cte_coordinator_proposal_stage2.pdf': 'sample-7-pedagogical-framework-for-multilingual-m.pdf',
            'cthm_coordinator_proposal_stage2.pdf': 'Heritage_Docent_Manual.pdf',
            'coa_coordinator_proposal_stage2.pdf': 'Vendor_Financial_Literacy_MOA.pdf',
            'ccst_council_endorsed_stage3.pdf': 'AI_Crop_Disease_Final_Paper.pdf',
            'coe_council_endorsed_stage3.pdf': 'IoT_Flood_Sensor_Proposal.pdf',
            'conahs_council_endorsed_stage3.pdf': 'Stroke_TeleRehab_Protocol.pdf',
            'cas_council_endorsed_stage3.pdf': 'Vetiver_Phytoremediation_Report.pdf',
            'cba_council_endorsed_stage3.pdf': 'Rural_Bank_Contagion_Model.pdf',
            'chk_council_endorsed_stage3.pdf': 'OVPRE_Form_1A_Proposal.pdf',
            'cte_council_endorsed_stage3.pdf': 'Screen_Fatigue_Educators.pdf',
            'cthm_council_endorsed_stage3.pdf': 'Tour_Guide_Handbook_2025.pdf',
            'coa_council_endorsed_stage3.pdf': 'Vendor_Cloud_Bookkeeping_Module.pdf',
            'ccst_extension_proposal.pdf': 'sample-1-digital-literacy-and-cybersecurity-bootc.pdf',
            'coe_extension_proposal.pdf': 'sample-2-community-water-filtration-system-instal.pdf',
            'conahs_extension_proposal.pdf': 'sample-3-oplan-kalusugan-barangay-maternal-and-ne.pdf',
            'cas_extension_proposal.pdf': 'San_Pablo_Folk_Legends.pdf',
            'cba_extension_proposal.pdf': 'sample-5-msme-financial-management-and-digital-bo.pdf',
            'chk_extension_proposal.pdf': 'sample-6-community-grassroots-sports-clinic-and-y.pdf',
            'cte_extension_proposal.pdf': 'STEM_Youth_Bootcamp_Plan.pdf',
            'cthm_extension_proposal.pdf': 'sample-8-barangay-homestay-hospitality-and-sanita.pdf',
            'coa_extension_proposal.pdf': 'sample-9-tax-literacy-barangay-financial-bookkee.pdf'
        },
        _urlAvailabilityCache: new Map(),

        resolveLocalRecordPath: function (rawPath) {
            if (!rawPath) return '';
            let clean = String(rawPath).trim();
            const bucketMarker = '/storage/v1/object/public/' + SUPABASE_CONFIG.storageBucket + '/';
            const markerIdx = clean.indexOf(bucketMarker);
            if (markerIdx !== -1) {
                clean = decodeURIComponent(clean.slice(markerIdx + bucketMarker.length).split('?')[0]);
            }
            if (/^(\/)?uploads\//i.test(clean)) {
                const rel = clean.replace(/^\//, '');
                if (rel.startsWith('uploads/records/')) {
                    const base = rel.slice('uploads/records/'.length).split('?')[0];
                    if (this._seededDemoAliasMap[base]) return 'uploads/records/' + this._seededDemoAliasMap[base];
                }
                return rel;
            }
            const baseName = clean.split('/').pop().split('?')[0];
            if (this._localRecordFiles.has(baseName)) return 'uploads/records/' + baseName;
            if (this._seededDemoAliasMap[baseName]) return 'uploads/records/' + this._seededDemoAliasMap[baseName];
            return '';
        },

        // --- MAP SUPABASE SCHEMAS TO LOCAL RECORD SCHEMAS ---
        getStoragePublicUrl: function (storagePath) {
            if (!storagePath) return '';
            const cleanPath = String(storagePath).trim();
            const localPath = this.resolveLocalRecordPath(cleanPath);
            if (localPath) return localPath;
            if (/^https?:\/\//i.test(cleanPath)) return cleanPath;
            if (/^summary\//i.test(cleanPath)) return '';
            // Do not generate guaranteed-404 Supabase URLs for synthetic placeholder paths without timestamp upload prefix
            const baseName = cleanPath.split('/').pop();
            if (!/^\d{10,15}_/.test(baseName)) return '';
            if (!client) return '';
            try {
                const { data } = client.storage.from(SUPABASE_CONFIG.storageBucket).getPublicUrl(cleanPath);
                return (data && data.publicUrl) ? data.publicUrl : '';
            } catch (e) { return ''; }
        },

        createSummaryPdfBlob: function (meta) {
            const m = meta || {};
            const cleanTxt = (v) => String(v || '').replace(/[^\x20-\x7E]/g, ' ').replace(/[()\\]/g, '').trim();
            const safeTitle = cleanTxt(m.title || 'OVPRE Official Academic Record');
            const safeAuthor = cleanTxt(m.author || 'Faculty Proponent');
            const safeDept = cleanTxt(m.department || m.college || 'Academic Department');
            const safeCategory = cleanTxt(m.category || 'Official Document');
            const safeFilename = cleanTxt(m.filename || 'document.pdf');
            const safeDesc = cleanTxt(m.description || 'Registered digital record in the OVPRE I-Record Institutional Repository.').slice(0, 360);

            const wrapLines = (str, width) => {
                const words = str.split(/\s+/).filter(Boolean);
                const lines = [];
                let cur = '';
                words.forEach(w => {
                    if ((cur + ' ' + w).trim().length > width) {
                        if (cur) lines.push(cur);
                        cur = w;
                    } else {
                        cur = (cur + ' ' + w).trim();
                    }
                });
                if (cur) lines.push(cur);
                return lines;
            };

            const titleLines = wrapLines(safeTitle, 52).slice(0, 2);
            const descLines = wrapLines(safeDesc, 74).slice(0, 6);
            const ops = [
                'BT',
                '/F1 15 Tf',
                '50 735 Td',
                `(${titleLines[0] || 'OVPRE Record'}) Tj`
            ];
            if (titleLines[1]) ops.push('0 -20 Td', `(${titleLines[1]}) Tj`);
            ops.push(
                '/F1 10 Tf',
                '0 -26 Td',
                `(Author / Lead: ${safeAuthor}) Tj`,
                '0 -16 Td',
                `(College / Unit: ${safeDept}) Tj`,
                '0 -16 Td',
                `(Classification: ${safeCategory}) Tj`,
                '0 -16 Td',
                `(Reference File: ${safeFilename}) Tj`,
                '0 -28 Td',
                '/F1 11 Tf',
                '(DOCUMENT SUMMARY / ABSTRACT:) Tj',
                '/F1 10 Tf',
                '0 -18 Td'
            );
            descLines.forEach((ln, idx) => {
                ops.push(`${idx > 0 ? '0 -15 Td ' : ''}(${ln}) Tj`);
            });
            ops.push('ET');
            const stream = ops.join('\n');
            const streamLen = new TextEncoder().encode(stream).length;
            let out = '%PDF-1.4\n';
            const offsets = [];
            offsets.push(out.length);
            out += '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n';
            offsets.push(out.length);
            out += '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n';
            offsets.push(out.length);
            out += '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n';
            offsets.push(out.length);
            out += `4 0 obj\n<< /Length ${streamLen} >>\nstream\n${stream}\nendstream\nendobj\n`;
            offsets.push(out.length);
            out += '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n';
            const xrefOffset = out.length;
            out += 'xref\n0 6\n0000000000 65535 f \n';
            for (const offset of offsets) {
                out += String(offset).padStart(10, '0') + ' 00000 n \n';
            }
            out += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
            return new Blob([out], { type: 'application/pdf' });
        },

        resolveViewableDocumentUrl: async function (rawUrl, meta) {
            const resolved = this.getStoragePublicUrl(rawUrl) || (this.resolveLocalRecordPath(meta && meta.filename) || '');
            const makeFallback = () => {
                const blobUrl = URL.createObjectURL(this.createSummaryPdfBlob(meta));
                return { url: blobUrl, isFallback: true };
            };
            if (!resolved || resolved === '#' || /\.html?(?:$|\?|#)/i.test(resolved)) {
                return makeFallback();
            }
            if (this._urlAvailabilityCache.has(resolved)) {
                return this._urlAvailabilityCache.get(resolved) ? { url: resolved, isFallback: false } : makeFallback();
            }
            if (/^https?:\/\//i.test(resolved) || /^uploads\//i.test(resolved)) {
                try {
                    const resp = await fetch(resolved, { method: 'HEAD', cache: 'no-store' });
                    if (resp && resp.ok) {
                        this._urlAvailabilityCache.set(resolved, true);
                        return { url: resolved, isFallback: false };
                    }
                    this._urlAvailabilityCache.set(resolved, false);
                    return makeFallback();
                } catch (e) {
                    this._urlAvailabilityCache.set(resolved, false);
                    return makeFallback();
                }
            }
            return { url: resolved, isFallback: false };
        },

        mapResearchToLocal: function (r) {
            const sub = r.submitter && typeof r.submitter === 'object' ? r.submitter : null;
            const deptId = r.department_id || (sub && sub.department_id) ? Number(r.department_id || sub.department_id) : null;
            const deptName = r.college || r.department_name || (deptId && this._deptNameById && this._deptNameById[deptId]) || '';
            const deptCode = r.department_code || (deptId && this._deptCodeById && this._deptCodeById[deptId]) || '';
            return {
                id: r.id,
                title: r.title,
                researchers: r.researchers || 'Faculty Researcher',
                college: deptName,
                department_id: deptId,
                department_code: deptCode,
                funding_source: r.funding_source || 'Institutional Research Grant',
                budget: Number(r.grant_amount || 0),
                approved_budget: Number(r.grant_amount || 0),
                evaluation_rating: (r.aihr_score !== undefined && r.aihr_score !== null) ? r.aihr_score : ((r.evaluation_rating !== undefined && r.evaluation_rating !== null) ? r.evaluation_rating : ''),
                stage: r.workflow_stage || (r.status === 'Approved' ? 'Completed' : 'Stage 1: Coordinator Screening'),
                status: r.status || 'Pending Coordinator Review',
                progress_status: r.progress_status || (r.status === 'Approved' ? 'Completed' : 'Planning'),
                created_at: r.created_at ? r.created_at.slice(0, 10) : new Date().toISOString().slice(0, 10),
                abstract: r.abstract || '',
                document_id: r.document_id || (r.document && r.document.id) || null,
                document_filename: r.document_filename || (r.document && (r.document.original_filename || r.document.filename)) || (r.title ? r.title.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 24) + '_Doc.pdf' : 'document.pdf'),
                document_url: r.document_url || (r.document && r.document.filename ? this.getStoragePublicUrl(r.document.filename) : ''),
                submitted_by_id: r.submitted_by || (sub && sub.id) || null,
                submitted_by_username: sub && sub.username ? String(sub.username).toLowerCase() : '',
                submitted_by_email: sub && sub.email ? String(sub.email).toLowerCase() : '',
                from_supabase: true,
                archived: Boolean(r.archived_at),
                status_remarks: r.status_remarks || '',
                coordinator_remarks: r.coordinator_remarks || '',
                coordinator_name: r.coordinator_name || '',
                coordinator_reviewed_at: r.coordinator_reviewed_at || '',
                council_remarks: r.council_remarks || '',
                council_name: r.council_name || '',
                council_reviewed_at: r.council_reviewed_at || '',
                director_remarks: r.director_remarks || '',
                director_name: r.director_name || '',
                director_reviewed_at: r.director_reviewed_at || '',
                executive_remarks: r.executive_remarks || '',
                executive_name: r.executive_name || '',
                executive_approved_at: r.executive_approved_at || ''
            };
        },

        mapExtensionToLocal: function (e) {
            const sub = e.submitter && typeof e.submitter === 'object' ? e.submitter : null;
            const deptId = e.department_id || (sub && sub.department_id) ? Number(e.department_id || sub.department_id) : null;
            const deptName = e.college || e.department_name || (deptId && this._deptNameById && this._deptNameById[deptId]) || '';
            const deptCode = e.department_code || (deptId && this._deptCodeById && this._deptCodeById[deptId]) || '';
            return {
                id: e.id,
                title: e.project_title || e.title,
                coordinator: e.coordinator || 'Faculty Lead',
                partner: e.community_partner || e.partner || 'Local Community Partner',
                budget: Number(e.budget || e.approved_budget || 0),
                approved_budget: Number(e.approved_budget || e.budget || 0),
                evaluation_rating: (e.evaluation_rating !== undefined && e.evaluation_rating !== null) ? e.evaluation_rating : '',
                college: deptName,
                department_id: deptId,
                department_code: deptCode,
                stage: e.workflow_stage || (e.status === 'Approved' ? 'Completed' : 'Proposal'),
                status: e.status || 'Pending Coordinator Review',
                progress_status: e.progress_status || (e.status === 'Approved' ? 'Completed' : 'Ongoing'),
                start_date: e.start_date || (e.created_at ? e.created_at.slice(0, 10) : '2026-08-22'),
                end_date: e.end_date || '2027-02-22',
                created_at: e.created_at ? e.created_at.slice(0, 10) : new Date().toISOString().slice(0, 10),
                location: e.location || '',
                description: e.description || '',
                status_remarks: e.status_remarks || '',
                coordinator_remarks: e.coordinator_remarks || '',
                coordinator_name: e.coordinator_name || '',
                coordinator_reviewed_at: e.coordinator_reviewed_at || '',
                director_remarks: e.director_remarks || '',
                director_name: e.director_name || '',
                director_reviewed_at: e.director_reviewed_at || '',
                executive_remarks: e.executive_remarks || '',
                executive_name: e.executive_name || '',
                executive_approved_at: e.executive_approved_at || '',
                document_id: e.document_id || (e.document && e.document.id) || null,
                document_filename: e.document_filename || (e.document && (e.document.original_filename || e.document.filename)) || (e.project_title ? e.project_title.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 24) + '_Doc.pdf' : 'document.pdf'),
                document_url: e.document_url || (e.document && e.document.filename ? this.getStoragePublicUrl(e.document.filename) : ''),
                submitted_by_id: e.submitted_by || (sub && sub.id) || null,
                submitted_by_username: sub && sub.username ? String(sub.username).toLowerCase() : '',
                submitted_by_email: sub && sub.email ? String(sub.email).toLowerCase() : '',
                from_supabase: true,
                archived: Boolean(e.archived_at)
            };
        },

        computeAnnouncementExpiry: function (priority, refDate) {
            const base = refDate ? new Date(refDate) : new Date();
            const d = isNaN(base.getTime()) ? new Date() : base;
            const fmtDate = (dt) => dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
            const fmtTime = (dt) => dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
            if (priority === 'Urgent') {
                const exp = new Date(d.getTime() + 60 * 60 * 1000);
                return fmtDate(exp) + ' · ' + fmtTime(exp) + ' (1 hr)';
            } else if (priority === 'High') {
                return fmtDate(d) + ' · 11:59 PM (Today)';
            } else if (priority === 'Medium') {
                const exp = new Date(d.getTime() + 3 * 24 * 60 * 60 * 1000);
                return fmtDate(exp) + ' (3 Days)';
            }
            const exp = new Date(d.getTime() + 7 * 24 * 60 * 60 * 1000);
            return fmtDate(exp) + ' (7 Days)';
        },

        mapAnnouncementAudienceEnum: function (aud) {
            const s = String(aud || 'All').trim();
            const allowed = ['All', 'Faculty', 'Researchers', 'Staff', 'Directors', 'Coordinators', 'Faculty Extensionists', 'OVPRE Staff', 'Other Authorized Users'];
            if (allowed.includes(s)) return s;
            const low = s.toLowerCase();
            if (low.includes('all faculty')) return 'Faculty';
            if (low.includes('faculty research')) return 'Researchers';
            if (low.includes('faculty extension')) return 'Faculty Extensionists';
            if (low.includes('director')) return 'Directors';
            if (low.includes('coordinator')) return 'Coordinators';
            if (low.includes('council')) return 'Other Authorized Users';
            return 'All';
        },

        mapAnnouncementToLocal: function (a) {
            const pr = a.priority || 'Normal';
            return {
                id: a.id,
                title: a.title,
                content: a.content || '',
                audience: a.audience || 'All',
                priority: pr,
                date: a.created_at ? new Date(a.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Nov 11, 2026',
                expiry: a.expiry_date || this.computeAnnouncementExpiry(pr, a.created_at),
                archived: a.status === 'Archived' || Boolean(a.archived_at)
            };
        },

        // --- RESEARCH PROPOSALS ---
        fetchResearchProjects: async function () {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                let res = await client
                    .from('research_projects')
                    .select('*, submitter:users!submitted_by(id, username, email, fullname, department_id), document:documents!document_id(id, filename, original_filename)')
                    .order('id', { ascending: false });
                if (res.error) {
                    res = await client
                        .from('research_projects')
                        .select('*')
                        .order('id', { ascending: false });
                }
                if (res.error) throw res.error;
                return res.data;
            } catch (err) {
                console.warn('[OVPRE Supabase] fetchResearchProjects failed:', err.message);
                return null;
            }
        },

        resolveNumericUserId: async function (user) {
            if (client && client.auth && typeof client.auth.getSession === 'function') {
                try {
                    const s = await client.auth.getSession();
                    if (!s || !s.data || !s.data.session) {
                        this.lastError = 'No active Supabase Auth session. Please log out and sign in again with your email & password.';
                    }
                } catch (e) {}
            }
            if (user && /^\d+$/.test(String(user.id))) return Number(user.id);
            try {
                const ident = (user && (user.email || user.username)) || null;
                if (ident && typeof this.findUserByIdentifier === 'function') {
                    const prof = await this.findUserByIdentifier(ident);
                    if (prof && /^\d+$/.test(String(prof.id))) return Number(prof.id);
                }
                if (client && client.auth && typeof client.auth.getUser === 'function') {
                    const res = await client.auth.getUser();
                    const authEmail = res && res.data && res.data.user ? res.data.user.email : null;
                    if (authEmail && typeof this.findUserByIdentifier === 'function') {
                        const prof2 = await this.findUserByIdentifier(authEmail);
                        if (prof2 && /^\d+$/.test(String(prof2.id))) return Number(prof2.id);
                    }
                }
            } catch (e) {}
            return null;
        },

        createResearchProject: async function (project) {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                const user = getCurrentUser();
                const payload = {
                    title: project.title,
                    researchers: project.researchers || project.lead,
                    abstract: project.abstract || '',
                    funding_source: project.funding_source || '',
                    status: project.status || 'Pending Coordinator Review',
                    workflow_stage: project.stage || 'Proposal',
                    grant_amount: parseFloat(project.budget) || 0,
                    document_id: project.document_id || null,
                    submitted_by: await this.resolveNumericUserId(user),
                    archived_at: project.archived ? new Date().toISOString() : null
                };
                const { data, error } = await client
                    .from('research_projects')
                    .insert([payload])
                    .select();
                if (error) throw error;
                const created = data ? data[0] : null;
                if (created) {
                    OVPRE_SUPABASE.broadcastChange('research_projects', 'INSERT', created, {
                        title: project.title,
                        actionText: 'submitted a new research proposal'
                    });
                }
                return created;
            } catch (err) {
                console.warn('[OVPRE Supabase] createResearchProject failed:', err.message); this.lastError = err.message;
                return null;
            }
        },

        updateResearchProject: async function (id, updates) {
            if (!client) return null;
            try {
                const updated = await updateRowWithColumnFallback('research_projects', id, updates);
                if (updated) {
                    OVPRE_SUPABASE.broadcastChange('research_projects', 'UPDATE', updated, {
                        title: updated.title,
                        actionText: updates.status ? `updated status to ${updates.status}` : 'updated project details'
                    });
                }
                return updated;
            } catch (err) {
                console.warn('[OVPRE Supabase] updateResearchProject failed:', err.message);
                return null;
            }
        },

        archiveResearchProject: async function (id, archived) {
            return await this.updateResearchProject(id, {
                archived_at: archived ? new Date().toISOString() : null
            });
        },

        // --- EXTENSION PROJECTS ---
        deleteResearchProject: async function (id) {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                const { data, error } = await client
                    .from('research_projects')
                    .delete()
                    .eq('id', id)
                    .select();
                if (error) throw error;
                if (data && data.length) {
                    this.logAudit('Permanently deleted research proposal #' + id);
                }
                return (data && data.length) ? data[0] : null;
            } catch (err) {
                console.warn('[OVPRE Supabase] deleteResearchProject failed:', err.message);
                this.lastError = err.message;
                return null;
            }
        },
        fetchExtensionProjects: async function () {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                let res = await client
                    .from('extension_projects')
                    .select('*, submitter:users!submitted_by(id, username, email, fullname, department_id), document:documents!document_id(id, filename, original_filename)')
                    .order('id', { ascending: false });
                if (res.error) {
                    res = await client
                        .from('extension_projects')
                        .select('*')
                        .order('id', { ascending: false });
                }
                if (res.error) throw res.error;
                return res.data;
            } catch (err) {
                console.warn('[OVPRE Supabase] fetchExtensionProjects failed:', err.message);
                return null;
            }
        },

        createExtensionProject: async function (project) {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                const user = getCurrentUser();
                const payload = {
                    project_title: project.title || project.project_title,
                    coordinator: project.coordinator || project.lead,
                    community_partner: project.partner || project.community_partner,
                    budget: parseFloat(project.budget) || 0,
                    location: project.location || '',
                    document_id: project.document_id || null,
                    status: project.status || 'Pending Coordinator Review',
                    workflow_stage: project.stage || 'Proposal',
                    submitted_by: await this.resolveNumericUserId(user),
                    archived_at: project.archived ? new Date().toISOString() : null
                };
                if (project.start_date) payload.start_date = project.start_date;
                if (project.end_date) payload.end_date = project.end_date;
                const { data, error } = await client
                    .from('extension_projects')
                    .insert([payload])
                    .select();
                if (error) throw error;
                const created = data ? data[0] : null;
                if (created) {
                    OVPRE_SUPABASE.broadcastChange('extension_projects', 'INSERT', created, {
                        title: project.title,
                        actionText: 'submitted a new extension project'
                    });
                }
                return created;
            } catch (err) {
                console.warn('[OVPRE Supabase] createExtensionProject failed:', err.message); this.lastError = err.message;
                return null;
            }
        },

        updateExtensionProject: async function (id, updates) {
            if (!client) return null;
            try {
                const updated = await updateRowWithColumnFallback('extension_projects', id, updates);
                if (updated) {
                    OVPRE_SUPABASE.broadcastChange('extension_projects', 'UPDATE', updated, {
                        title: updated.project_title || updated.title,
                        actionText: updates.status ? `updated status to ${updates.status}` : 'updated project details'
                    });
                }
                return updated;
            } catch (err) {
                console.warn('[OVPRE Supabase] updateExtensionProject failed:', err.message);
                return null;
            }
        },

        archiveExtensionProject: async function (id, archived) {
            return await this.updateExtensionProject(id, {
                archived_at: archived ? new Date().toISOString() : null
            });
        },

        // --- ANNOUNCEMENTS ---
        deleteExtensionProject: async function (id) {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                const { data, error } = await client
                    .from('extension_projects')
                    .delete()
                    .eq('id', id)
                    .select();
                if (error) throw error;
                if (data && data.length) {
                    this.logAudit('Permanently deleted extension project #' + id);
                }
                return (data && data.length) ? data[0] : null;
            } catch (err) {
                console.warn('[OVPRE Supabase] deleteExtensionProject failed:', err.message);
                this.lastError = err.message;
                return null;
            }
        },
        fetchAnnouncements: async function () {
            if (!client) return null;
            try {
                const { data, error } = await client
                    .from('announcements')
                    .select('*')
                    .order('id', { ascending: false });
                if (error) throw error;
                return data;
            } catch (err) {
                console.warn('[OVPRE Supabase] fetchAnnouncements failed:', err.message);
                return null;
            }
        },

        createAnnouncement: async function (ann) {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                const user = getCurrentUser();
                const postedBy = (await this.resolveNumericUserId(user)) || 1;
                const priority = ann.priority || 'Normal';
                const expiryDate = ann.expiry || ann.expiry_date || this.computeAnnouncementExpiry(priority);
                const fullPayload = {
                    title: ann.title,
                    content: ann.content,
                    audience: ann.audience || 'All',
                    priority: priority,
                    expiry_date: expiryDate,
                    status: ann.status || 'Published',
                    posted_by: postedBy,
                    archived_at: ann.archived ? new Date().toISOString() : null
                };
                let res = await client.from('announcements').insert([fullPayload]).select();
                if (res.error) {
                    const fallbackPayload = {
                        title: ann.title,
                        content: ann.content,
                        audience: this.mapAnnouncementAudienceEnum(ann.audience),
                        status: ann.status || 'Published',
                        posted_by: postedBy,
                        archived_at: ann.archived ? new Date().toISOString() : null
                    };
                    res = await client.from('announcements').insert([fallbackPayload]).select();
                }
                if (res.error) throw res.error;
                const data = res.data;
                const created = data ? data[0] : null;
                if (created) {
                    OVPRE_SUPABASE.broadcastChange('announcements', 'INSERT', created, {
                        title: ann.title,
                        actionText: 'published an announcement'
                    });
                }
                return created;
            } catch (err) {
                console.warn('[OVPRE Supabase] createAnnouncement failed:', err.message);
                return null;
            }
        },

        updateAnnouncement: async function (id, updates) {
            if (!client) return null;
            try {
                const { data, error } = await client
                    .from('announcements')
                    .update(updates)
                    .eq('id', id)
                    .select();
                if (error) throw error;
                const updated = data ? data[0] : null;
                if (updated) {
                    OVPRE_SUPABASE.broadcastChange('announcements', 'UPDATE', updated, {
                        title: updated.title,
                        actionText: updates.status ? `announcement status is now ${updates.status}` : 'updated announcement'
                    });
                }
                return updated;
            } catch (err) {
                console.warn('[OVPRE Supabase] updateAnnouncement failed:', err.message);
                return null;
            }
        },

        archiveAnnouncement: async function (id, archived) {
            return await this.updateAnnouncement(id, {
                status: archived ? 'Archived' : 'Published',
                archived_at: archived ? new Date().toISOString() : null
            });
        },

        // --- ACTIVITIES ---
        mapActivityToLocal: function (a) {
            return {
                id: a.id,
                title: a.title || '',
                activity_type: a.activity_type || 'Workshop',
                date: a.date ? String(a.date).slice(0, 10) : '',
                date_to: a.date_to ? String(a.date_to).slice(0, 10) : (a.date ? String(a.date).slice(0, 10) : ''),
                venue: a.venue || '',
                description: a.description || '',
                approval_status: a.approval_status || 'Approved',
                created_by: a.created_by || null,
                created_at: a.created_at ? String(a.created_at).slice(0, 10) : '',
                archived_at: a.archived_at || null,
                archived: Boolean(a.archived_at)
            };
        },

        fetchActivities: async function () {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                const { data, error } = await client
                    .from('activities')
                    .select('*')
                    .order('date', { ascending: true });
                if (error) throw error;
                return data;
            } catch (err) {
                console.warn('[OVPRE Supabase] fetchActivities failed:', err.message);
                return null;
            }
        },

        createActivity: async function (act) {
            if (!client) return null;
            this.lastActivityError = null;
            try {
                await sessionReadyPromise;
                const user = getCurrentUser();
                const payload = {
                    title: act.title,
                    activity_type: act.activity_type || 'Workshop',
                    date: act.date,
                    date_to: act.date_to || act.date,
                    venue: act.venue || '',
                    description: act.description || '',
                    approval_status: act.approval_status || 'Pending',
                    created_by: await this.resolveNumericUserId(user),
                    archived_at: act.archived ? new Date().toISOString() : null
                };
                const { data, error } = await client.from('activities').insert([payload]).select();
                if (error) throw error;
                if (data && data[0]) this.logAudit('Scheduled calendar activity (' + payload.approval_status + '): ' + payload.title);
                return data ? data[0] : null;
            } catch (err) {
                this.lastActivityError = (err && err.message) ? err.message : 'Unable to save activity to database.';
                console.warn('[OVPRE Supabase] createActivity failed:', this.lastActivityError);
                return null;
            }
        },

        updateActivity: async function (id, updates) {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                const { data, error } = await client.from('activities').update(updates).eq('id', id).select();
                if (error) throw error;
                return data ? data[0] : null;
            } catch (err) {
                console.warn('[OVPRE Supabase] updateActivity failed:', err.message);
                return null;
            }
        },

        // --- DOCUMENTS / RECORDS ---
        mapDocumentToLocal: function (d) {
            const deptId = d.department_id ? Number(d.department_id) : null;
            const college = (deptId && this._deptCodeById[deptId]) || 'CCST';
            const deptFull = (deptId && this._deptNameById[deptId]) || college;
            const pubUrl = d.filename ? this.getStoragePublicUrl(d.filename) : '';
            const inferredCat = d.category || ((Number(d.category_id) === 1 || String(d.filename || '').startsWith('research/') || String(d.description || '').toLowerCase().includes('research')) ? 'Research Paper' : ((Number(d.category_id) === 3 || String(d.filename || '').startsWith('extension/') || String(d.description || '').toLowerCase().includes('extension')) ? 'Extension Project' : 'Submitted File'));
            const dateStr = d.submission_date ? String(d.submission_date).slice(0, 10) : (d.created_at ? String(d.created_at).slice(0, 10) : '');
            return {
                id: d.id,
                title: d.title || '', category: inferredCat, category_name: inferredCat,
                description: d.description || '',
                desc: d.description || '',
                author: d.author || 'Faculty Researcher',
                uploader: d.author || 'Faculty Researcher', assignee: inferredCat === 'Extension Project' ? 'Extensionist COORDINATOR' : 'RIUH/COORDINATOR', size: d.size || 'PDF / Document',
                department_id: deptId,
                college: college,
                department: deptFull, department_name: deptFull,
                filename: d.filename || d.original_filename || 'document.pdf',
                original_filename: d.original_filename || d.filename || 'document.pdf',
                document_url: pubUrl, file_url: pubUrl,
                uploaded_by: d.uploaded_by || null,
                submitted_by_id: d.uploaded_by || null,
                status: d.status || 'Pending',
                status_remarks: d.status_remarks || '',
                submission_date: dateStr,
                date: dateStr,
                created_at: d.created_at ? String(d.created_at).slice(0, 10) : '',
                archived: Boolean(d.archived_at)
            };
        },

        fetchDocuments: async function () {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                const { data, error } = await client
                    .from('documents')
                    .select('*')
                    .order('id', { ascending: false });
                if (error) throw error;
                return data;
            } catch (err) {
                console.warn('[OVPRE Supabase] fetchDocuments failed:', err.message);
                return null;
            }
        },

        createDocument: async function (doc) {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                const user = getCurrentUser();
                const deptId = this.collegeToDeptId(doc.department_id || doc.department || doc.college) || (user.department_id ? Number(user.department_id) : null);
                const payload = {
                    title: doc.title,
                    ...(doc.category_id ? { category_id: Number(doc.category_id) } : {}),
                    description: doc.description || '',
                    author: doc.author || user.fullname || 'Faculty Member',
                    department_id: deptId || 1,
                    filename: doc.filename || doc.original_filename || 'document.pdf',
                    original_filename: doc.original_filename || doc.filename || 'document.pdf',
                    uploaded_by: await this.resolveNumericUserId(user),
                    status: doc.status || 'Pending',
                    submission_date: doc.submission_date || new Date().toISOString().slice(0, 10),
                    status_remarks: doc.status_remarks || ''
                };
                const { data, error } = await client.from('documents').insert([payload]).select();
                if (error) throw error;
                if (data && data[0]) this.logAudit('Uploaded document record: ' + (doc.title || doc.original_filename || 'Document'));
                return data ? data[0] : null;
            } catch (err) {
                console.warn('[OVPRE Supabase] createDocument failed:', err.message); this.lastError = err.message;
                return null;
            }
        },

        updateDocument: async function (id, updates) {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                const { data, error } = await client.from('documents').update(updates).eq('id', id).select();
                if (error) throw error;
                return data ? data[0] : null;
            } catch (err) {
                console.warn('[OVPRE Supabase] updateDocument failed:', err.message);
                return null;
            }
        },

        // --- NOTIFICATIONS ---
        fetchNotifications: async function (userId) {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                let q = client.from('notifications').select('*').order('id', { ascending: false });
                if (userId && /^\d+$/.test(String(userId))) {
                    q = q.eq('user_id', Number(userId));
                }
                const { data, error } = await q;
                if (error) throw error;
                return data;
            } catch (err) {
                console.warn('[OVPRE Supabase] fetchNotifications failed:', err.message);
                return null;
            }
        },

        updateNotification: async function (id, updates) {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                const { data, error } = await client.from('notifications').update(updates).eq('id', id).select();
                if (error) throw error;
                return data ? data[0] : null;
            } catch (err) {
                console.warn('[OVPRE Supabase] updateNotification failed:', err.message);
                return null;
            }
        },

        _hydratedNotifUid: null,

        getReadNotificationKeys: function (userId) {
            try {
                const key = 'ovpre_read_notif_keys_' + (userId || 'anon');
                const merged = new Set();
                [sessionStorage, localStorage].forEach(function (store) {
                    try {
                        const raw = store.getItem(key);
                        const parsed = raw ? JSON.parse(raw) : [];
                        if (Array.isArray(parsed)) {
                            parsed.forEach(function (item) {
                                if (item !== null && item !== undefined && item !== '') merged.add(String(item));
                            });
                        }
                    } catch (e) {}
                });
                return merged;
            } catch (e) {
                return new Set();
            }
        },

        hydrateReadNotificationKeys: async function (userId) {
            const uidStr = String(userId || 'anon');
            if (!client || !client.auth || typeof client.auth.getUser !== 'function') return;
            if (this._hydratedNotifUid === uidStr) return;
            this._hydratedNotifUid = uidStr;
            try {
                const res = await client.auth.getUser();
                const metaKeys = res && res.data && res.data.user && res.data.user.user_metadata
                    ? res.data.user.user_metadata.ovpre_read_notif_keys
                    : null;
                if (Array.isArray(metaKeys) && metaKeys.length) {
                    const key = 'ovpre_read_notif_keys_' + uidStr;
                    const merged = this.getReadNotificationKeys(userId);
                    metaKeys.forEach(function (k) {
                        if (k !== null && k !== undefined && k !== '') merged.add(String(k));
                    });
                    const arr = Array.from(merged).slice(-300);
                    try { sessionStorage.setItem(key, JSON.stringify(arr)); } catch (e) {}
                    try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) {}
                }
            } catch (e) {}
        },

        markNotificationKeysRead: function (userId, notifKeys) {
            try {
                const list = Array.isArray(notifKeys) ? notifKeys : [notifKeys];
                const key = 'ovpre_read_notif_keys_' + (userId || 'anon');
                const set = this.getReadNotificationKeys(userId);
                let changed = false;
                list.forEach(function (k) {
                    if (k === null || k === undefined || k === '') return;
                    const sKey = String(k);
                    if (!set.has(sKey)) {
                        set.add(sKey);
                        changed = true;
                    }
                });
                const arr = Array.from(set).slice(-300);
                try { sessionStorage.setItem(key, JSON.stringify(arr)); } catch (e) {}
                try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) {}
                if (changed && client && client.auth && typeof client.auth.updateUser === 'function') {
                    client.auth.updateUser({ data: { ovpre_read_notif_keys: arr } }).catch(function () {});
                }
            } catch (e) {}
        },

        markNotificationKeyRead: function (userId, notifKey) {
            this.markNotificationKeysRead(userId, [notifKey]);
        },

        fetchLiveNotifications: async function (user) {
            if (!client) return [];
            try {
                await sessionReadyPromise;
                const u = user || getCurrentUser() || {};
                const uid = (await this.resolveNumericUserId(u)) || u.id || null;
                const role = String(u.role || '').toLowerCase();
                const isAdmin = role.includes('super admin') || role.includes('ovpre admin');
                const isResearchReviewer = isAdmin || role.includes('research director') || role.includes('research coordinator') || role.includes('council research');
                const isExtensionReviewer = isAdmin || role.includes('extension director') || role.includes('extension coordinator');
                const isReviewer = isResearchReviewer || isExtensionReviewer;
                const isResearchProponent = role === 'faculty researcher' || role === 'researcher';
                const isExtensionProponent = role === 'faculty extensionist' || role === 'extensionist';
                await this.hydrateReadNotificationKeys(uid);
                const readKeys = this.getReadNotificationKeys(uid);
                const isDeptScopedReviewer = !isAdmin && (role.includes('coordinator') || role.includes('council'));
                const viewerDeptId = u && u.department_id ? Number(u.department_id) : null;
                const viewerDept = normalizeDeptCode(
                    (u && (u.college || u.department || u.department_code)) ||
                    (viewerDeptId && this._deptCodeById && this._deptCodeById[viewerDeptId]) ||
                    ''
                );
                const deptCodeMap = this._deptCodeById || {};
                const matchesReviewerDept = function (item) {
                    if (!isDeptScopedReviewer || !viewerDept) return true;
                    const sub = item && ((item.submitter && typeof item.submitter === 'object' ? item.submitter : null) || (item.users && typeof item.users === 'object' ? item.users : null));
                    const subDept = sub && sub.departments ? (sub.departments.code || sub.departments.name || '') : '';
                    const itemDeptId = (item && item.department_id) || (sub && sub.department_id) || null;
                    const itemDept = normalizeDeptCode(
                        (item && (item.department_code || item.college || item.department || item.department_name)) ||
                        subDept ||
                        (sub && (sub.department || sub.college)) ||
                        (itemDeptId && deptCodeMap[Number(itemDeptId)]) ||
                        ''
                    );
                    return !itemDept || itemDept === 'INSTITUTIONAL' || itemDept === viewerDept;
                };

                const [dbNotifs, resProjects, extProjects, anns, acts] = await Promise.all([
                    this.fetchNotifications(uid),
                    (isResearchReviewer || (!isReviewer && !isExtensionProponent)) ? this.fetchResearchProjects() : Promise.resolve([]),
                    (isExtensionReviewer || (!isReviewer && !isResearchProponent)) ? this.fetchExtensionProjects() : Promise.resolve([]),
                    typeof this.fetchAnnouncements === 'function' ? this.fetchAnnouncements() : Promise.resolve([]),
                    typeof this.fetchActivities === 'function' ? this.fetchActivities() : Promise.resolve([])
                ]);

                const isAwaitingReview = function (st) {
                    const s = String(st || '').toLowerCase();
                    if (isAdmin) {
                        return s.includes('executive');
                    }
                    if (role.includes('director')) {
                        return s.includes('director') || s === 'under review';
                    }
                    if (role.includes('council')) {
                        return s.includes('council');
                    }
                    if (role.includes('coordinator')) {
                        return s.includes('coordinator') || s === 'pending' || s === 'under review' || s.includes('submitted');
                    }
                    return false;
                };
                const isFacultyOutcome = function (st) {
                    const s = String(st || '').toLowerCase();
                    return s.includes('revision') || s.includes('approved') || s.includes('rejected') || s.includes('declined');
                };

                const items = [];
                if (Array.isArray(dbNotifs)) {
                    dbNotifs.forEach(function (n) {
                        items.push({
                            id: n.id,
                            message: n.message || 'New notification',
                            link: n.link || '',
                            time: n.time || (n.created_at ? String(n.created_at).slice(0, 10) : 'Recent'),
                            status: n.status || 'Unread',
                            isSynthetic: false
                        });
                    });
                }

                if (Array.isArray(resProjects)) {
                    resProjects.forEach(function (p) {
                        if (!p || p.archived_at) return;
                        const isPendingQueue = isResearchReviewer && isAwaitingReview(p.status) && matchesReviewerDept(p);
                        const isOwnOutcome = Boolean(uid && String(p.submitted_by) === String(uid) && isFacultyOutcome(p.status));
                        if (!isPendingQueue && !isOwnOutcome) return;
                        const key = 'res-' + p.id + '-' + String(p.status || '').replace(/\s+/g, '_');
                        items.push({
                            id: key,
                            message: (isOwnOutcome && !isPendingQueue ? 'Research proposal update: "' : (isResearchReviewer ? 'Research proposal submitted: "' : 'Research proposal update: "')) + (p.title || 'Untitled Research') + '" (' + (p.status || 'Pending') + ')',
                            link: 'research.html?open_modal=1#proposal-' + p.id,
                            time: p.created_at ? String(p.created_at).slice(0, 10) : 'Recent',
                            status: readKeys.has(key) ? 'Read' : 'Unread',
                            isSynthetic: true
                        });
                    });
                }

                if (Array.isArray(extProjects)) {
                    extProjects.forEach(function (e) {
                        if (!e || e.archived_at) return;
                        const isPendingQueue = isExtensionReviewer && isAwaitingReview(e.status) && matchesReviewerDept(e);
                        const isOwnOutcome = Boolean(uid && String(e.submitted_by) === String(uid) && isFacultyOutcome(e.status));
                        if (!isPendingQueue && !isOwnOutcome) return;
                        const key = 'ext-' + e.id + '-' + String(e.status || '').replace(/\s+/g, '_');
                        items.push({
                            id: key,
                            message: (isOwnOutcome && !isPendingQueue ? 'Extension proposal update: "' : (isExtensionReviewer ? 'Extension proposal submitted: "' : 'Extension proposal update: "')) + (e.project_title || e.title || 'Untitled Extension') + '" (' + (e.status || 'Pending') + ')',
                            link: 'extension.html?open_modal=1#project-' + e.id,
                            time: e.created_at ? String(e.created_at).slice(0, 10) : 'Recent',
                            status: readKeys.has(key) ? 'Read' : 'Unread',
                            isSynthetic: true
                        });
                    });
                }

                if (Array.isArray(anns)) {
                    const isAnnouncementForRole = function (ann) {
                        if (!role || isAdmin) return true;
                        if (uid && ann.posted_by && String(ann.posted_by) === String(uid)) return true;
                        const aud = String(ann.audience || 'All').trim().toLowerCase();
                        if (!aud || aud === 'all' || aud === 'everyone') return true;
                        if (aud === 'all faculty' || aud === 'general academic community' || aud === 'faculty') {
                            return role === 'faculty researcher' || role === 'researcher' || role === 'faculty extensionist' || role === 'extensionist';
                        }
                        if (aud === 'faculty researchers' || aud === 'faculty researcher' || aud === 'researchers') {
                            return role === 'faculty researcher' || role === 'researcher';
                        }
                        if (aud === 'faculty extensionists' || aud === 'faculty extensionist') {
                            return role === 'faculty extensionist' || role === 'extensionist';
                        }
                        if (aud === 'council' || aud === 'council research' || aud === 'other authorized users') {
                            return role === 'council research';
                        }
                        if (aud === 'research director') return role === 'research director';
                        if (aud === 'extension director') return role === 'extension director';
                        if (aud === 'directors') return role === 'research director' || role === 'extension director';
                        if (aud === 'research coordinators' || aud === 'riuh/coordinator research' || aud === 'research coordinator') {
                            return role === 'research coordinator';
                        }
                        if (aud === 'extension coordinators' || aud === 'riuh/coordinator extension' || aud === 'extension coordinator' || aud === 'extensionist coordinator') {
                            return role === 'extension coordinator';
                        }
                        if (aud === 'coordinators') return role === 'research coordinator' || role === 'extension coordinator';
                        if (aud === 'staff' || aud === 'ovpre staff') {
                            return isAdmin || role.includes('director') || role.includes('coordinator');
                        }
                        return false;
                    };
                    anns.forEach(function (a) {
                        if (!a || a.archived_at || String(a.status || '').toLowerCase() === 'archived') return;
                        if (!isAnnouncementForRole(a)) return;
                        const key = 'ann-' + a.id;
                        items.push({
                            id: key,
                            message: 'Announcement: "' + (a.title || 'New Announcement') + '"',
                            link: 'announcements.html',
                            time: a.created_at ? String(a.created_at).slice(0, 10) : 'Recent',
                            status: readKeys.has(key) ? 'Read' : 'Unread',
                            isSynthetic: true
                        });
                    });
                }

                const todayStr = new Date().toISOString().slice(0, 10);
                const canApproveActs = isAdmin || role.includes('director');
                if (Array.isArray(acts)) {
                    acts.forEach(function (act) {
                        if (!act || act.archived_at) return;
                        const approval = String(act.approval_status || 'Approved').toLowerCase();
                        if (approval === 'rejected') return;
                        const isPendingAct = (approval === 'pending');
                        const isCreator = Boolean(uid && act.created_by && String(act.created_by) === String(uid));
                        if (isPendingAct && !canApproveActs && !isCreator) return;
                        const endOrStart = String(act.date_to || act.date || act.end_date || act.start_date || act.activity_date || '').slice(0, 10);
                        if (endOrStart && endOrStart < todayStr) return;
                        const key = 'act-' + act.id + (isPendingAct ? '-pending' : '');
                        items.push({
                            id: key,
                            message: (isPendingAct ? 'Pending activity approval: "' : 'Upcoming activity: "') + (act.title || 'Scheduled Activity') + '"' + (endOrStart ? ' (' + endOrStart + ')' : ''),
                            link: 'activities.html?open_modal=1#activity-' + act.id,
                            time: act.date ? String(act.date).slice(0, 10) : (act.start_date ? String(act.start_date).slice(0, 10) : (act.created_at ? String(act.created_at).slice(0, 10) : 'Upcoming')),
                            status: readKeys.has(key) ? 'Read' : 'Unread',
                            isSynthetic: true
                        });
                    });
                }

                items.sort(function (a, b) {
                    if (a.status === 'Unread' && b.status !== 'Unread') return -1;
                    if (a.status !== 'Unread' && b.status === 'Unread') return 1;
                    return String(b.time || '').localeCompare(String(a.time || ''));
                });
                return items;
            } catch (err) {
                console.warn('[OVPRE Supabase] fetchLiveNotifications failed:', err.message);
                return [];
            }
        },

        getUnreadNotificationCount: async function (user) {
            const list = await this.fetchLiveNotifications(user);
            return Array.isArray(list) ? list.filter(function (n) { return n.status === 'Unread'; }).length : 0;
        },

        // --- SYSTEM ACTIVITY / AUDIT LOGS ---
        fetchAuditLogs: async function (limit) {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                let res = await client
                    .from('audit_logs')
                    .select('*, user:users!user_id(id, fullname, username, role)')
                    .order('id', { ascending: false })
                    .limit(limit || 100);
                if (res.error) {
                    res = await client
                        .from('audit_logs')
                        .select('*')
                        .order('id', { ascending: false })
                        .limit(limit || 100);
                }
                if (res.error) throw res.error;
                return res.data;
            } catch (err) {
                console.warn('[OVPRE Supabase] fetchAuditLogs failed:', err.message);
                return [];
            }
        },

        logAudit: async function (action) {
            if (!client || !action) return null;
            try {
                await sessionReadyPromise;
                const user = getCurrentUser();
                const numId = await this.resolveNumericUserId(user);
                const payload = {
                    user_id: numId,
                    action: String(action).slice(0, 250),
                    ip_address: 'Web Portal'
                };
                const { data, error } = await client.from('audit_logs').insert([payload]).select();
                if (error) throw error;
                return data ? data[0] : null;
            } catch (err) {
                console.warn('[OVPRE Supabase] logAudit failed:', err.message);
                return null;
            }
        },

        fetchSystemActivityEvents: async function (limit) {
            if (!client) return [];
            try {
                await sessionReadyPromise;
                const [auditRows, loginRes, reviewRes, resRows, extRows, docRows, annRows, actRows, userRows] = await Promise.all([
                    this.fetchAuditLogs(80),
                    client.from('login_history').select('*').order('id', { ascending: false }).limit(40).then(r => (r && !r.error ? r.data : [])).catch(() => []),
                    client.from('review_logs').select('*').order('id', { ascending: false }).limit(40).then(r => (r && !r.error ? r.data : [])).catch(() => []),
                    this.fetchResearchProjects(),
                    this.fetchExtensionProjects(),
                    this.fetchDocuments(),
                    this.fetchAnnouncements(),
                    this.fetchActivities(),
                    this.fetchUsers()
                ]);

                const userMap = {};
                if (Array.isArray(userRows)) {
                    userRows.forEach(u => {
                        if (u && u.id !== undefined) userMap[String(u.id)] = u;
                    });
                }

                const events = [];
                const seenKeys = new Set();
                const pushEvent = (evt) => {
                    const ts = evt.timestamp ? new Date(evt.timestamp).getTime() : 0;
                    const key = (evt.category || '') + '|' + (evt.action || '').toLowerCase() + '|' + (ts ? Math.floor(ts / 60000) : 0);
                    if (seenKeys.has(key)) return;
                    seenKeys.add(key);
                    events.push({
                        id: evt.id || key,
                        userId: (evt.userId !== undefined && evt.userId !== null) ? evt.userId : null,
                        userName: evt.userName || 'System User',
                        userRole: evt.userRole || 'Institutional Account',
                        action: evt.action || 'System action recorded',
                        category: evt.category || 'Admin',
                        ipAddress: evt.ipAddress || 'Web Portal',
                        link: evt.link || '',
                        timestamp: evt.timestamp || new Date().toISOString()
                    });
                };

                const inferCategory = (actStr, fallbackCat) => {
                    if (fallbackCat) return fallbackCat;
                    const s = String(actStr || '').toLowerCase();
                    if (s.includes('research')) return 'Research';
                    if (s.includes('extension')) return 'Extension';
                    if (s.includes('login') || s.includes('signed in') || s.includes('sign-in') || s.includes('auth') || s.includes('user account')) return 'Auth';
                    return 'Admin';
                };

                if (Array.isArray(auditRows)) {
                    auditRows.forEach(log => {
                        const uObj = (log.user && typeof log.user === 'object') ? log.user : (log.user_id ? userMap[String(log.user_id)] : null);
                        pushEvent({
                            id: 'audit-' + log.id,
                            userId: (log.user_id !== undefined && log.user_id !== null) ? log.user_id : (uObj && uObj.id ? uObj.id : null),
                            userName: (uObj && (uObj.fullname || uObj.username)) || (log.user_id ? 'User #' + log.user_id : 'System Administrator'),
                            userRole: (uObj && uObj.role) || 'Audit Trail',
                            action: log.action,
                            category: inferCategory(log.action),
                            ipAddress: log.ip_address || 'Web Portal',
                            timestamp: log.created_at
                        });
                    });
                }

                if (Array.isArray(loginRes)) {
                    loginRes.forEach(lh => {
                        const uObj = lh.user_id ? userMap[String(lh.user_id)] : null;
                        pushEvent({
                            id: 'login-' + lh.id,
                            userId: lh.user_id || (uObj && uObj.id) || null,
                            userName: (uObj && (uObj.fullname || uObj.username)) || lh.username || 'Portal User',
                            userRole: (uObj && uObj.role) || 'Session Auth',
                            action: 'Session login (' + (lh.status || 'Success') + ')',
                            category: 'Auth',
                            ipAddress: lh.ip_address || 'Web Portal',
                            timestamp: lh.created_at
                        });
                    });
                }

                if (Array.isArray(reviewRes)) {
                    reviewRes.forEach(rv => {
                        const uObj = rv.user_id ? userMap[String(rv.user_id)] : null;
                        const isExt = String(rv.entity_type || '').toLowerCase().includes('extension');
                        const isRes = String(rv.entity_type || '').toLowerCase().includes('research');
                        pushEvent({
                            id: 'rev-' + rv.id,
                            userId: rv.user_id || (uObj && uObj.id) || null,
                            userName: (uObj && (uObj.fullname || uObj.username)) || 'Reviewer',
                            userRole: (uObj && uObj.role) || 'Evaluation Committee',
                            action: (rv.action || 'Reviewed') + (rv.remarks ? ' - ' + String(rv.remarks).slice(0, 80) : ''),
                            category: isExt ? 'Extension' : (isRes ? 'Research' : 'Admin'),
                            link: isExt ? 'extension.html' : (isRes ? 'research.html' : ''),
                            ipAddress: 'Web Portal',
                            timestamp: rv.created_at
                        });
                    });
                }

                if (Array.isArray(resRows)) {
                    resRows.forEach(r => {
                        const sub = (r.submitter && typeof r.submitter === 'object') ? r.submitter : (r.submitted_by ? userMap[String(r.submitted_by)] : null);
                        const deptCode = (sub && sub.department_id && this._deptCodeById && this._deptCodeById[sub.department_id]) || '';
                        pushEvent({
                            id: 'res-sub-' + r.id,
                            userId: r.submitted_by || (sub && sub.id) || null,
                            userName: (sub && sub.fullname) || r.researchers || 'Faculty Researcher',
                            userRole: 'Faculty Researcher' + (deptCode ? ' (' + deptCode + ')' : ''),
                            action: 'Submitted Research Proposal: ' + (r.title || 'Untitled Research'),
                            category: 'Research',
                            link: 'research.html#proposal-' + r.id,
                            ipAddress: 'Cloud Sync',
                            timestamp: r.created_at
                        });
                        if (r.coordinator_reviewed_at) {
                            pushEvent({
                                id: 'res-coord-' + r.id,
                                userName: r.coordinator_name || ('RIUH/COORDINATOR' + (deptCode ? ' ' + deptCode : '')),
                                userRole: 'Research Coordinator',
                                action: 'Screened / Endorsed Research: ' + (r.title || ''),
                                category: 'Research',
                                link: 'research.html#proposal-' + r.id,
                                ipAddress: 'Cloud Sync',
                                timestamp: r.coordinator_reviewed_at
                            });
                        }
                        if (r.council_reviewed_at) {
                            pushEvent({
                                id: 'res-council-' + r.id,
                                userName: r.council_name || 'COUNCIL Research',
                                userRole: 'COUNCIL Research',
                                action: 'COUNCIL Research Endorsed: ' + (r.title || ''),
                                category: 'Research',
                                link: 'research.html#proposal-' + r.id,
                                ipAddress: 'Cloud Sync',
                                timestamp: r.council_reviewed_at
                            });
                        }
                        if (r.director_reviewed_at) {
                            pushEvent({
                                id: 'res-dir-' + r.id,
                                userName: r.director_name || 'Research Director',
                                userRole: 'Research Director',
                                action: 'Director Evaluation (' + (r.status || 'Reviewed') + '): ' + (r.title || ''),
                                category: 'Research',
                                link: 'research.html#proposal-' + r.id,
                                ipAddress: 'Cloud Sync',
                                timestamp: r.director_reviewed_at
                            });
                        }
                        if (r.executive_approved_at) {
                            pushEvent({
                                id: 'res-exec-' + r.id,
                                userName: r.executive_name || 'Super Administrator',
                                userRole: 'Executive Approval',
                                action: 'Executive Final Approval: ' + (r.title || ''),
                                category: 'Research',
                                link: 'research.html#proposal-' + r.id,
                                ipAddress: 'Cloud Sync',
                                timestamp: r.executive_approved_at
                            });
                        }
                    });
                }

                if (Array.isArray(extRows)) {
                    extRows.forEach(e => {
                        const sub = (e.submitter && typeof e.submitter === 'object') ? e.submitter : (e.submitted_by ? userMap[String(e.submitted_by)] : null);
                        const deptCode = (sub && sub.department_id && this._deptCodeById && this._deptCodeById[sub.department_id]) || '';
                        const title = e.project_title || e.title || 'Untitled Extension Project';
                        pushEvent({
                            id: 'ext-sub-' + e.id,
                            userId: e.submitted_by || (sub && sub.id) || null,
                            userName: (sub && sub.fullname) || e.coordinator || 'Faculty Extensionist',
                            userRole: 'Faculty Extensionist' + (deptCode ? ' (' + deptCode + ')' : ''),
                            action: 'Submitted Extension Project: ' + title,
                            category: 'Extension',
                            link: 'extension.html#project-' + e.id,
                            ipAddress: 'Cloud Sync',
                            timestamp: e.created_at
                        });
                        if (e.coordinator_reviewed_at) {
                            pushEvent({
                                id: 'ext-coord-' + e.id,
                                userName: e.coordinator_name || ('Extensionist COORDINATOR' + (deptCode ? ' ' + deptCode : '')),
                                userRole: 'Extension Coordinator',
                                action: 'Screened / Endorsed Extension: ' + title,
                                category: 'Extension',
                                link: 'extension.html#project-' + e.id,
                                ipAddress: 'Cloud Sync',
                                timestamp: e.coordinator_reviewed_at
                            });
                        }
                        if (e.director_reviewed_at) {
                            pushEvent({
                                id: 'ext-dir-' + e.id,
                                userName: e.director_name || 'Extension Director',
                                userRole: 'Extension Director',
                                action: 'Director Evaluation (' + (e.status || 'Reviewed') + '): ' + title,
                                category: 'Extension',
                                link: 'extension.html#project-' + e.id,
                                ipAddress: 'Cloud Sync',
                                timestamp: e.director_reviewed_at
                            });
                        }
                        if (e.executive_approved_at) {
                            pushEvent({
                                id: 'ext-exec-' + e.id,
                                userName: e.executive_name || 'Super Administrator',
                                userRole: 'Executive Approval',
                                action: 'Executive Final Approval: ' + title,
                                category: 'Extension',
                                link: 'extension.html#project-' + e.id,
                                ipAddress: 'Cloud Sync',
                                timestamp: e.executive_approved_at
                            });
                        }
                    });
                }

                if (Array.isArray(docRows)) {
                    docRows.forEach(d => {
                        const uObj = d.uploaded_by ? userMap[String(d.uploaded_by)] : null;
                        const catId = Number(d.category_id);
                        const docCat = catId === 1 ? 'Research' : (catId === 3 ? 'Extension' : 'Admin');
                        pushEvent({
                            id: 'doc-' + d.id,
                            userId: d.uploaded_by || (uObj && uObj.id) || null,
                            userName: (uObj && uObj.fullname) || d.author || 'Repository User',
                            userRole: (uObj && uObj.role) || 'Document Uploader',
                            action: 'Filed Document Record (' + (d.status || 'Pending') + '): ' + (d.title || d.original_filename || 'Record'),
                            category: docCat,
                            link: 'admin-documents.html',
                            ipAddress: 'Cloud Sync',
                            timestamp: d.updated_at || d.created_at || d.submission_date
                        });
                    });
                }

                if (Array.isArray(annRows)) {
                    annRows.forEach(a => {
                        const uObj = a.posted_by ? userMap[String(a.posted_by)] : null;
                        pushEvent({
                            id: 'ann-' + a.id,
                            userId: a.posted_by || (uObj && uObj.id) || null,
                            userName: (uObj && uObj.fullname) || 'OVPRE Administration',
                            userRole: (uObj && uObj.role) || 'Announcements',
                            action: 'Published Announcement: ' + (a.title || 'Notice'),
                            category: 'Admin',
                            link: 'announcements.html',
                            ipAddress: 'Cloud Sync',
                            timestamp: a.updated_at || a.created_at
                        });
                    });
                }

                if (Array.isArray(actRows)) {
                    actRows.forEach(act => {
                        const uObj = act.created_by ? userMap[String(act.created_by)] : null;
                        pushEvent({
                            id: 'act-' + act.id,
                            userId: act.created_by || (uObj && uObj.id) || null,
                            userName: (uObj && uObj.fullname) || 'Calendar Coordinator',
                            userRole: (uObj && uObj.role) || 'Calendar of Activities',
                            action: 'Activity (' + (act.approval_status || 'Approved') + '): ' + (act.title || 'Event'),
                            category: 'Admin',
                            link: 'activities.html',
                            ipAddress: 'Cloud Sync',
                            timestamp: act.updated_at || act.created_at || act.date
                        });
                    });
                }

                events.sort((a, b) => {
                    const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
                    const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
                    return tb - ta;
                });

                return events.slice(0, limit || 150);
            } catch (err) {
                console.warn('[OVPRE Supabase] fetchSystemActivityEvents failed:', err.message);
                return [];
            }
        },

        fetchMyRecentActivity: async function (userObj, limit) {
            if (!client) return [];
            try {
                const u = userObj || getCurrentUser();
                const numId = await this.resolveNumericUserId(u);
                const myName = String((u && u.fullname) || '').trim().toLowerCase();
                const myUsername = String((u && u.username) || '').trim().toLowerCase();
                const myRole = String((u && u.role) || '').trim();
                const isResearchOnly = (myRole === 'Research Director' || myRole === 'Research Coordinator' || myRole === 'COUNCIL Research' || myRole === 'Faculty Researcher' || myRole === 'Researcher');
                const isExtensionOnly = (myRole === 'Extension Director' || myRole === 'Extension Coordinator' || myRole === 'Faculty Extensionist' || myRole === 'Extensionist');
                const isFaculty = (myRole === 'Faculty Researcher' || myRole === 'Researcher' || myRole === 'Faculty Extensionist' || myRole === 'Extensionist');
                const genericLabels = new Set([
                    'system user', 'system administrator', 'super administrator', 'portal user',
                    'reviewer', 'faculty researcher', 'faculty extensionist', 'research director',
                    'extension director', 'council research', 'repository user', 'ovpre administration',
                    'calendar coordinator', 'research coordinator', 'extension coordinator'
                ]);

                const allEvents = await this.fetchSystemActivityEvents(220);
                const mine = (allEvents || []).filter(evt => {
                    if (!evt) return false;
                    if (isResearchOnly && evt.category === 'Extension') return false;
                    if (isExtensionOnly && evt.category === 'Research') return false;

                    if (numId != null && evt.userId != null && String(evt.userId) === String(numId)) {
                        return true;
                    }
                    const evtName = String(evt.userName || '').trim().toLowerCase();
                    if (!evtName || genericLabels.has(evtName)) return false;
                    if (myName && (evtName === myName || evtName.startsWith(myName + ' ('))) return true;
                    if (myUsername && myUsername.length >= 3 && (evtName === myUsername || evtName.startsWith(myUsername + ' ('))) return true;
                    return false;
                }).map(evt => {
                    if (isFaculty && evt.link && evt.link.includes('admin-documents.html')) {
                        return Object.assign({}, evt, { link: '' });
                    }
                    return evt;
                });

                return mine.slice(0, limit || 40);
            } catch (err) {
                console.warn('[OVPRE Supabase] fetchMyRecentActivity failed:', err.message);
                return [];
            }
        },

        // --- FILE STORAGE UPLOAD ---
        uploadDocument: async function (file, folder) {
            if (!client || !file) return null;
            this.lastError = '';
            try {
                await sessionReadyPromise;
                const cleanName = Date.now() + '_' + file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
                const filePath = (folder ? folder + '/' : '') + cleanName;
                const { data, error } = await client.storage
                    .from(SUPABASE_CONFIG.storageBucket)
                    .upload(filePath, file, { cacheControl: '3600', upsert: true, contentType: file.type || undefined });
                if (error) throw error;
                const { data: publicData } = client.storage
                    .from(SUPABASE_CONFIG.storageBucket)
                    .getPublicUrl(filePath);
                const publicUrl = (publicData && publicData.publicUrl) || '';
                if (publicUrl) this._urlAvailabilityCache.set(publicUrl, true);
                return {
                    path: filePath,
                    url: publicUrl
                };
            } catch (err) {
                console.warn('[OVPRE Supabase] uploadDocument failed:', err.message);
                this.lastError = err.message || 'Storage upload failed';
                return null;
            }
        },

        // Persist high-level workflow actions to audit_logs automatically
        broadcastChange: function (table, eventType, record, meta) {
            try {
                if (!meta || !meta.actionText) return;
                const label = meta.title ? (meta.actionText + ': ' + meta.title) : meta.actionText;
                const prefix = String(table || '').includes('research')
                    ? '[Research] '
                    : (String(table || '').includes('extension') ? '[Extension] ' : '');
                this.logAudit(prefix + label);
            } catch (e) {}
        },

        handleIncomingRealtimeEvent: function () {
            // Live Realtime handling disabled
        },

        // Background Remote Sync helpers that seamlessly merge cloud records into localStorage
        syncResearchProjects: async function (callback) {
            const data = await this.fetchResearchProjects();
            if (data && Array.isArray(data) && data.length) {
                const mapped = data.map(this.mapResearchToLocal);
                try {
                    let localList = (window.OVPRE && OVPRE.store) ? OVPRE.store.get('ovpre_research_projects', []) : [];
                    // Merge Supabase records with local, updating existing IDs
                    mapped.forEach(cloudItem => {
                        const idx = localList.findIndex(p => p.id === cloudItem.id);
                        if (idx !== -1) {
                            localList[idx] = Object.assign({}, localList[idx], cloudItem);
                        } else {
                            localList.unshift(cloudItem);
                        }
                    });
                    if (window.OVPRE && OVPRE.store) OVPRE.store.set('ovpre_research_projects', localList);
                } catch (e) {}

                if (typeof window.renderTable === 'function' && window.location.pathname.includes('research.html')) {
                    window.renderTable();
                }
                if (typeof callback === 'function') callback(data);
            }
        },

        syncExtensionProjects: async function (callback) {
            const data = await this.fetchExtensionProjects();
            if (data && Array.isArray(data) && data.length) {
                const mapped = data.map(this.mapExtensionToLocal);
                try {
                    let localList = (window.OVPRE && OVPRE.store) ? OVPRE.store.get('ovpre_extension_projects', []) : [];
                    mapped.forEach(cloudItem => {
                        const idx = localList.findIndex(p => p.id === cloudItem.id);
                        if (idx !== -1) {
                            localList[idx] = Object.assign({}, localList[idx], cloudItem);
                        } else {
                            localList.unshift(cloudItem);
                        }
                    });
                    if (window.OVPRE && OVPRE.store) OVPRE.store.set('ovpre_extension_projects', localList);
                } catch (e) {}

                if (typeof window.renderTable === 'function' && window.location.pathname.includes('extension.html')) {
                    window.renderTable();
                }
                if (typeof callback === 'function') callback(data);
            }
        },

        syncAnnouncements: async function (callback) {
            const data = await this.fetchAnnouncements();
            if (data && Array.isArray(data) && data.length) {
                const mapped = data.map(this.mapAnnouncementToLocal);
                try {
                    let localList = (window.OVPRE && OVPRE.store) ? OVPRE.store.get('ovpre_announcements', []) : [];
                    mapped.forEach(cloudItem => {
                        const idx = localList.findIndex(a => a.id === cloudItem.id);
                        if (idx !== -1) {
                            localList[idx] = Object.assign({}, localList[idx], cloudItem);
                        } else {
                            localList.unshift(cloudItem);
                        }
                    });
                    if (window.OVPRE && OVPRE.store) OVPRE.store.set('ovpre_announcements', localList);
                } catch (e) {}

                if (typeof window.renderAnnouncements === 'function' && window.location.pathname.includes('announcements.html')) {
                    window.renderAnnouncements();
                }
                if (typeof callback === 'function') callback(data);
            }
        },

        initRealtimeHub: function () {
            // Live Realtime disabled
            const badge = document.getElementById('ovpreRealtimeBadge');
            if (badge) badge.remove();
        },

        // --- USERS & AUTHENTICATION ---
        _deptCodeById: {
            1: 'CCST',
            2: 'COE',
            3: 'CONAHS',
            4: 'CAS',
            5: 'CBA',
            6: 'CHK',
            7: 'CTE',
            8: 'CTHM',
            9: 'COA'
        },

        _deptNameById: {
            1: 'College of Computer Studies and Technology',
            2: 'College of Engineering',
            3: 'College of Nursing and Allied Health Sciences',
            4: 'College of Arts and Sciences',
            5: 'College of Business Administration',
            6: 'College of Human Kinetics',
            7: 'College of Teacher Education',
            8: 'College of Tourism and Hospitality Management',
            9: 'College of Accountancy'
        },

        collegeToDeptId: function (val) {
            if (!val) return null;
            if (/^\d+$/.test(String(val).trim())) return Number(val);
            const upper = String(val).toUpperCase(); if (upper.includes('CPE') || upper.includes('PHYSICAL EDUCATION') || upper.includes('HUMAN KINETICS')) return 6;
            for (const [id, code] of Object.entries(this._deptCodeById)) {
                if (upper.includes(code)) return Number(id);
            }
            for (const [id, name] of Object.entries(this._deptNameById)) {
                if (upper.includes(name.toUpperCase())) return Number(id);
            }
            return null;
        },

        mapUserToLocal: function (u) {
            if (!u) return null;
            const deptId = u.department_id ? Number(u.department_id) : null;
            const code = (deptId && this._deptCodeById[deptId]) || u.college || 'Institutional';
            const deptName = (deptId && this._deptNameById[deptId]) || u.department || code;
            return {
                id: u.id,
                auth_user_id: u.auth_user_id || null,
                fullname: u.fullname || u.username || 'User',
                username: u.username || (u.email ? u.email.split('@')[0] : 'user'),
                email: u.email || '',
                role: u.role || 'Researcher',
                department_id: deptId,
                college: code,
                department: deptName,
                status: u.status || 'Active',
                last_seen_at: u.last_seen_at || null,
                created_at: u.created_at ? String(u.created_at).slice(0, 10) : new Date().toISOString().slice(0, 10),
                profile_photo: u.profile_photo || '',
                is_registered: true
            };
        },

        findUserByIdentifier: async function (identifier) {
            if (!client || !identifier) return null;
            const clean = String(identifier).trim();
            try {
                const col = clean.includes('@') ? 'email' : 'username';
                const { data, error } = await client
                    .from('users')
                    .select('id, auth_user_id, fullname, username, email, role, department_id, status, created_at, profile_photo')
                    .ilike(col, clean)
                    .is('deleted_at', null)
                    .limit(1);
                if (!error && data && data.length) {
                    return this.mapUserToLocal(data[0]);
                }

                // Pre-login fallback via safe SECURITY DEFINER RPC (works even when anon SELECT is blocked by RLS)
                const { data: statusInfo, error: statusErr } = await client.rpc('check_login_identifier_status', {
                    p_identifier: clean
                });
                if (!statusErr && statusInfo && statusInfo.email) {
                    return {
                        username: statusInfo.username || (clean.includes('@') ? clean.split('@')[0] : clean),
                        email: String(statusInfo.email).trim(),
                        status: statusInfo.status || ''
                    };
                }

                const { data: rpcEmail, error: rpcErr } = await client.rpc('resolve_login_email', {
                    p_identifier: clean
                });
                if (!rpcErr && rpcEmail) {
                    return {
                        username: clean.includes('@') ? clean.split('@')[0] : clean,
                        email: String(rpcEmail).trim()
                    };
                }
                return null;
            } catch (err) {
                console.warn('[OVPRE Supabase] findUserByIdentifier failed:', err.message);
                return null;
            }
        },

        getMyLoginProfile: async function (authUserId, email) {
            if (!client) return null;
            try {
                const { data: rpcProf, error: rpcErr } = await client.rpc('get_my_login_profile');
                if (!rpcErr && rpcProf && rpcProf.email) {
                    return this.mapUserToLocal(rpcProf);
                }
            } catch (e) {}
            try {
                let q = client
                    .from('users')
                    .select('id, auth_user_id, fullname, username, email, role, department_id, status, created_at, profile_photo')
                    .is('deleted_at', null);
                if (authUserId) {
                    q = q.eq('auth_user_id', authUserId);
                } else if (email) {
                    q = q.ilike('email', String(email).trim());
                }
                const { data, error } = await q.limit(1);
                if (!error && data && data.length) {
                    return this.mapUserToLocal(data[0]);
                }
            } catch (e) {}
            if (email) {
                return await this.findUserByIdentifier(email);
            }
            return null;
        },

        fetchUsers: async function () {
            if (!client) return null;
            this.lastUsersError = null;
            try {
                await sessionReadyPromise;
                const { data, error } = await client
                    .from('users')
                    .select('id, auth_user_id, fullname, username, email, role, department_id, status, created_at, profile_photo')
                    .is('deleted_at', null)
                    .order('id', { ascending: true });
                if (error) {
                    this.lastUsersError = error.message;
                    throw error;
                }
                return (data || []).map(u => this.mapUserToLocal(u));
            } catch (err) {
                this.lastUsersError = this.lastUsersError || err.message;
                console.warn('[OVPRE Supabase] fetchUsers failed:', err.message);
                return null;
            }
        },

        getSessionStatus: async function () {
            if (!client || !client.auth) return { hasSession: false, email: null, uid: null };
            try {
                await sessionReadyPromise;
                const { data } = await client.auth.getSession();
                const user = data && data.session ? data.session.user : null;
                return {
                    hasSession: Boolean(data && data.session),
                    email: user ? user.email : null,
                    uid: user ? user.id : null
                };
            } catch (e) {
                return { hasSession: false, email: null, uid: null };
            }
        },

        registerUser: async function (payload) {
            if (!client) return { user: null, session: null, error: new Error('Supabase client not ready') };
            try {
                const deptId = this.collegeToDeptId(payload.department_id || payload.department || payload.college);
                const { data: authData, error: authError } = await client.auth.signUp({
                    email: payload.email,
                    password: payload.password,
                    options: {
                        data: {
                            fullname: payload.fullname,
                            username: payload.username,
                            role: payload.role,
                            department_id: deptId
                        }
                    }
                });
                if (authError) {
                    return { user: null, session: null, error: authError };
                }

                const authUser = authData ? authData.user : null;
                const row = {
                    auth_user_id: authUser ? authUser.id : null,
                    fullname: payload.fullname,
                    username: payload.username,
                    email: payload.email,
                    phone: payload.phone || null,
                    gender: payload.gender || null,
                    birthday: payload.birthday || null,
                    role: payload.role,
                    department_id: deptId,
                    status: payload.status || 'Active'
                };

                let dbUser = null;
                let lastDbErr = null;
                if (authUser && authUser.id) {
                    const { data: rpcRow, error: rpcErr } = await client.rpc('register_user_profile', {
                        p_auth_user_id: authUser.id,
                        p_fullname: payload.fullname,
                        p_username: payload.username,
                        p_email: payload.email,
                        p_phone: payload.phone || null,
                        p_gender: payload.gender || null,
                        p_birthday: payload.birthday || null,
                        p_role: payload.role,
                        p_department_id: deptId,
                        p_status: payload.status || 'Active'
                    });
                    if (!rpcErr && rpcRow) {
                        dbUser = this.mapUserToLocal(rpcRow);
                    } else if (rpcErr) {
                        lastDbErr = rpcErr;
                        console.warn('[OVPRE Supabase] register_user_profile RPC notice:', rpcErr.message);
                    }
                }

                if (!dbUser) {
                    const { data: inserted, error: dbError } = await client
                        .from('users')
                        .insert([row])
                        .select();
                    if (!dbError && inserted && inserted.length) {
                        dbUser = this.mapUserToLocal(inserted[0]);
                    } else if (dbError) {
                        lastDbErr = dbError;
                        console.warn('[OVPRE Supabase] users table insert notice:', dbError.message);
                    }
                }

                if (!dbUser && lastDbErr) {
                    return { user: null, session: null, error: lastDbErr };
                }

                return {
                    user: dbUser || {
                        id: authUser ? authUser.id : Date.now(),
                        auth_user_id: authUser ? authUser.id : null,
                        fullname: payload.fullname,
                        username: payload.username,
                        email: payload.email,
                        role: payload.role,
                        department_id: deptId,
                        college: (deptId && this._deptCodeById[deptId]) || 'Institutional',
                        department: payload.department || '',
                        status: payload.status || 'Active',
                        created_at: new Date().toISOString().slice(0, 10),
                        is_registered: true
                    },
                    session: authData ? authData.session : null,
                    error: null
                };
            } catch (err) {
                console.warn('[OVPRE Supabase] registerUser failed:', err.message);
                return { user: null, session: null, error: err };
            }
        },

        updateUser: async function (id, updates) {
            if (!client) return null;
            this.lastError = null;
            try {
                await sessionReadyPromise;
                const payload = Object.assign({}, updates);
                if (payload.college !== undefined && payload.department_id === undefined) {
                    payload.department_id = this.collegeToDeptId(payload.college);
                    delete payload.college;
                }
                const { data, error } = await client
                    .from('users')
                    .update(payload)
                    .eq('id', id)
                    .select();
                if (error) throw error;
                if (!data || !data.length) {
                    this.lastError = 'No user row updated (verify Super Admin Supabase Auth session & permissions).';
                    return null;
                }
                this.logAudit('Updated user account #' + id + (payload.status ? ' (status: ' + payload.status + ')' : (payload.role ? ' (role: ' + payload.role + ')' : '')));
                return this.mapUserToLocal(data[0]);
            } catch (err) {
                this.lastError = err.message || 'Failed to update user';
                console.warn('[OVPRE Supabase] updateUser failed:', err.message);
                return null;
            }
        },

        pingPresence: async function () {
            if (!client) return null;
            try {
                await sessionReadyPromise;
                const { data, error } = await client.rpc('ping_my_presence');
                if (!error && data) return data;
                const user = getCurrentUser();
                const numId = await this.resolveNumericUserId(user);
                if (numId) {
                    const ts = new Date().toISOString();
                    await client.from('users').update({ last_seen_at: ts }).eq('id', numId);
                    return ts;
                }
            } catch (err) {}
            return null;
        },

        fetchOnlineDirectory: async function () {
            if (!client) return [];
            try {
                await sessionReadyPromise;
                const { data, error } = await client.rpc('get_visible_online_directory');
                if (!error && Array.isArray(data)) {
                    return data.map(u => {
                        const deptId = u.department_id ? Number(u.department_id) : null;
                        const code = (deptId && this._deptCodeById[deptId]) || 'Institutional';
                        const deptName = (deptId && this._deptNameById[deptId]) || code;
                        return {
                            id: u.id,
                            fullname: u.fullname || u.username || 'User',
                            username: u.username || '',
                            role: u.role || 'Researcher',
                            department_id: deptId,
                            college: code,
                            department: deptName,
                            status: u.status || 'Active',
                            last_seen_at: u.last_seen_at || null
                        };
                    });
                }
            } catch (err) {}
            try {
                const fallbackUsers = await this.fetchUsers();
                return Array.isArray(fallbackUsers) ? fallbackUsers.filter(u => String(u.status || 'Active').toLowerCase() === 'active') : [];
            } catch (e) {
                return [];
            }
        },

        filterVisiblePresencePeers: function (peers, currentUser) {
            const list = Array.isArray(peers) ? peers : [];
            const cu = currentUser || getCurrentUser();
            const normDept = normalizeDeptCode;
            function normalizeRoleInner(r) {
                const lower = String(r || '').trim().toLowerCase();
                if (!lower) return '';
                if (lower === 'super admin' || lower.includes('super')) return 'Super Admin';
                if (lower.includes('ovpre') || lower.includes('secretariat')) return 'OVPRE Admin';
                if (lower.includes('research') && lower.includes('director')) return 'Research Director';
                if (lower.includes('extension') && lower.includes('director')) return 'Extension Director';
                if (lower.includes('council') && lower.includes('research')) return 'COUNCIL Research';
                if ((lower.includes('research') && lower.includes('coord')) || (lower.includes('riuh') && lower.includes('research'))) return 'Research Coordinator';
                if ((lower.includes('extension') && lower.includes('coord')) || (lower.includes('riuh') && lower.includes('extension'))) return 'Extension Coordinator';
                if (lower.includes('extension')) return 'Faculty Extensionist';
                if (lower.includes('research') || lower.includes('faculty')) return 'Faculty Researcher';
                return String(r || '').trim();
            }

            const viewerRole = normalizeRoleInner((cu && cu.role) || '');
            const viewerDept = normDept((cu && (cu.college || cu.department)) || '');
            const viewerId = cu && cu.id ? String(cu.id) : '';
            const viewerUsername = String((cu && cu.username) || '').trim().toLowerCase();

            return list.filter(p => {
                if (!p) return false;
                const pId = p.id !== undefined && p.id !== null ? String(p.id) : '';
                const pUser = String(p.username || '').trim().toLowerCase();
                if ((viewerId && pId && pId === viewerId) || (viewerUsername && pUser && pUser === viewerUsername)) {
                    return true;
                }
                const peerRole = normalizeRoleInner(p.role || '');
                const peerDept = normDept(p.college || p.department || '');
                const isAdminPeer = (peerRole === 'Super Admin' || peerRole === 'OVPRE Admin');
                const sameCollege = (!viewerDept || !peerDept || peerDept === 'INSTITUTIONAL' || peerDept === viewerDept);

                if (viewerRole === 'Super Admin' || viewerRole === 'OVPRE Admin') {
                    return true;
                }
                if (viewerRole === 'Research Director') {
                    return isAdminPeer || peerRole === 'Research Director' || peerRole === 'COUNCIL Research' || peerRole === 'Research Coordinator' || peerRole === 'Faculty Researcher';
                }
                if (viewerRole === 'Extension Director') {
                    return isAdminPeer || peerRole === 'Extension Director' || peerRole === 'Extension Coordinator' || peerRole === 'Faculty Extensionist';
                }
                if (viewerRole === 'Research Coordinator' || viewerRole === 'COUNCIL Research') {
                    if (isAdminPeer || peerRole === 'Research Director') return true;
                    if (peerRole === 'Research Coordinator' || peerRole === 'COUNCIL Research' || peerRole === 'Faculty Researcher') {
                        return sameCollege;
                    }
                    return false;
                }
                if (viewerRole === 'Extension Coordinator') {
                    if (isAdminPeer || peerRole === 'Extension Director') return true;
                    if (peerRole === 'Extension Coordinator' || peerRole === 'Faculty Extensionist') {
                        return sameCollege;
                    }
                    return false;
                }
                if (viewerRole === 'Faculty Researcher') {
                    if (isAdminPeer || peerRole === 'Research Director') return true;
                    if (peerRole === 'Research Coordinator' || peerRole === 'COUNCIL Research') {
                        return sameCollege;
                    }
                    return false;
                }
                if (viewerRole === 'Faculty Extensionist') {
                    if (isAdminPeer || peerRole === 'Extension Director') return true;
                    if (peerRole === 'Extension Coordinator') {
                        return sameCollege;
                    }
                    return false;
                }
                return isAdminPeer;
            });
        },

        renderRealtimeBadge: function () {
            const badge = document.getElementById('ovpreRealtimeBadge');
            if (badge) badge.remove();
        }
    });

    // Hybrid Online Presence Engine (Supabase Realtime Presence + last_seen_at Heartbeat)
    (function initHybridPresence() {
        const listeners = new Set();
        let realtimeOnlineMap = new Map();
        let directoryCache = [];
        let presenceChannel = null;
        let started = false;

        function getPresenceKey(u) {
            if (!u) return '';
            if (u.id && /^\d+$/.test(String(u.id))) return 'uid:' + String(u.id);
            if (u.username) return 'uname:' + String(u.username).trim().toLowerCase();
            if (u.email) return 'email:' + String(u.email).trim().toLowerCase();
            return 'role:' + String(u.fullname || u.role || 'user').trim().toLowerCase();
        }

        function isRecentTimestamp(ts, windowMs) {
            if (!ts) return false;
            const t = new Date(ts).getTime();
            if (isNaN(t)) return false;
            return (Date.now() - t) <= (windowMs || 90000);
        }

        function formatLastSeen(ts, isOnlineNow) {
            if (isOnlineNow) return 'Online now';
            if (!ts) return 'Offline';
            const t = new Date(ts).getTime();
            if (isNaN(t)) return 'Offline';
            const sec = Math.max(0, Math.floor((Date.now() - t) / 1000));
            if (sec < 90) return 'Online now';
            if (sec < 3600) return 'Last seen ' + Math.floor(sec / 60) + 'm ago';
            if (sec < 86400) return 'Last seen ' + Math.floor(sec / 3600) + 'h ago';
            const dt = new Date(t);
            return 'Last seen ' + dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
        }

        function mergeDirectoryAndRealtime() {
            const cu = getCurrentUser();
            const map = new Map();

            const upsert = (entry, fromRealtime) => {
                if (!entry) return;
                const key = getPresenceKey(entry);
                if (!key) return;
                const existing = map.get(key) || {};
                const mergedLastSeen = fromRealtime
                    ? new Date().toISOString()
                    : (entry.last_seen_at || existing.last_seen_at || null);
                const rtFlag = Boolean(fromRealtime || existing.realtimeOnline);
                const online = Boolean(rtFlag || isRecentTimestamp(mergedLastSeen, 90000));
                map.set(key, {
                    id: entry.id || existing.id || null,
                    fullname: entry.fullname || existing.fullname || 'Portal User',
                    username: entry.username || existing.username || '',
                    role: entry.role || existing.role || 'Researcher',
                    college: entry.college || existing.college || 'Institutional',
                    department: entry.department || existing.department || '',
                    status: entry.status || existing.status || 'Active',
                    last_seen_at: mergedLastSeen,
                    realtimeOnline: rtFlag,
                    isOnline: online
                });
            };

            directoryCache.forEach(u => upsert(u, false));
            realtimeOnlineMap.forEach(u => upsert(u, true));
            if (cu && (cu.logged_in || cu.username || cu.role)) {
                upsert(Object.assign({}, cu, { status: 'Active' }), true);
            }

            const arr = Array.from(map.values());
            arr.sort((a, b) => {
                if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
                const ta = a.last_seen_at ? new Date(a.last_seen_at).getTime() : 0;
                const tb = b.last_seen_at ? new Date(b.last_seen_at).getTime() : 0;
                if (tb !== ta) return tb - ta;
                return String(a.fullname || '').localeCompare(String(b.fullname || ''));
            });
            return arr;
        }

        function notifyListeners() {
            const all = mergeDirectoryAndRealtime();
            const visible = OVPRE_SUPABASE.filterVisiblePresencePeers(all, getCurrentUser());
            listeners.forEach(fn => {
                try { fn({ all, visible }); } catch (e) {}
            });
        }

        function syncRealtimeState() {
            if (!presenceChannel || typeof presenceChannel.presenceState !== 'function') return;
            const state = presenceChannel.presenceState() || {};
            const nextMap = new Map();
            Object.values(state).forEach(entries => {
                if (!Array.isArray(entries)) return;
                entries.forEach(item => {
                    if (!item) return;
                    const key = getPresenceKey(item);
                    if (key) nextMap.set(key, item);
                });
            });
            realtimeOnlineMap = nextMap;
            notifyListeners();
        }

        async function refreshDirectory() {
            const rows = await OVPRE_SUPABASE.fetchOnlineDirectory();
            if (Array.isArray(rows) && rows.length) {
                directoryCache = rows;
            }
            notifyListeners();
        }

        async function startEngine() {
            if (started || !client) return;
            const pathName = String(window.location.pathname || '').toLowerCase();
            if (pathName.endsWith('/login') || pathName.includes('login.html') || pathName.endsWith('/register') || pathName.includes('register.html') || pathName.endsWith('/') || pathName.includes('landing') || pathName.includes('forgot-password') || pathName.includes('reset-password')) {
                return;
            }
            started = true;

            await sessionReadyPromise;
            const cu = getCurrentUser();
            if (cu && !/^\d+$/.test(String(cu.id || ''))) {
                const numId = await OVPRE_SUPABASE.resolveNumericUserId(cu);
                if (numId) {
                    cu.id = numId;
                    try { sessionStorage.setItem('irecord_user', JSON.stringify(cu)); if (isRememberEnabled()) localStorage.setItem('ovpre_remembered_user', JSON.stringify(cu)); } catch (e) {}
                }
            }

            if (typeof client.channel === 'function') {
                try {
                    const key = getPresenceKey(cu) || ('anon_' + clientId);
                    presenceChannel = client.channel('ovpre-online-presence', {
                        config: { presence: { key: key } }
                    });
                    presenceChannel
                        .on('presence', { event: 'sync' }, syncRealtimeState)
                        .on('presence', { event: 'join' }, syncRealtimeState)
                        .on('presence', { event: 'leave' }, syncRealtimeState)
                        .subscribe(async (status) => {
                            if (status === 'SUBSCRIBED' && cu) {
                                try {
                                    await presenceChannel.track({
                                        id: cu.id || null,
                                        fullname: cu.fullname || cu.username || 'Portal User',
                                        username: cu.username || '',
                                        role: cu.role || 'Researcher',
                                        college: cu.college || cu.department || 'Institutional',
                                        online_at: new Date().toISOString()
                                    });
                                } catch (e) {}
                            }
                        });
                } catch (e) {}
            }

            // Initial ping + directory fetch
            await OVPRE_SUPABASE.pingPresence();
            await refreshDirectory();

            // Periodic heartbeat (45s) and directory sync (30s) while tab is visible
            window.setInterval(() => {
                if (document.visibilityState === 'visible') {
                    OVPRE_SUPABASE.pingPresence();
                }
            }, 45000);

            window.setInterval(() => {
                if (document.visibilityState === 'visible') {
                    refreshDirectory();
                }
            }, 30000);

            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible') {
                    OVPRE_SUPABASE.pingPresence();
                    refreshDirectory();
                }
            });
        }

        window.OVPRE_PRESENCE = {
            getMergedUsers: mergeDirectoryAndRealtime,
            getVisibleUsers: function () {
                return OVPRE_SUPABASE.filterVisiblePresencePeers(mergeDirectoryAndRealtime(), getCurrentUser());
            },
            isUserOnline: function (u) {
                if (!u) return false;
                const all = mergeDirectoryAndRealtime();
                const uid = u.id !== undefined && u.id !== null ? String(u.id) : '';
                const uname = String(u.username || '').trim().toLowerCase();
                const found = all.find(p => (uid && p.id && String(p.id) === uid) || (uname && p.username && String(p.username).toLowerCase() === uname));
                if (found) return found.isOnline;
                return isRecentTimestamp(u.last_seen_at, 90000);
            },
            getUserLastSeen: function (u) {
                if (!u) return null;
                const all = mergeDirectoryAndRealtime();
                const uid = u.id !== undefined && u.id !== null ? String(u.id) : '';
                const uname = String(u.username || '').trim().toLowerCase();
                const found = all.find(p => (uid && p.id && String(p.id) === uid) || (uname && p.username && String(p.username).toLowerCase() === uname));
                return found ? found.last_seen_at : (u.last_seen_at || null);
            },
            formatLastSeen: formatLastSeen,
            subscribe: function (fn) {
                if (typeof fn === 'function') {
                    listeners.add(fn);
                    try {
                        fn({ all: mergeDirectoryAndRealtime(), visible: this.getVisibleUsers() });
                    } catch (e) {}
                }
                return () => listeners.delete(fn);
            },
            refreshNow: async function () {
                await OVPRE_SUPABASE.pingPresence();
                await refreshDirectory();
            }
        };

        try {
            window.dispatchEvent(new CustomEvent('ovpre-presence-ready'));
        } catch (e) {}

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', startEngine);
        } else {
            startEngine();
        }
    })();

    // Cleanup any legacy realtime badge elements
    function removeRealtimeElements() {
        const badge = document.getElementById('ovpreRealtimeBadge');
        if (badge) badge.remove();
        document.querySelectorAll('.realtime-status-badge, .realtime-dot').forEach(function (el) {
            el.remove();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', removeRealtimeElements);
    } else {
        removeRealtimeElements();
    }
})();
