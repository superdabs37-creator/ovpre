<?php
require_once __DIR__ . '/includes/bootstrap.php';

$notice = flash();
$errors = [];
$departmentsList = departments();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();

    $accountType = trim((string) ($_POST['account_type'] ?? 'personal'));
    $firstName = trim((string) ($_POST['first_name'] ?? ''));
    $lastName = trim((string) ($_POST['last_name'] ?? ''));
    $birthday = trim((string) ($_POST['birthday'] ?? ''));
    $gender = trim((string) ($_POST['gender'] ?? ''));
    // Admin and Directors have no designated college (Institutional / OVPRE-wide)
    if ($accountType === 'personal') {
        $departmentId = null;
    } else {
        $departmentIdRaw = trim((string) ($_POST['department_id'] ?? ''));
        $departmentId = ($departmentIdRaw === '' || $departmentIdRaw === '0') ? null : (int) $departmentIdRaw;
        if ($departmentId === null) {
            $errors[] = 'Please select your College affiliation.';
        }
    }
    
    $email = strtolower(trim((string) ($_POST['email'] ?? '')));
    $username = trim((string) ($_POST['username'] ?? ''));
    $password = (string) ($_POST['password'] ?? '');
    $confirmPassword = (string) ($_POST['confirm_password'] ?? '');
    $phone = trim((string) ($_POST['phone'] ?? ''));

    // Validation
    if ($firstName === '') {
        $errors[] = 'First name is required.';
    }
    if ($birthday === '' || !strtotime($birthday)) {
        $errors[] = 'Please provide a valid date of birth.';
    }
    if ($gender === '') {
        $errors[] = 'Please select your gender.';
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors[] = 'Please provide a valid email address.';
    }
    if (strlen($username) < 3 || !preg_match('/^[a-zA-Z0-9_.-]+$/', $username)) {
        $errors[] = 'Username must be at least 3 characters and contain only letters, numbers, dots, or underscores.';
    }
    if (strlen($password) < 8) {
        $errors[] = 'Password must be at least 8 characters long.';
    } elseif (get_system_setting('strong_passwords', '1') === '1' && (!preg_match('/[A-Za-z]/', $password) || !preg_match('/[0-9]/', $password))) {
        $errors[] = 'Password must contain both letters and numbers for system security.';
    }
    if ($password !== $confirmPassword) {
        $errors[] = 'Password confirmation does not match.';
    }
    if (empty($_POST['terms_agreed'])) {
        $errors[] = 'Please read and accept the Terms and Conditions and Data Privacy Policy to complete registration.';
    }

    // Check email uniqueness
    $stmt = db()->prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?) AND deleted_at IS NULL LIMIT 1');
    $stmt->execute([$email]);
    if ($stmt->fetchColumn()) {
        $errors[] = 'An account with this email address already exists. Please sign in instead.';
    }

    // Check username uniqueness
    $stmt = db()->prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND deleted_at IS NULL LIMIT 1');
    $stmt->execute([$username]);
    if ($stmt->fetchColumn()) {
        $errors[] = 'That username is already taken. Please choose a different one.';
    }

    if (empty($errors)) {
        $specificRole = trim((string) ($_POST['specific_role'] ?? ''));

        // Map account type and specific role
        $role = match ($accountType) {
            'personal' => match ($specificRole) {
                'OVPRE Admin', 'Admin', 'Super Admin' => ROLE_OVPRE_ADMIN,
                'Extension Director' => ROLE_EXTENSION_DIRECTOR,
                default => ROLE_RESEARCH_DIRECTOR,
            },
            'child' => match ($specificRole) {
                'Extension Coordinator' => ROLE_EXTENSION_COORDINATOR,
                default => ROLE_RESEARCH_COORDINATOR,
            },
            'work' => match ($specificRole) {
                'Faculty Extensionist', 'Extensionist' => ROLE_FACULTY_EXTENSIONIST,
                default => ROLE_RESEARCHER,
            },
            default => ROLE_RESEARCHER,
        };

        $fullname = trim($firstName . ' ' . $lastName);
        if ($fullname === '') {
            $fullname = $username;
        }

        $passwordHash = password_hash($password, PASSWORD_BCRYPT);

        // Direct insert with Active status - NO ADMIN APPROVAL REQUIRED!
        $insertStmt = db()->prepare("
            INSERT INTO users (
                fullname, gender, birthday, email, phone, username, password,
                role, department_id, status, approved_at, login_attempts, created_at, updated_at
            ) VALUES (
                ?, ?, ?, ?, ?, ?, ?,
                ?, ?, 'Active', NOW(), 0, NOW(), NOW()
            )
        ");
        $insertStmt->execute([
            $fullname,
            $gender ?: null,
            $birthday ?: null,
            $email,
            $phone ?: null,
            $username,
            $passwordHash,
            $role,
            $departmentId
        ]);

        $newUserId = (int) db()->lastInsertId();

        // Supabase Auth sync
        try {
            if (defined('SUPABASE_URL') && SUPABASE_URL !== '') {
                $authRes = supabase_auth_admin_create_user($email, $password, [
                    'fullname' => $fullname,
                    'username' => $username,
                    'role' => $role,
                    'department_id' => $departmentId
                ]);
                if ($authRes && !empty($authRes['id'])) {
                    db()->prepare('UPDATE users SET auth_user_id = ? WHERE id = ?')->execute([(string) $authRes['id'], $newUserId]);
                }
            }
        } catch (Throwable $e) {}

        log_action($newUserId, 'Self-registered active account (' . $accountType . '): ' . $username);
        log_login_event($newUserId, $username, 'Registered & Auto-Activated');

        // Automatically establish session for seamless access
        $_SESSION['user_id'] = $newUserId;
        $dest = role_dashboard_path($role) ?? 'dashboard.php';
        redirect_to($dest);
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Create Your Account | <?php echo APP_NAME; ?></title>
    <link rel="icon" type="image/jpeg" href="assets/img/ovpre-logo.jpg?v=20261105-logo">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link href="https://cdn.jsdelivr.net/npm/remixicon@4.5.0/fonts/remixicon.css" rel="stylesheet">
    <link rel="stylesheet" href="assets/css/style.css">
    <style>
        :root {
            --reg-green: #15803d;
            --reg-green-dark: #0f3d24;
            --reg-green-light: #f0fdf4;
            --reg-border: #cbd5e1;
            --reg-border-focus: #16a34a;
        }

        body.register-body {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px 16px;
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            color: #1e293b;
        }

        .register-container {
            width: 100%;
            max-width: 680px;
            background: #ffffff;
            border-radius: 20px;
            box-shadow: 0 20px 45px rgba(15, 61, 36, 0.12), 0 4px 12px rgba(0, 0, 0, 0.05);
            border: 1px solid rgba(22, 163, 74, 0.15);
            overflow: hidden;
        }

        .register-header {
            padding: 28px 32px 18px;
            background: linear-gradient(180deg, #f8fafc 0%, #ffffff 100%);
            border-bottom: 1px solid #f1f5f9;
            text-align: center;
            position: relative;
        }

        .register-brand {
            display: inline-flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 8px;
        }

        .register-brand img {
            width: 44px;
            height: 44px;
            border-radius: 50%;
            object-fit: cover;
            border: 2px solid #86efac;
        }

        .register-brand-title {
            font-size: 1.25rem;
            font-weight: 800;
            color: var(--reg-green-dark);
            letter-spacing: -0.02em;
        }

        .register-title {
            font-size: 1.5rem;
            font-weight: 800;
            color: #0f172a;
            margin: 6px 0 4px;
        }

        .register-subtitle {
            font-size: 0.88rem;
            color: #64748b;
            margin: 0;
        }

        /* Stepper Progress Bar */
        .stepper-nav {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 16px 28px;
            background: #ffffff;
            border-bottom: 1px solid #f1f5f9;
            overflow-x: auto;
        }

        .step-node {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 4px;
            cursor: pointer;
            position: relative;
            flex: 1;
        }

        .step-node::after {
            content: '';
            position: absolute;
            top: 14px;
            left: 50%;
            width: 100%;
            height: 2px;
            background: #e2e8f0;
            z-index: 1;
        }

        .step-node:last-child::after {
            display: none;
        }

        .step-circle {
            width: 28px;
            height: 28px;
            border-radius: 50%;
            background: #f1f5f9;
            color: #64748b;
            font-size: 0.8rem;
            font-weight: 700;
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 2;
            transition: all 0.25s ease;
            border: 2px solid #ffffff;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .step-node.active .step-circle {
            background: var(--reg-green);
            color: #ffffff;
            box-shadow: 0 0 0 3px rgba(21, 128, 61, 0.2);
        }

        .step-node.completed .step-circle {
            background: #16a34a;
            color: #ffffff;
        }

        .step-node.completed::after {
            background: #86efac;
        }

        .step-name {
            font-size: 0.72rem;
            font-weight: 600;
            color: #64748b;
            text-align: center;
            white-space: nowrap;
        }

        .step-node.active .step-name {
            color: var(--reg-green-dark);
            font-weight: 700;
        }

        /* Step Contents */
        .register-body-content {
            padding: 28px 32px;
        }

        .step-pane {
            display: none;
            animation: fadeIn 0.28s ease;
        }

        .step-pane.active {
            display: block;
        }

        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(6px); }
            to { opacity: 1; transform: translateY(0); }
        }

        .step-header {
            margin-bottom: 22px;
        }

        .step-header h3 {
            font-size: 1.22rem;
            font-weight: 800;
            color: #0f172a;
            margin: 0 0 6px;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .step-header p {
            font-size: 0.88rem;
            color: #64748b;
            margin: 0;
            line-height: 1.45;
        }

        /* Account Type Cards */
        .account-type-grid {
            display: grid;
            gap: 14px;
        }

        .account-type-card {
            border: 2px solid #e2e8f0;
            border-radius: 14px;
            padding: 16px 18px;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 16px;
            transition: all 0.2s ease;
            position: relative;
            background: #ffffff;
        }

        .account-type-card:hover {
            border-color: #86efac;
            background: #fbfdfc;
            transform: translateY(-1px);
        }

        .account-type-card.selected {
            border-color: var(--reg-green);
            background: #f0fdf4;
            box-shadow: 0 4px 14px rgba(21, 128, 61, 0.12);
        }

        .account-type-icon {
            width: 46px;
            height: 46px;
            border-radius: 12px;
            background: #f1f5f9;
            color: #475569;
            font-size: 1.4rem;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            transition: all 0.2s ease;
        }

        .account-type-card.selected .account-type-icon {
            background: var(--reg-green);
            color: #ffffff;
        }

        .account-type-info h4 {
            font-size: 1rem;
            font-weight: 700;
            margin: 0 0 3px;
            color: #0f172a;
        }

        .account-type-info p {
            font-size: 0.82rem;
            color: #64748b;
            margin: 0;
            line-height: 1.4;
        }

        .account-type-radio {
            margin-left: auto;
            width: 20px;
            height: 20px;
            border-radius: 50%;
            border: 2px solid #cbd5e1;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }

        .account-type-card.selected .account-type-radio {
            border-color: var(--reg-green);
            background: var(--reg-green);
        }

        .account-type-card.selected .account-type-radio::after {
            content: '';
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #ffffff;
        }

        /* Form Inputs */
        .form-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 14px;
            margin-bottom: 14px;
        }

        @media (max-width: 600px) {
            .form-row {
                grid-template-columns: 1fr;
            }
        }

        .form-group {
            margin-bottom: 16px;
        }

        .form-label {
            display: block;
            font-size: 0.84rem;
            font-weight: 700;
            color: #334155;
            margin-bottom: 6px;
        }

        .form-label .optional {
            font-weight: 400;
            color: #94a3b8;
            font-size: 0.78rem;
        }

        .form-input, .form-select {
            width: 100%;
            padding: 11px 14px;
            border: 1.5px solid var(--reg-border);
            border-radius: 10px;
            font-size: 0.92rem;
            color: #0f172a;
            background: #ffffff;
            transition: all 0.2s ease;
            box-sizing: border-box;
            outline: none;
        }

        .form-input:focus, .form-select:focus {
            border-color: var(--reg-border-focus);
            box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.14);
        }

        .input-with-icon {
            position: relative;
        }

        .input-with-icon i {
            position: absolute;
            left: 14px;
            top: 50%;
            transform: translateY(-50%);
            color: #94a3b8;
            font-size: 1.1rem;
        }

        .input-with-icon .form-input {
            padding-left: 42px;
        }

        .password-toggle {
            position: absolute;
            right: 14px;
            top: 50%;
            transform: translateY(-50%);
            background: none;
            border: none;
            color: #64748b;
            cursor: pointer;
            font-size: 1.15rem;
            padding: 0;
            display: flex;
            align-items: center;
        }

        /* Password Strength Meter */
        .strength-meter {
            height: 6px;
            background: #e2e8f0;
            border-radius: 3px;
            margin-top: 8px;
            overflow: hidden;
            position: relative;
        }

        .strength-bar {
            height: 100%;
            width: 0%;
            transition: all 0.3s ease;
            border-radius: 3px;
        }

        .strength-checklist {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 6px;
            margin-top: 10px;
            font-size: 0.78rem;
            color: #64748b;
        }

        .strength-item {
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .strength-item.valid {
            color: #16a34a;
            font-weight: 600;
        }

        .strength-item.valid i {
            color: #16a34a;
        }

        /* Identity Verification Simulation */
        .verification-panel {
            background: #f8fafc;
            border: 1.5px dashed #cbd5e1;
            border-radius: 14px;
            padding: 18px;
            margin-top: 10px;
            text-align: center;
        }

        .verification-badge {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            background: #dcfce7;
            color: #15803d;
            border: 1px solid #86efac;
            padding: 6px 14px;
            border-radius: 20px;
            font-size: 0.85rem;
            font-weight: 700;
            margin-top: 10px;
        }

        .otp-inputs {
            display: flex;
            justify-content: center;
            gap: 8px;
            margin: 14px 0;
        }

        .otp-input {
            width: 44px;
            height: 48px;
            text-align: center;
            font-size: 1.25rem;
            font-weight: 700;
            border: 1.5px solid #cbd5e1;
            border-radius: 8px;
            background: #ffffff;
        }

        .otp-input:focus {
            border-color: var(--reg-green);
            outline: none;
            box-shadow: 0 0 0 3px rgba(21, 128, 61, 0.15);
        }

        /* Review Recap Card */
        .recap-card {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 18px;
            margin-bottom: 18px;
        }

        .recap-row {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
            border-bottom: 1px solid #edf2f7;
            font-size: 0.88rem;
        }

        .recap-row:last-child {
            border-bottom: none;
        }

        .recap-label {
            color: #64748b;
            font-weight: 500;
        }

        .recap-val {
            color: #0f172a;
            font-weight: 700;
            text-align: right;
        }

        /* Action Buttons */
        .register-footer {
            padding: 18px 32px 28px;
            border-top: 1px solid #f1f5f9;
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: #ffffff;
        }

        .btn-prev {
            background: #f1f5f9;
            color: #475569;
            border: 1px solid #e2e8f0;
            padding: 11px 20px;
            border-radius: 10px;
            font-size: 0.92rem;
            font-weight: 700;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            transition: all 0.2s ease;
        }

        .btn-prev:hover {
            background: #e2e8f0;
            color: #1e293b;
        }

        .btn-next, .btn-submit {
            background: linear-gradient(135deg, #15803d 0%, #16a34a 100%);
            color: #ffffff;
            border: none;
            padding: 11px 24px;
            border-radius: 10px;
            font-size: 0.92rem;
            font-weight: 700;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            box-shadow: 0 4px 14px rgba(21, 128, 61, 0.25);
            transition: all 0.2s ease;
            margin-left: auto;
        }

        .btn-next:hover, .btn-submit:hover {
            box-shadow: 0 6px 18px rgba(21, 128, 61, 0.35);
            transform: translateY(-1px);
        }

        .instant-active-tag {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            font-size: 0.8rem;
            color: #15803d;
            background: #dcfce7;
            padding: 4px 10px;
            border-radius: 14px;
            font-weight: 700;
        }

        /* Modal for Admin / Research Director / Extension Director */
        .role-modal-overlay {
            position: fixed;
            inset: 0;
            background: rgba(15, 23, 42, 0.65);
            backdrop-filter: blur(4px);
            z-index: 9999;
            display: none;
            place-items: center;
            padding: 20px;
            animation: modalFadeIn 0.2s ease;
        }

        .role-modal-overlay.open {
            display: flex;
            justify-content: center;
            align-items: center;
        }

        @keyframes modalFadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }

        .role-modal-card {
            background: #ffffff;
            border-radius: 20px;
            width: min(100%, 560px);
            box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.28);
            overflow: hidden;
            position: relative;
            animation: modalSlideUp 0.24s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @keyframes modalSlideUp {
            from { opacity: 0; transform: translateY(18px) scale(0.97); }
            to { opacity: 1; transform: translateY(0) scale(1); }
        }

        .role-modal-header {
            padding: 22px 26px 16px;
            border-bottom: 1px solid #f1f5f9;
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
        }

        .role-modal-header h3 {
            margin: 0 0 4px;
            font-size: 1.25rem;
            font-weight: 800;
            color: #0f172a;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .role-modal-header p {
            margin: 0;
            font-size: 0.85rem;
            color: #64748b;
        }

        .role-modal-close {
            background: #f1f5f9;
            border: none;
            width: 32px;
            height: 32px;
            border-radius: 50%;
            color: #64748b;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            font-size: 1.1rem;
            transition: all 0.15s ease;
        }

        .role-modal-close:hover {
            background: #e2e8f0;
            color: #0f172a;
        }

        .role-modal-body {
            padding: 20px 26px;
            display: flex;
            flex-direction: column;
            gap: 12px;
            max-height: 65vh;
            overflow-y: auto;
        }

        .role-option-item {
            border: 2px solid #e2e8f0;
            border-radius: 14px;
            padding: 14px 16px;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 14px;
            transition: all 0.2s ease;
            background: #ffffff;
        }

        .role-option-item:hover {
            border-color: #86efac;
            background: #fbfdfc;
            transform: translateY(-1px);
        }

        .role-option-item.selected {
            border-color: var(--reg-green);
            background: #f0fdf4;
            box-shadow: 0 4px 14px rgba(21, 128, 61, 0.12);
        }

        .role-option-icon {
            width: 44px;
            height: 44px;
            border-radius: 12px;
            background: #f1f5f9;
            color: #475569;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.35rem;
            flex-shrink: 0;
            transition: all 0.2s ease;
        }

        .role-option-item.selected .role-option-icon {
            background: var(--reg-green);
            color: #ffffff;
        }

        .role-option-content {
            flex: 1;
        }

        .role-option-content h4 {
            margin: 0 0 3px;
            font-size: 0.98rem;
            font-weight: 700;
            color: #0f172a;
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
        }

        .role-option-content p {
            margin: 0;
            font-size: 0.8rem;
            color: #64748b;
            line-height: 1.4;
        }

        .role-pill {
            font-size: 0.72rem;
            padding: 2px 7px;
            border-radius: 10px;
            font-weight: 600;
        }

        .pill-admin {
            background: #fef3c7;
            color: #92400e;
        }

        .pill-research {
            background: #e0e7ff;
            color: #3730a3;
        }

        .pill-extension {
            background: #dbeafe;
            color: #1e40af;
        }

        .role-option-radio {
            width: 20px;
            height: 20px;
            border-radius: 50%;
            border: 2px solid #cbd5e1;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }

        .role-option-item.selected .role-option-radio {
            border-color: var(--reg-green);
            background: var(--reg-green);
        }

        .role-option-item.selected .role-option-radio::after {
            content: '';
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #ffffff;
        }

        .role-modal-footer {
            padding: 16px 26px 20px;
            border-top: 1px solid #f1f5f9;
            display: flex;
            align-items: center;
            justify-content: flex-end;
            gap: 10px;
            background: #f8fafc;
        }

        /* Badge on Card */
        .selected-subrole-badge {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            background: #dcfce7;
            color: #15803d;
            font-size: 0.76rem;
            font-weight: 700;
            padding: 2px 8px;
            border-radius: 12px;
            border: 1px solid #bbf7d0;
        }

        .change-subrole-btn {
            display: inline-flex;
            align-items: center;
            gap: 3px;
            font-size: 0.76rem;
            color: #15803d;
            text-decoration: underline;
            margin-left: 6px;
            font-weight: 600;
            cursor: pointer;
        }

        /* Policy and Terms Modal Styles */
        .policy-tab-btn {
            padding: 10px 18px;
            border: none;
            background: transparent;
            font-size: 0.9rem;
            font-weight: 600;
            cursor: pointer;
            border-bottom: 3px solid transparent;
            color: #64748b;
            transition: all 0.2s ease;
            display: inline-flex;
            align-items: center;
            gap: 6px;
        }
        .policy-tab-btn.active {
            border-bottom: 3px solid var(--reg-green) !important;
            color: var(--reg-green) !important;
            font-weight: 700 !important;
        }
        .policy-content-block {
            margin-bottom: 16px;
            background: #ffffff;
            border: 1px solid #f1f5f9;
            border-radius: 12px;
            padding: 14px 16px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.03);
        }
        .policy-content-block h4 {
            margin: 0 0 8px 0;
            color: #0f172a;
            font-size: 0.92rem;
            font-weight: 700;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .policy-content-block p {
            margin: 0 0 8px 0;
            color: #475569;
            font-size: 0.85rem;
            line-height: 1.6;
        }
        .policy-content-block p:last-child {
            margin-bottom: 0;
        }
        .policy-content-block ul {
            margin: 0 0 8px 0;
            padding-left: 20px;
            color: #475569;
            font-size: 0.85rem;
            line-height: 1.55;
        }
        .policy-content-block li {
            margin-bottom: 4px;
        }
    </style>
</head>
<body class="register-body">

<div class="register-container">
    <!-- Header -->
    <header class="register-header">
        <div class="register-brand">
            <img src="assets/img/dlsp-seal.jpg" alt="DLSP Seal">
            <img src="assets/img/ovpre-logo.jpg" alt="OVPRE Logo">
            <span class="register-brand-title">DLSP OVPRE</span>
        </div>
        <h1 class="register-title">Create an Account</h1>
        <p class="register-subtitle">Instant registration &bull; No admin approval required &bull; Ready immediately</p>
    </header>

    <!-- Stepper Navigation -->
    <nav class="stepper-nav" aria-label="Registration steps">
        <div class="step-node active" data-step="1" onclick="jumpToStep(1)">
            <div class="step-circle">1</div>
            <span class="step-name">Account Type</span>
        </div>
        <div class="step-node" data-step="2" onclick="jumpToStep(2)">
            <div class="step-circle">2</div>
            <span class="step-name">Basic Info</span>
        </div>
        <div class="step-node" data-step="3" onclick="jumpToStep(3)">
            <div class="step-circle">3</div>
            <span class="step-name">Email</span>
        </div>
        <div class="step-node" data-step="4" onclick="jumpToStep(4)">
            <div class="step-circle">4</div>
            <span class="step-name">Password</span>
        </div>
        <div class="step-node" data-step="5" onclick="jumpToStep(5)">
            <div class="step-circle">5</div>
            <span class="step-name">Verification</span>
        </div>
        <div class="step-node" data-step="6" onclick="jumpToStep(6)">
            <div class="step-circle">6</div>
            <span class="step-name">Review &amp; Complete</span>
        </div>
    </nav>

    <!-- Error Alerts -->
    <?php if (!empty($errors)): ?>
        <div style="margin: 16px 32px 0; padding: 12px 16px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; color: #b91c1c; font-size: 0.88rem;">
            <strong><i class="ri-error-warning-line"></i> Please correct the following:</strong>
            <ul style="margin: 6px 0 0; padding-left: 20px;">
                <?php foreach ($errors as $err): ?>
                    <li><?php echo h($err); ?></li>
                <?php endforeach; ?>
            </ul>
        </div>
    <?php endif; ?>

    <!-- Main Registration Form -->
    <form id="registrationForm" method="post" action="register.php">
        <?php echo csrf_field(); ?>
        <input type="hidden" name="account_type" id="accountTypeInput" value="personal">
        <input type="hidden" name="specific_role" id="specificRoleInput" value="Research Director">

        <div class="register-body-content">

            <!-- ==============================================
                 STEP 1: SELECT ACCOUNT TYPE
                 ============================================== -->
            <div class="step-pane active" id="pane-step-1">
                <div class="step-header">
                    <h3><i class="ri-user-settings-line" style="color:var(--reg-green);"></i> Select Account Type</h3>
                    <p>Choose whether the account is for Admin/Directors, Coordinators, or RIUH (Faculty Researchers / Extensionists).</p>
                </div>

                <div class="account-type-grid">
                    <!-- Option 1: Admin / Directors -->
                    <div class="account-type-card selected" data-type="personal" onclick="handleCardClick('personal', this)">
                        <div class="account-type-icon"><i class="ri-shield-star-line"></i></div>
                        <div class="account-type-info" style="flex: 1;">
                            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;">
                                <h4 style="margin: 0;">Admin/Directors</h4>
                                <span class="selected-subrole-badge" id="adminDirectorBadge"><i class="ri-award-line"></i> Research Director</span>
                            </div>
                            <p style="margin-top: 4px;">For Admin, Directors of OVPRE. <span class="change-subrole-btn" onclick="event.stopPropagation(); openAdminDirectorModal();"><i class="ri-edit-line"></i> Change</span></p>
                        </div>
                        <div class="account-type-radio"></div>
                    </div>

                    <!-- Option 2: Coordinator -->
                    <div class="account-type-card" data-type="child" onclick="handleCardClick('child', this)">
                        <div class="account-type-icon"><i class="ri-user-shared-line"></i></div>
                        <div class="account-type-info" style="flex: 1;">
                            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;">
                                <h4 style="margin: 0;">Coordinator</h4>
                                <span class="selected-subrole-badge" id="coordinatorBadge"><i class="ri-flask-line"></i> Research Coordinator</span>
                            </div>
                            <p style="margin-top: 4px;">For Research and Extension Coordinators. <span class="change-subrole-btn" onclick="event.stopPropagation(); openCoordinatorModal();"><i class="ri-edit-line"></i> Change</span></p>
                        </div>
                        <div class="account-type-radio"></div>
                    </div>

                    <!-- Option 3: RIUH (Faculty Researchers & Extensionists) -->
                    <div class="account-type-card" data-type="work" onclick="handleCardClick('work', this)">
                        <div class="account-type-icon"><i class="ri-briefcase-line"></i></div>
                        <div class="account-type-info" style="flex: 1;">
                            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;">
                                <h4 style="margin: 0;">RIUH (Researchers &amp; Extensionists)</h4>
                                <span class="selected-subrole-badge" id="facultyBadge"><i class="ri-flask-line"></i> Faculty Researcher</span>
                            </div>
                            <p style="margin-top: 4px;">For RIUH members: Faculty Researchers and Faculty Extension practitioners. <span class="change-subrole-btn" onclick="event.stopPropagation(); openFacultyModal();"><i class="ri-edit-line"></i> Change Track</span></p>
                        </div>
                        <div class="account-type-radio"></div>
                    </div>
                </div>
            </div>

            <!-- ==============================================
                 STEP 2: ENTER BASIC INFORMATION
                 ============================================== -->
            <div class="step-pane" id="pane-step-2">
                <div class="step-header">
                    <h3><i class="ri-id-card-line" style="color:var(--reg-green);"></i> Enter Basic Information</h3>
                    <p>Provide your first name, optional last name, date of birth, and gender.</p>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label" for="first_name">First Name *</label>
                        <input type="text" class="form-input" id="first_name" name="first_name" placeholder="Enter first name" required oninput="generateSuggestions()">
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="last_name">Last Name <span class="optional">(optional)</span></label>
                        <input type="text" class="form-input" id="last_name" name="last_name" placeholder="Enter last name" oninput="generateSuggestions()">
                    </div>
                </div>

                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label" for="birthday">Date of Birth *</label>
                        <input type="date" class="form-input" id="birthday" name="birthday" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="gender">Gender *</label>
                        <select class="form-select" id="gender" name="gender" required>
                            <option value="" disabled selected>Select gender</option>
                            <option value="Female">Female</option>
                            <option value="Male">Male</option>
                            <option value="Non-binary">Non-binary</option>
                            <option value="Prefer not to say">Prefer not to say</option>
                        </select>
                    </div>
                </div>

                <div class="form-group" id="collegeAffiliationGroup" style="display: none;">
                    <label class="form-label" for="department_id">College Affiliation *</label>
                    <select class="form-select" id="department_id" name="department_id">
                        <option value="" disabled selected>Select your College</option>
                        <?php foreach ($departmentsList as $dept): ?>
                            <option value="<?php echo (int) $dept['id']; ?>"><?php echo h($dept['department_name']); ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
            </div>

            <!-- ==============================================
                 STEP 3: ENTER YOUR EMAIL ADDRESS
                 ============================================== -->
            <div class="step-pane" id="pane-step-3">
                <div class="step-header">
                    <h3><i class="ri-mail-line" style="color:var(--reg-green);"></i> Enter Your Email Address</h3>
                    <p>Enter your institutional or personal email address to use with your account.</p>
                </div>

                <div class="form-group">
                    <label class="form-label" for="email">Email Address *</label>
                    <div class="input-with-icon">
                        <i class="ri-at-line"></i>
                        <input type="email" class="form-input" id="email" name="email" placeholder="e.g. yourname@dlsp.edu.ph or custom@gmail.com" required oninput="syncUsernameWithEmail()">
                    </div>
                </div>

                <div class="form-group">
                    <label class="form-label" for="username">Username (for sign in) *</label>
                    <div class="input-with-icon">
                        <i class="ri-user-line"></i>
                        <input type="text" class="form-input" id="username" name="username" placeholder="e.g. juan_delacruz" required>
                    </div>
                    <small style="color:#64748b; font-size:0.78rem;">You can sign in using either your email address or username.</small>
                </div>
            </div>

            <!-- ==============================================
                 STEP 4: CREATE A PASSWORD
                 ============================================== -->
            <div class="step-pane" id="pane-step-4">
                <div class="step-header">
                    <h3><i class="ri-lock-password-line" style="color:var(--reg-green);"></i> Create a Password</h3>
                    <p>Enter and confirm a strong, unique password to secure your account.</p>
                </div>

                <div class="form-group">
                    <label class="form-label" for="password">Password *</label>
                    <div class="input-with-icon">
                        <i class="ri-lock-line"></i>
                        <input type="password" class="form-input" id="password" name="password" placeholder="Create strong password" required oninput="checkPasswordStrength()">
                        <button type="button" class="password-toggle" onclick="togglePasswordVisibility('password', this)" aria-label="Toggle password">
                            <i class="ri-eye-line"></i>
                        </button>
                    </div>

                    <!-- Password strength bar -->
                    <div class="strength-meter">
                        <div class="strength-bar" id="strengthBar"></div>
                    </div>

                    <!-- Live checklist -->
                    <div class="strength-checklist">
                        <div class="strength-item" id="req-len"><i class="ri-circle-line"></i> 8+ characters</div>
                        <div class="strength-item" id="req-num"><i class="ri-circle-line"></i> Contains a number</div>
                        <div class="strength-item" id="req-cap"><i class="ri-circle-line"></i> Uppercase letter</div>
                        <div class="strength-item" id="req-sym"><i class="ri-circle-line"></i> Special character</div>
                    </div>
                </div>

                <div class="form-group">
                    <label class="form-label" for="confirm_password">Confirm Password *</label>
                    <div class="input-with-icon">
                        <i class="ri-shield-check-line"></i>
                        <input type="password" class="form-input" id="confirm_password" name="confirm_password" placeholder="Confirm your password" required oninput="checkPasswordMatch()">
                        <button type="button" class="password-toggle" onclick="togglePasswordVisibility('confirm_password', this)" aria-label="Toggle password">
                            <i class="ri-eye-line"></i>
                        </button>
                    </div>
                    <small id="matchMessage" style="font-size:0.8rem; font-weight:600; margin-top:4px; display:block;"></small>
                </div>
            </div>

            <!-- ==============================================
                 STEP 5: VERIFY YOUR IDENTITY
                 ============================================== -->
            <div class="step-pane" id="pane-step-5">
                <div class="step-header">
                    <h3><i class="ri-smartphone-line" style="color:var(--reg-green);"></i> Verify Your Identity</h3>
                    <p>Enter a mobile phone number to receive an SMS verification code.</p>
                </div>

                <div class="form-group">
                    <label class="form-label" for="phone">Mobile Phone Number *</label>
                    <div class="input-with-icon">
                        <i class="ri-phone-line"></i>
                        <input type="tel" class="form-input" id="phone" name="phone" placeholder="e.g. +63 917 123 4567 or 09171234567" required>
                    </div>
                </div>

                <div class="verification-panel" style="background: #f0fdf4; border: 1px solid #bbf7d0; padding: 14px 18px; border-radius: 12px; margin-top: 14px;">
                    <div style="display: flex; align-items: center; gap: 8px; color: #166534; font-weight: 700; font-size: 0.9rem;">
                        <i class="ri-checkbox-circle-fill" style="font-size: 1.2rem; color: #15803d;"></i>
                        <span>Contact Information Verified</span>
                    </div>
                    <p style="margin: 4px 0 0; font-size: 0.82rem; color: #4b5563;">
                        Your mobile number will be used for official proposal updates, coordinator feedback, and institutional notices.
                    </p>
                </div>
            </div>

            <!-- ==============================================
                 STEP 6: REVIEW & COMPLETE
                 ============================================== -->
            <div class="step-pane" id="pane-step-6">
                <div class="step-header">
                    <h3><i class="ri-checkbox-circle-line" style="color:var(--reg-green);"></i> Review &amp; Complete</h3>
                    <p>Review your account summary below before completing your registration.</p>
                </div>

                <!-- Account Recap -->
                <div class="recap-card">
                    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;">
                        <strong style="color:#0f172a; font-size:0.95rem;">Profile Summary</strong>
                        <span class="instant-active-tag"><i class="ri-flashlight-line"></i> Instant Activation</span>
                    </div>
                    <div class="recap-row">
                        <span class="recap-label">Account Type</span>
                        <span class="recap-val" id="recapAccountType">Personal use</span>
                    </div>
                    <div class="recap-row">
                        <span class="recap-label">Full Name</span>
                        <span class="recap-val" id="recapFullName">-</span>
                    </div>
                    <div class="recap-row" id="recapCollegeRow" style="display: none;">
                        <span class="recap-label">College</span>
                        <span class="recap-val" id="recapCollege">None (Institutional / OVPRE)</span>
                    </div>
                    <div class="recap-row">
                        <span class="recap-label">Email &amp; Username</span>
                        <span class="recap-val" id="recapEmailUser">-</span>
                    </div>
                    <div class="recap-row">
                        <span class="recap-label">Verified Mobile</span>
                        <span class="recap-val" id="recapPhone">-</span>
                    </div>
                </div>

                <div style="margin-top: 16px; background: #f8fafc; padding: 14px 16px; border-radius: 12px; border: 1px solid #e2e8f0;">
                    <label style="display:flex; align-items:flex-start; gap:10px; font-size:0.86rem; color:#334155; cursor:pointer;">
                        <input type="checkbox" id="termsCheckbox" name="terms_agreed" value="1" required checked style="margin-top:3px; accent-color: var(--reg-green); width: 17px; height: 17px; cursor: pointer;">
                        <span style="line-height: 1.5;">
                            I have read, understood, and accept the 
                            <a href="javascript:void(0)" onclick="openTermsModal('terms')" style="color:var(--reg-green); font-weight:700; text-decoration:underline;">Terms and Conditions</a> 
                            and 
                            <a href="javascript:void(0)" onclick="openTermsModal('privacy')" style="color:var(--reg-green); font-weight:700; text-decoration:underline;">Data Privacy Policy</a> 
                            of PLSP OVPRE. My account will be active immediately upon creation.
                        </span>
                    </label>
                </div>
            </div>

        </div>

        <!-- Footer Stepper Controls -->
        <footer class="register-footer">
            <button type="button" class="btn-prev" id="btnPrev" onclick="prevStep()" style="display:none;">
                <i class="ri-arrow-left-line"></i> Back
            </button>

            <button type="button" class="btn-next" id="btnNext" onclick="nextStep()">
                Next <i class="ri-arrow-right-line"></i>
            </button>

            <button type="submit" class="btn-submit" id="btnSubmit" style="display:none;">
                <i class="ri-check-double-line"></i> Create Account &amp; Sign In
            </button>
        </footer>
    </form>

    <div style="text-align: center; padding: 14px; background: #f8fafc; border-top: 1px solid #f1f5f9; font-size: 0.88rem; color: #64748b;">
        Already have an account? <a href="index.php" style="color: var(--reg-green); font-weight: 700; text-decoration: none;">Sign in here</a> &bull; 
        <a href="javascript:void(0)" onclick="openTermsModal('terms')" style="color: #64748b; text-decoration: underline;">Terms &amp; Conditions</a> &bull; 
        <a href="javascript:void(0)" onclick="openTermsModal('privacy')" style="color: #64748b; text-decoration: underline;">Privacy Policy</a>
    </div>
</div>

<!-- Modal for Admin / Research Director / Extension Director Selection -->
<div class="role-modal-overlay" id="adminDirectorModal" role="dialog" aria-modal="true" aria-labelledby="modalRoleTitle">
    <div class="role-modal-card">
        <div class="role-modal-header">
            <div>
                <h3 id="modalRoleTitle"><i class="ri-government-line" style="color: var(--reg-green);"></i> Select Admin / Director Role</h3>
                <p>Choose your specific institutional appointment in DLSP OVPRE.</p>
            </div>
            <button type="button" class="role-modal-close" onclick="closeAdminDirectorModal()" aria-label="Close modal">
                <i class="ri-close-line"></i>
            </button>
        </div>
        <div class="role-modal-body">
            <!-- Option 1: Admin -->
            <div class="role-option-item" data-role="OVPRE Admin" onclick="selectSpecificRole('OVPRE Admin', this)">
                <div class="role-option-icon"><i class="ri-shield-user-line"></i></div>
                <div class="role-option-content">
                    <h4>Admin <span class="role-pill pill-admin">OVPRE Admin</span></h4>
                </div>
                <div class="role-option-radio"></div>
            </div>

            <!-- Option 2: Research Director -->
            <div class="role-option-item selected" data-role="Research Director" onclick="selectSpecificRole('Research Director', this)">
                <div class="role-option-icon"><i class="ri-flask-line"></i></div>
                <div class="role-option-content">
                    <h4>Research Director <span class="role-pill pill-research">Research Division</span></h4>
                </div>
                <div class="role-option-radio"></div>
            </div>

            <!-- Option 3: Extension Director -->
            <div class="role-option-item" data-role="Extension Director" onclick="selectSpecificRole('Extension Director', this)">
                <div class="role-option-icon"><i class="ri-community-line"></i></div>
                <div class="role-option-content">
                    <h4>Extension Director <span class="role-pill pill-extension">Community Services</span></h4>
                </div>
                <div class="role-option-radio"></div>
            </div>
        </div>
        <div class="role-modal-footer">
            <button type="button" class="btn-prev" onclick="closeAdminDirectorModal()" style="margin: 0; padding: 9px 18px;">
                Cancel
            </button>
            <button type="button" class="btn-next" onclick="confirmSpecificRole()" style="margin: 0; padding: 9px 22px;">
                <i class="ri-check-line"></i> Confirm Selection
            </button>
        </div>
    </div>
</div>

<!-- Modal for Coordinator Role Selection -->
<div class="role-modal-overlay" id="coordinatorModal" role="dialog" aria-modal="true" aria-labelledby="modalCoordTitle">
    <div class="role-modal-card">
        <div class="role-modal-header">
            <div>
                <h3 id="modalCoordTitle"><i class="ri-user-shared-line" style="color: var(--reg-green);"></i> Select Coordinator Track</h3>
                <p>Choose your designated coordinator assignment for your college.</p>
            </div>
            <button type="button" class="role-modal-close" onclick="closeCoordinatorModal()" aria-label="Close modal">
                <i class="ri-close-line"></i>
            </button>
        </div>
        <div class="role-modal-body">
            <!-- Option 1: Research Coordinator -->
            <div class="role-option-item selected" data-role="Research Coordinator" onclick="selectSpecificRole('Research Coordinator', this)">
                <div class="role-option-icon"><i class="ri-flask-line"></i></div>
                <div class="role-option-content">
                    <h4>Research Coordinator <span class="role-pill pill-research">Research Track</span></h4>
                </div>
                <div class="role-option-radio"></div>
            </div>

            <!-- Option 2: Extension Coordinator -->
            <div class="role-option-item" data-role="Extension Coordinator" onclick="selectSpecificRole('Extension Coordinator', this)">
                <div class="role-option-icon"><i class="ri-community-line"></i></div>
                <div class="role-option-content">
                    <h4>Extension Coordinator <span class="role-pill pill-extension">Extension Track</span></h4>
                </div>
                <div class="role-option-radio"></div>
            </div>
        </div>
        <div class="role-modal-footer">
            <button type="button" class="btn-prev" onclick="closeCoordinatorModal()" style="margin: 0; padding: 9px 18px;">
                Cancel
            </button>
            <button type="button" class="btn-next" onclick="confirmCoordinatorRole()" style="margin: 0; padding: 9px 22px;">
                <i class="ri-check-line"></i> Confirm Selection
            </button>
        </div>
    </div>
</div>

<!-- Modal for Faculty Researcher / Extensionist Selection -->
<div class="role-modal-overlay" id="facultyModal" role="dialog" aria-modal="true" aria-labelledby="modalFacultyTitle">
    <div class="role-modal-card">
        <div class="role-modal-header">
            <div>
                <h3 id="modalFacultyTitle"><i class="ri-briefcase-line" style="color: var(--reg-green);"></i> Select RIUH Track</h3>
                <p>Choose your designated RIUH track: Faculty Researcher or Faculty Extensionist.</p>
            </div>
            <button type="button" class="role-modal-close" onclick="closeFacultyModal()" aria-label="Close modal">
                <i class="ri-close-line"></i>
            </button>
        </div>
        <div class="role-modal-body">
            <!-- Option 1: Faculty Researcher -->
            <div class="role-option-item selected" data-role="Researcher" onclick="selectSpecificRole('Researcher', this)">
                <div class="role-option-icon"><i class="ri-flask-line"></i></div>
                <div class="role-option-content">
                    <h4>RIUH Faculty Researcher <span class="role-pill pill-research">Research Track</span></h4>
                    
                </div>
                <div class="role-option-radio"></div>
            </div>

            <!-- Option 2: Faculty Extensionist -->
            <div class="role-option-item" data-role="Faculty Extensionist" onclick="selectSpecificRole('Faculty Extensionist', this)">
                <div class="role-option-icon"><i class="ri-community-line"></i></div>
                <div class="role-option-content">
                    <h4>RIUH Faculty Extensionist <span class="role-pill pill-extension">Extension Track</span></h4>
                
                </div>
                <div class="role-option-radio"></div>
            </div>
        </div>
        <div class="role-modal-footer">
            <button type="button" class="btn-prev" onclick="closeFacultyModal()" style="margin: 0; padding: 9px 18px;">
                Cancel
            </button>
            <button type="button" class="btn-next" onclick="confirmFacultyRole()" style="margin: 0; padding: 9px 22px;">
                <i class="ri-check-line"></i> Confirm Selection
            </button>
        </div>
    </div>
</div>

<!-- Modal for Terms and Conditions & Privacy Policy -->
<div class="role-modal-overlay" id="termsPrivacyModal" role="dialog" aria-modal="true" aria-labelledby="modalTermsTitle">
    <div class="role-modal-card" style="width: min(100%, 700px); max-height: 88vh; display: flex; flex-direction: column;">
        <div class="role-modal-header" style="flex-shrink: 0;">
            <div>
                <h3 id="modalTermsTitle"><i class="ri-shield-check-line" style="color: var(--reg-green);"></i> <span id="termsModalHeaderTitle">Terms and Conditions</span></h3>
                <p>Dalubhasaan ng Lungsod ng San Pablo &bull; Office of the Vice President for Research and Extension</p>
            </div>
            <button type="button" class="role-modal-close" onclick="closeTermsModal()" aria-label="Close modal">
                <i class="ri-close-line"></i>
            </button>
        </div>

        <!-- Tab Controls -->
        <div style="display: flex; gap: 8px; padding: 10px 24px 0; border-bottom: 1px solid #e2e8f0; background: #f8fafc; flex-shrink: 0;">
            <button type="button" class="policy-tab-btn active" id="tabBtnTerms" onclick="switchTermsTab('terms')">
                <i class="ri-file-text-line"></i> Terms &amp; Conditions
            </button>
            <button type="button" class="policy-tab-btn" id="tabBtnPrivacy" onclick="switchTermsTab('privacy')">
                <i class="ri-lock-2-line"></i> Privacy Policy (RA 10173)
            </button>
        </div>

        <!-- Modal Body / Content -->
        <div class="role-modal-body" style="flex: 1 1 auto; overflow-y: auto; padding: 20px 24px; background: #fdfdfd;">
            <!-- Terms and Conditions Tab Content -->
            <div id="contentTerms">
                <div class="policy-content-block">
                    <h4><i class="ri-government-line" style="color: var(--reg-green);"></i> 1. Acceptance and Purpose</h4>
                    <p>Welcome to <strong>I-Record</strong>, the official research and extension repository and management system of the <strong>Dalubhasaan ng Lungsod ng San Pablo - Office of the Vice President for Research and Extension (PLSP OVPRE)</strong>. By creating an account and accessing this system, you agree to comply with and be bound by these Terms and Conditions and all applicable university policies and Philippine laws.</p>
                </div>

                <div class="policy-content-block">
                    <h4><i class="ri-award-line" style="color: var(--reg-green);"></i> 2. Academic Integrity and Research Ethics</h4>
                    <p>All users must uphold the highest standards of academic honesty, integrity, and ethical conduct:</p>
                    <ul>
                        <li>All submitted research proposals, extension project papers, accomplishment reports, and datasets must be original works of the authors.</li>
                        <li>Plagiarism, fabrication, falsification of research data, and duplicate submissions are strictly prohibited and subject to institutional disciplinary and legal penalties.</li>
                        <li>Proper attribution and citation must be given to all intellectual sources, co-authors, and funding collaborators.</li>
                    </ul>
                </div>

                <div class="policy-content-block">
                    <h4><i class="ri-key-2-line" style="color: var(--reg-green);"></i> 3. User Accounts and Security Responsibilities</h4>
                    <p>You are solely responsible for maintaining the confidentiality of your login credentials and preventing unauthorized access to your account:</p>
                    <ul>
                        <li>Do not share your username and password with any unauthorized individuals.</li>
                        <li>All actions and submissions conducted under your authenticated account are deemed to be authorized by you.</li>
                        <li>Notify the OVPRE Administrator immediately if you detect any unauthorized access or compromise of your credentials.</li>
                    </ul>
                </div>

                <div class="policy-content-block">
                    <h4><i class="ri-book-open-line" style="color: var(--reg-green);"></i> 4. Intellectual Property Rights (IPR)</h4>
                    <p>All research outputs and extension projects submitted through I-Record remain protected under the Philippine Intellectual Property Code (Republic Act No. 8293) and the Institutional IP Policies of PLSP. PLSP OVPRE reserves the rights to archive, verify, and generate statistical metrics on submissions for institutional accreditation and reporting.</p>
                </div>

                <div class="policy-content-block">
                    <h4><i class="ri-forbid-line" style="color: #ef4444;"></i> 5. Prohibited Conduct and Sanctions</h4>
                    <p>Users shall not upload malicious code, attempt unauthorized penetration testing or privilege escalation, scrape bulk data, or submit defamatory or misleading materials. Violations may result in account termination and administrative sanctions under university rules.</p>
                </div>
            </div>

            <!-- Privacy Policy Tab Content -->
            <div id="contentPrivacy" style="display: none;">
                <div class="policy-content-block">
                    <h4><i class="ri-shield-keyhole-line" style="color: var(--reg-green);"></i> 1. Compliance with RA 10173 (Data Privacy Act of 2012)</h4>
                    <p>PLSP OVPRE is strictly committed to protecting and respecting your personal privacy in accordance with <strong>Republic Act No. 10173</strong>, otherwise known as the <em>Philippine Data Privacy Act of 2012 (DPA)</em>, its Implementing Rules and Regulations, and issuance from the National Privacy Commission (NPC).</p>
                </div>

                <div class="policy-content-block">
                    <h4><i class="ri-folder-user-line" style="color: var(--reg-green);"></i> 2. Personal Information Collected</h4>
                    <p>During registration and system usage, we collect and process the following information:</p>
                    <ul>
                        <li><strong>Personal Identity:</strong> Full name, date of birth, gender, and college/department affiliation.</li>
                        <li><strong>Contact Information:</strong> Official email address and mobile phone number.</li>
                        <li><strong>System Credentials:</strong> Username and securely salted/hashed passwords.</li>
                        <li><strong>Academic Contributions:</strong> Research papers, project proposals, accomplishment reports, uploaded documents, and reviewer comments.</li>
                        <li><strong>Access Logs:</strong> Timestamped login activity, IP address, and browser user agent for audit security.</li>
                    </ul>
                </div>

                <div class="policy-content-block">
                    <h4><i class="ri-focus-2-line" style="color: var(--reg-green);"></i> 3. Purpose of Collection and Processing</h4>
                    <p>Your information is collected solely for legitimate institutional purposes, including:</p>
                    <ul>
                        <li>Verifying user identity and enforcing Role-Based Access Control (RBAC).</li>
                        <li>Facilitating the workflow, evaluation, review, and tracking of research and extension initiatives.</li>
                        <li>Generating official statistical summaries for university accreditation and government compliance (e.g., CHED, DOST).</li>
                        <li>Delivering notifications, system alerts, and password recovery verifications.</li>
                    </ul>
                </div>

                <div class="policy-content-block">
                    <h4><i class="ri-lock-line" style="color: var(--reg-green);"></i> 4. Data Security and Protection</h4>
                    <p>We implement strict administrative, physical, and technical safeguards including encryption at rest, secure session tokens, brute-force lockout defense, and isolated storage permissions to safeguard your data against unauthorized access, alteration, or theft.</p>
                </div>

                <div class="policy-content-block">
                    <h4><i class="ri-user-settings-line" style="color: var(--reg-green);"></i> 5. Your Rights as a Data Subject</h4>
                    <p>Under the Data Privacy Act of 2012, you possess the right to be informed, to access, to object, to modify or correct, and to request deletion of your personal data within legal and institutional retention limits. For privacy concerns, you may contact the <strong>PLSP Data Protection Officer / OVPRE Secretariat</strong>.</p>
                </div>
            </div>
        </div>

        <div class="role-modal-footer" style="flex-shrink: 0; justify-content: space-between;">
            <div style="font-size: 0.8rem; color: #64748b; display: flex; align-items: center; gap: 5px;">
                <i class="ri-shield-check-line" style="color: var(--reg-green);"></i> Protected under RA 10173 &amp; PLSP Policies
            </div>
            <div style="display: flex; gap: 8px;">
                <button type="button" class="btn-prev" onclick="closeTermsModal()" style="margin: 0; padding: 9px 18px;">
                    Close
                </button>
                <button type="button" class="btn-next" onclick="agreeAndCloseTerms()" style="margin: 0; padding: 9px 20px;">
                    <i class="ri-check-line"></i> I Accept &amp; Agree
                </button>
            </div>
        </div>
    </div>
</div>

<script>
    let currentStep = 1;
    const totalSteps = 6;
    let tempSelectedRole = 'Research Director';

    function handleCardClick(type, card) {
        selectAccountType(type, card);
        if (type === 'personal') {
            openAdminDirectorModal();
        } else if (type === 'child') {
            openCoordinatorModal();
        } else if (type === 'work') {
            openFacultyModal();
        }
    }

    function selectAccountType(type, card) {
        document.querySelectorAll('.account-type-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        document.getElementById('accountTypeInput').value = type;

        const roleInput = document.getElementById('specificRoleInput');
        if (type === 'personal') {
            if (!['OVPRE Admin', 'Research Director', 'Extension Director'].includes(roleInput.value)) {
                roleInput.value = 'Research Director';
            }
        } else if (type === 'child') {
            if (!['Research Coordinator', 'Extension Coordinator'].includes(roleInput.value)) {
                roleInput.value = 'Research Coordinator';
            }
        } else if (type === 'work') {
            if (!['Researcher', 'Faculty Extensionist'].includes(roleInput.value)) {
                roleInput.value = 'Researcher';
            }
        }

        updateRecap();
        syncCollegeVisibility();
    }

    function selectSpecificRole(role, itemEl) {
        tempSelectedRole = role;
        const container = itemEl.closest('.role-modal-body');
        if (container) {
            container.querySelectorAll('.role-option-item').forEach(item => item.classList.remove('selected'));
        }
        itemEl.classList.add('selected');
    }

    // 1. Admin / Director Modal
    function openAdminDirectorModal() {
        let currentRole = document.getElementById('specificRoleInput')?.value || 'Research Director';
        if (!['OVPRE Admin', 'Research Director', 'Extension Director'].includes(currentRole)) {
            currentRole = 'Research Director';
        }
        tempSelectedRole = currentRole;
        
        document.querySelectorAll('#adminDirectorModal .role-option-item').forEach(item => {
            item.classList.toggle('selected', item.getAttribute('data-role') === currentRole);
        });

        const modal = document.getElementById('adminDirectorModal');
        if (modal) {
            modal.classList.add('open');
            document.body.style.overflow = 'hidden';
        }
    }

    function closeAdminDirectorModal() {
        const modal = document.getElementById('adminDirectorModal');
        if (modal) {
            modal.classList.remove('open');
            document.body.style.overflow = '';
        }
    }

    function confirmSpecificRole() {
        const roleInput = document.getElementById('specificRoleInput');
        if (roleInput) {
            roleInput.value = tempSelectedRole;
        }
        const badge = document.getElementById('adminDirectorBadge');
        if (badge) {
            let icon = 'ri-award-line';
            if (tempSelectedRole === 'OVPRE Admin') icon = 'ri-shield-user-line';
            else if (tempSelectedRole === 'Extension Director') icon = 'ri-community-line';
            badge.innerHTML = `<i class="${icon}"></i> ${tempSelectedRole}`;
        }
        closeAdminDirectorModal();
        updateRecap();
    }

    // 2. Coordinator Modal
    function openCoordinatorModal() {
        let currentRole = document.getElementById('specificRoleInput')?.value || 'Research Coordinator';
        if (!['Research Coordinator', 'Extension Coordinator'].includes(currentRole)) {
            currentRole = 'Research Coordinator';
        }
        tempSelectedRole = currentRole;
        
        document.querySelectorAll('#coordinatorModal .role-option-item').forEach(item => {
            item.classList.toggle('selected', item.getAttribute('data-role') === currentRole);
        });

        const modal = document.getElementById('coordinatorModal');
        if (modal) {
            modal.classList.add('open');
            document.body.style.overflow = 'hidden';
        }
    }

    function closeCoordinatorModal() {
        const modal = document.getElementById('coordinatorModal');
        if (modal) {
            modal.classList.remove('open');
            document.body.style.overflow = '';
        }
    }

    function confirmCoordinatorRole() {
        const roleInput = document.getElementById('specificRoleInput');
        if (roleInput) {
            roleInput.value = tempSelectedRole;
        }
        const badge = document.getElementById('coordinatorBadge');
        if (badge) {
            let icon = tempSelectedRole === 'Extension Coordinator' ? 'ri-community-line' : 'ri-flask-line';
            badge.innerHTML = `<i class="${icon}"></i> ${tempSelectedRole}`;
        }
        closeCoordinatorModal();
        updateRecap();
    }

    // 3. Faculty Researcher / Extensionist Modal
    function openFacultyModal() {
        let currentRole = document.getElementById('specificRoleInput')?.value || 'Researcher';
        if (!['Researcher', 'Faculty Extensionist'].includes(currentRole)) {
            currentRole = 'Researcher';
        }
        tempSelectedRole = currentRole;
        
        document.querySelectorAll('#facultyModal .role-option-item').forEach(item => {
            item.classList.toggle('selected', item.getAttribute('data-role') === currentRole);
        });

        const modal = document.getElementById('facultyModal');
        if (modal) {
            modal.classList.add('open');
            document.body.style.overflow = 'hidden';
        }
    }

    function closeFacultyModal() {
        const modal = document.getElementById('facultyModal');
        if (modal) {
            modal.classList.remove('open');
            document.body.style.overflow = '';
        }
    }

    function confirmFacultyRole() {
        const roleInput = document.getElementById('specificRoleInput');
        if (roleInput) {
            roleInput.value = tempSelectedRole;
        }
        const badge = document.getElementById('facultyBadge');
        if (badge) {
            let label = tempSelectedRole === 'Faculty Extensionist' ? 'Faculty Extensionist' : 'Faculty Researcher';
            let icon = tempSelectedRole === 'Faculty Extensionist' ? 'ri-community-line' : 'ri-flask-line';
            badge.innerHTML = `<i class="${icon}"></i> ${label}`;
        }
        closeFacultyModal();
        updateRecap();
    }

    function syncCollegeVisibility() {
        const type = document.getElementById('accountTypeInput')?.value || 'personal';
        const collegeGroup = document.getElementById('collegeAffiliationGroup');
        const deptSelect = document.getElementById('department_id');
        const recapCollegeRow = document.getElementById('recapCollegeRow');

        if (type === 'personal') {
            if (collegeGroup) collegeGroup.style.display = 'none';
            if (deptSelect) {
                deptSelect.removeAttribute('required');
                deptSelect.value = '';
            }
            if (recapCollegeRow) recapCollegeRow.style.display = 'none';
        } else {
            if (collegeGroup) collegeGroup.style.display = 'block';
            if (deptSelect) {
                deptSelect.setAttribute('required', 'required');
            }
            if (recapCollegeRow) recapCollegeRow.style.display = 'flex';
        }
    }

    function jumpToStep(step) {
        if (step < currentStep) {
            goToStep(step);
        } else if (validateStep(currentStep)) {
            goToStep(step);
        }
    }

    function nextStep() {
        if (!validateStep(currentStep)) return;
        if (currentStep < totalSteps) {
            goToStep(currentStep + 1);
        }
    }

    function prevStep() {
        if (currentStep > 1) {
            goToStep(currentStep - 1);
        }
    }

    function goToStep(step) {
        currentStep = step;

        // Update step panes
        document.querySelectorAll('.step-pane').forEach((pane, idx) => {
            pane.classList.toggle('active', idx + 1 === currentStep);
        });

        // Update stepper nav
        document.querySelectorAll('.step-node').forEach((node, idx) => {
            const stepNum = idx + 1;
            node.classList.toggle('active', stepNum === currentStep);
            node.classList.toggle('completed', stepNum < currentStep);
        });

        // Update buttons
        document.getElementById('btnPrev').style.display = currentStep > 1 ? 'inline-flex' : 'none';
        document.getElementById('btnNext').style.display = currentStep < totalSteps ? 'inline-flex' : 'none';
        document.getElementById('btnSubmit').style.display = currentStep === totalSteps ? 'inline-flex' : 'none';

        if (currentStep === totalSteps) {
            updateRecap();
        }
    }

    function validateStep(step) {
        if (step === 2) {
            const fName = document.getElementById('first_name').value.trim();
            const bday = document.getElementById('birthday').value;
            const gender = document.getElementById('gender').value;
            const dept = document.getElementById('department_id').value;
            const type = document.getElementById('accountTypeInput')?.value || 'personal';
            if (!fName) {
                alert('Please enter your first name.');
                document.getElementById('first_name').focus();
                return false;
            }
            if (!bday) {
                alert('Please enter your date of birth.');
                document.getElementById('birthday').focus();
                return false;
            }
            if (!gender) {
                alert('Please select your gender.');
                document.getElementById('gender').focus();
                return false;
            }
            if (type !== 'personal' && !dept) {
                alert('Please select your College affiliation.');
                document.getElementById('department_id').focus();
                return false;
            }
        } else if (step === 3) {
            const email = document.getElementById('email').value.trim();
            const username = document.getElementById('username').value.trim();
            if (!email || !email.includes('@')) {
                alert('Please enter a valid email address.');
                document.getElementById('email').focus();
                return false;
            }
            if (!username || username.length < 3) {
                alert('Please choose a username of at least 3 characters.');
                document.getElementById('username').focus();
                return false;
            }
        } else if (step === 4) {
            const pass = document.getElementById('password').value;
            const cpass = document.getElementById('confirm_password').value;
            if (pass.length < 8) {
                alert('Password must be at least 8 characters long.');
                document.getElementById('password').focus();
                return false;
            }
            if (pass !== cpass) {
                alert('Passwords do not match. Please re-enter.');
                document.getElementById('confirm_password').focus();
                return false;
            }
        } else if (step === 5) {
            const phone = document.getElementById('phone').value.trim();
            if (!phone || phone.length < 7) {
                alert('Please enter a valid mobile phone number.');
                document.getElementById('phone').focus();
                return false;
            }
        }
        return true;
    }

    function generateSuggestions() {
        const first = document.getElementById('first_name')?.value.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || '';
        const last = document.getElementById('last_name')?.value.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || '';

        // Suggest username if empty and not manually edited
        const uInput = document.getElementById('username');
        if (uInput && !uInput.dataset.manuallyEdited && !uInput.value && first) {
            uInput.value = last ? `${first}_${last}` : first;
        }
    }

    function setEmailValue(val) {
        document.getElementById('email').value = val;
        syncUsernameWithEmail();
    }

    function syncUsernameWithEmail() {
        const email = document.getElementById('email').value.trim();
        const uInput = document.getElementById('username');
        if (email && uInput && !uInput.dataset.manuallyEdited) {
            const prefix = email.split('@')[0].replace(/[^a-zA-Z0-9_.-]/g, '');
            if (prefix) {
                uInput.value = prefix;
            }
        }
    }

    document.getElementById('username')?.addEventListener('input', () => {
        document.getElementById('username').dataset.manuallyEdited = 'true';
    });

    function togglePasswordVisibility(fieldId, btn) {
        const input = document.getElementById(fieldId);
        const icon = btn.querySelector('i');
        if (!input || !icon) return;
        const isPass = input.type === 'password';
        input.type = isPass ? 'text' : 'password';
        icon.className = isPass ? 'ri-eye-off-line' : 'ri-eye-line';
        icon.style.color = isPass ? '#15803d' : '#64748b';
    }

    function checkPasswordStrength() {
        const pass = document.getElementById('password').value;
        const bar = document.getElementById('strengthBar');
        let score = 0;

        const hasLen = pass.length >= 8;
        const hasNum = /\d/.test(pass);
        const hasCap = /[A-Z]/.test(pass);
        const hasSym = /[^A-Za-z0-9]/.test(pass);

        setReqStatus('req-len', hasLen);
        setReqStatus('req-num', hasNum);
        setReqStatus('req-cap', hasCap);
        setReqStatus('req-sym', hasSym);

        if (hasLen) score += 25;
        if (hasNum) score += 25;
        if (hasCap) score += 25;
        if (hasSym) score += 25;

        bar.style.width = score + '%';
        if (score <= 25) {
            bar.style.background = '#ef4444';
        } else if (score <= 50) {
            bar.style.background = '#f59e0b';
        } else if (score <= 75) {
            bar.style.background = '#3b82f6';
        } else {
            bar.style.background = '#16a34a';
        }

        checkPasswordMatch();
    }

    function setReqStatus(id, valid) {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.toggle('valid', valid);
        el.querySelector('i').className = valid ? 'ri-checkbox-circle-fill' : 'ri-circle-line';
    }

    function checkPasswordMatch() {
        const pass = document.getElementById('password').value;
        const cpass = document.getElementById('confirm_password').value;
        const msg = document.getElementById('matchMessage');
        if (!msg) return;

        if (!cpass) {
            msg.textContent = '';
            return;
        }

        if (pass === cpass) {
            msg.textContent = 'Passwords match';
            msg.style.color = '#16a34a';
        } else {
            msg.textContent = 'Passwords do not match';
            msg.style.color = '#ef4444';
        }
    }

    function updateRecap() {
        const type = document.getElementById('accountTypeInput')?.value || 'personal';
        const specificRole = document.getElementById('specificRoleInput')?.value || 'Research Director';
        const fName = document.getElementById('first_name').value.trim();
        const lName = document.getElementById('last_name').value.trim();
        const deptSelect = document.getElementById('department_id');
        let deptText = 'None (Institutional / OVPRE)';
        if (type !== 'personal') {
            deptText = deptSelect.options[deptSelect.selectedIndex]?.text || '-';
        }
        const email = document.getElementById('email').value.trim();
        const username = document.getElementById('username').value.trim();
        const phone = document.getElementById('phone').value.trim();

        let accountTypeLabel = 'Admin/Directors (' + specificRole + ')';
        if (type === 'child') {
            accountTypeLabel = 'Coordinator (' + specificRole + ')';
        } else if (type === 'work') {
            const displayRole = specificRole === 'Faculty Extensionist' ? 'Faculty Extensionist' : 'Faculty Researcher';
            accountTypeLabel = 'Faculty (' + displayRole + ')';
        }

        document.getElementById('recapAccountType').textContent = accountTypeLabel;
        document.getElementById('recapFullName').textContent = `${fName} ${lName}`.trim() || '-';
        document.getElementById('recapCollege').textContent = deptText;
        document.getElementById('recapEmailUser').textContent = `${email} (${username})`;
        document.getElementById('recapPhone').textContent = phone || 'Verified';
    }

    // Terms & Privacy Policy Modal Logic
    function openTermsModal(tab = 'terms') {
        const modal = document.getElementById('termsPrivacyModal');
        if (!modal) return;
        switchTermsTab(tab);
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
    }

    function closeTermsModal() {
        const modal = document.getElementById('termsPrivacyModal');
        if (!modal) return;
        modal.classList.remove('open');
        document.body.style.overflow = '';
    }

    function switchTermsTab(tab) {
        const tabTerms = document.getElementById('tabBtnTerms');
        const tabPrivacy = document.getElementById('tabBtnPrivacy');
        const contentTerms = document.getElementById('contentTerms');
        const contentPrivacy = document.getElementById('contentPrivacy');
        const titleSpan = document.getElementById('termsModalHeaderTitle');

        if (tab === 'privacy') {
            tabPrivacy?.classList.add('active');
            tabTerms?.classList.remove('active');
            if (contentTerms) contentTerms.style.display = 'none';
            if (contentPrivacy) contentPrivacy.style.display = 'block';
            if (titleSpan) titleSpan.textContent = 'Data Privacy Policy';
        } else {
            tabTerms?.classList.add('active');
            tabPrivacy?.classList.remove('active');
            if (contentTerms) contentTerms.style.display = 'block';
            if (contentPrivacy) contentPrivacy.style.display = 'none';
            if (titleSpan) titleSpan.textContent = 'Terms and Conditions';
        }
    }

    function agreeAndCloseTerms() {
        const cb = document.getElementById('termsCheckbox');
        if (cb) cb.checked = true;
        closeTermsModal();
    }

    // Modal background click & escape key handlers
    document.getElementById('adminDirectorModal')?.addEventListener('click', (e) => {
        if (e.target.id === 'adminDirectorModal') closeAdminDirectorModal();
    });
    document.getElementById('coordinatorModal')?.addEventListener('click', (e) => {
        if (e.target.id === 'coordinatorModal') closeCoordinatorModal();
    });
    document.getElementById('facultyModal')?.addEventListener('click', (e) => {
        if (e.target.id === 'facultyModal') closeFacultyModal();
    });
    document.getElementById('termsPrivacyModal')?.addEventListener('click', (e) => {
        if (e.target.id === 'termsPrivacyModal') closeTermsModal();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAdminDirectorModal();
            closeCoordinatorModal();
            closeFacultyModal();
            closeTermsModal();
        }
    });

    // Registration form submit handler
    document.getElementById('registrationForm')?.addEventListener('submit', function(e) {
        const cb = document.getElementById('termsCheckbox');
        if (cb && !cb.checked) {
            e.preventDefault();
            openTermsModal('terms');
            return false;
        }
        const submitBtn = document.getElementById('btnSubmit');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="ri-loader-4-line ri-spin"></i> Creating Account &amp; Signing In...';
        }
    });

    // Initialize college affiliation visibility based on default selected role
    syncCollegeVisibility();
</script>

</body>
</html>
