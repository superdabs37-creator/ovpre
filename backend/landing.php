<?php
require_once __DIR__ . '/includes/bootstrap.php';
$currentUser = current_user();
$dashboardUrl = $currentUser ? role_dashboard_path((string) ($currentUser['role'] ?? '')) : null;
$pageTitle = "I-Record | Office of the Vice President for Research and Extension";
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo $pageTitle; ?></title>
    <link rel="icon" type="image/jpeg" href="assets/img/ovpre-logo.jpg?v=20261105-logo">

    <link rel="stylesheet" href="assets/css/style.css">
    <link rel="stylesheet" href="assets/css/landing.css?v=20261110-colors">
</head>

<body>

<!-- =========================
     NAVIGATION
========================= -->
<header class="header">
    <div class="container nav-container">

        <a class="landing-brand" href="#home" aria-label="I-Record home">
            <img src="assets/img/ovpre-logo.jpg" alt="">
            <span><strong>I-Record</strong><small>Research &amp; Extension</small></span>
        </a>

        <nav class="navbar">
            <a href="#home">Home</a>
            <a href="#about">About</a>
            <a href="#features">Features</a>
            <a href="#contact">Contact</a>
            <a href="register.php">Register</a>
        </nav>

    </div>
</header>


<!-- =========================
     HERO SECTION
========================= -->
<section id="home" class="hero">

    <!-- Ambient Animated Background -->
    <div class="hero-bg-animation" aria-hidden="true">
        <div class="bg-mesh-grid"></div>
        <span class="bg-orb orb-1"></span>
        <span class="bg-orb orb-2"></span>
        <span class="bg-orb orb-3"></span>
        <span class="bg-orb orb-4"></span>
    </div>

    <div class="container hero-content">

        <div class="hero-text">

            <div class="hero-identity">
                <div class="welcome-logos">
                <img src="assets/img/dlsp-seal.jpg" alt="Dalubhasaan ng Lungsod ng San Pablo seal">
                <img src="assets/img/ovpre-logo.jpg" alt="Dalubhasaan ng Lungsod ng San Pablo OVPRE seal">
                </div>
                <span class="welcome-text">OFFICE OF THE VICE PRESIDENT FOR RESEARCH AND EXTENSION</span>
            </div>

            <h2>I-Record Management System</h2>

            <p>
                One secure workspace to submit proposals, track projects,
                schedule activities, and find important records with ease.
            </p>

            <div class="hero-buttons">

                <?php if ($currentUser && $dashboardUrl): ?>
                    <a href="<?php echo h($dashboardUrl); ?>" class="primary-btn">
                        Go to Dashboard
                    </a>
                <?php else: ?>
                    <a href="index.php" class="primary-btn">
                        Sign in to I-Record
                    </a>
                <?php endif; ?>

                <a href="#about" class="secondary-btn">
                    Explore the system
                </a>

            </div>

        </div>

    </div>

</section>


<!-- =========================
     FEATURES SECTION
========================= -->
<section id="features" class="features-section">

    <div class="container">

        <div class="section-heading">

            <span>WHAT WE OFFER</span>

            <h2>System Features</h2>

            <p>
                I-Record provides essential tools for efficient
                research and extension record management.
            </p>

        </div>


        <div class="features-grid">

            <div class="feature-card">

                <div class="feature-icon">📁</div>

                <h3>Record Management</h3>

                <p>
                    Organize and manage research and extension
                    documents in one centralized system.
                </p>

            </div>


            <div class="feature-card">

                <div class="feature-icon">🔍</div>

                <h3>Easy Retrieval</h3>

                <p>
                    Quickly search and access important records
                    whenever they are needed.
                </p>

            </div>


            <div class="feature-card">

                <div class="feature-icon">🔐</div>

                <h3>Secure Access</h3>

                <p>
                    Protect records through authorized user access
                    and secure account management.
                </p>

            </div>


            <div class="feature-card">

                <div class="feature-icon">📊</div>

                <h3>Reports & Monitoring</h3>

                <p>
                    Monitor research and extension activities and
                    generate useful reports.
                </p>

            </div>

        </div>

    </div>

</section>


<!-- =========================
     ABOUT SECTION
========================= -->
<section id="about" class="about-section">

    <div class="container about-content">

        <div class="about-image">

            <div class="about-box">

                <span class="big-icon">🗂️</span>

                <h3>Centralized Records</h3>

                <p>
                    Organized. Accessible. Secure.
                </p>

            </div>

        </div>


        <div class="about-text">

            <span class="section-label">
                ABOUT I-RECORD
            </span>

            <h2>
                Simplifying Research and Extension Records
            </h2>

            <p>
                I-Record is a web-based record management system
                developed for the Office of the Vice President for
                Research and Extension.
            </p>

            <p>
                The system provides a centralized platform for
                storing, organizing, monitoring, and retrieving
                digital research and extension records.
            </p>

            <p>
                It aims to reduce manual paperwork, prevent misplaced
                records, improve document organization, and make
                information retrieval faster and more efficient.
            </p>

        </div>

    </div>

</section>


<!-- =========================
     CONTACT SECTION
========================= -->
<section id="contact" class="contact-section">

    <div class="container contact-content">

        <div>

            <span class="section-label">
                GET IN TOUCH
            </span>

            <h2>
                Office of the Vice President for
                Research and Extension
            </h2>

            <p>
                For inquiries and assistance regarding research,
                extension activities, and records management,
                please contact the office.
            </p>

        </div>


        <div class="contact-card">

            <div class="contact-item">

                <span>📍</span>

                <div>
                    <strong>Office</strong>

                    <p>
                        Dalubhasaan ng Lungsod ng San Pablo
                    </p>
                </div>

            </div>


            <div class="contact-item">

                <span>✉️</span>

                <div>
                    <strong>Email</strong>

                    <p>
                        ovpre.dlsp@gmail.com
                    </p>
                </div>

            </div>

        </div>

    </div>

</section>


<!-- =========================
     FOOTER
========================= -->
<footer class="footer">

    <div class="container footer-content">

        <div>

            <h3>I-Record</h3>

            <p>
                Web-Based Record Management System
            </p>

        </div>


        <div>

            <p>
                © <?php echo date("Y"); ?> I-Record.
                All Rights Reserved.
            </p>

        </div>

    </div>

</footer>

<script>
document.addEventListener('DOMContentLoaded', function () {
    const header = document.querySelector('.header');
    function updateHeader() {
        if (window.scrollY > 20) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    }
    window.addEventListener('scroll', updateHeader, { passive: true });
    updateHeader();
});
</script>

</body>
</html>
