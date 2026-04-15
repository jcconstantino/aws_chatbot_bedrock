import React from 'react';
import './Website.css';

const features = [
  { icon: '👤', title: 'Employee Records', desc: 'Centralized employee profiles with personal details, job history, and secure document management.' },
  { icon: '📅', title: 'Leave Management', desc: 'Apply, approve, and track leave requests with automated balance calculations and calendar sync.' },
  { icon: '💰', title: 'Payroll & Benefits', desc: 'Streamlined payroll processing, tax computation, and comprehensive benefits administration.' },
  { icon: '📊', title: 'Performance Reviews', desc: 'Goal setting, performance evaluations, and 360-degree feedback tracking for every team member.' },
  { icon: '🎓', title: 'Training & Development', desc: 'Learning management, training schedules, certification tracking, and reimbursement workflows.' },
  { icon: '📋', title: 'Recruitment & Onboarding', desc: 'End-to-end hiring workflow from job posting to seamless new hire onboarding experience.' },
];

const stats = [
  { value: '500+', label: 'Employees Managed' },
  { value: '98%', label: 'Satisfaction Rate' },
  { value: '24/7', label: 'Self-Service Access' },
  { value: '3 min', label: 'Avg. Request Time' },
];

const announcements = [
  { date: 'April 10, 2026', tag: 'Benefits', title: 'Open Enrollment for Health Benefits — May 2026', desc: 'Annual health benefits enrollment opens May 1. Review plan options and update your selections through the portal.' },
  { date: 'April 3, 2026', tag: 'Policy', title: 'New Remote Work Policy Effective April 15', desc: 'Updated guidelines for hybrid and remote work arrangements have been approved by management.' },
  { date: 'March 25, 2026', tag: 'Performance', title: 'Q1 Performance Review Cycle Now Open', desc: 'Managers and employees can now submit Q1 performance reviews through the HRIS portal.' },
];

export default function Website() {
  return (
    <>
      {/* Top utility bar */}
      <div className="top-bar">
        <div className="container top-bar-inner">
          <span className="top-brand">HRIS</span>
          <div className="top-links">
            <a href="#help">Help Center</a>
            <a href="#policy">Policies</a>
            <a href="#contact">Contact HR</a>
            <a href="#login" className="top-login">Log In</a>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="header">
        <div className="container header-inner">
          <div className="logo-group">
            <div className="logo">
              <svg viewBox="0 0 40 40" width="40" height="40" fill="none">
                <rect width="40" height="40" rx="10" fill="#4F46E5"/>
                <path d="M12 14h6v12h-6zM22 10h6v16h-6z" fill="#fff" opacity=".9"/>
                <path d="M17 20h8" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"/>
              </svg>
            </div>
            <div>
              <h1>HRIS Portal</h1>
              <p className="subtitle">Human Resource Information System</p>
            </div>
          </div>
          <nav className="header-nav">
            {['Home','Directory','Leave','Payroll','Performance','Training'].map(item => (
              <a key={item} href={`#${item}`} className={item === 'Home' ? 'active' : ''}>{item}</a>
            ))}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="hero">
        <div className="container hero-content">
          <div className="hero-badge">Your all-in-one HR platform</div>
          <h2>Empower Your People.<br/>Simplify Your HR.</h2>
          <p>Manage employee records, payroll, leave, performance, and recruitment in one elegant platform. Self-service tools and real-time insights for modern HR teams.</p>
          <div className="hero-actions">
            <a href="#get-started" className="btn-primary">Get Started</a>
            <a href="#learn-more" className="btn-secondary">Learn More →</a>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-card card-1">
            <div className="hc-icon">📊</div>
            <div><div className="hc-title">Performance</div><div className="hc-sub">Q1 reviews open</div></div>
          </div>
          <div className="hero-card card-2">
            <div className="hc-icon">✅</div>
            <div><div className="hc-title">Leave Approved</div><div className="hc-sub">Apr 21–23, 2026</div></div>
          </div>
          <div className="hero-card card-3">
            <div className="hc-icon">💰</div>
            <div><div className="hc-title">Payslip Ready</div><div className="hc-sub">April 20, 2026</div></div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="stats">
        <div className="container stats-grid">
          {stats.map(s => (
            <div className="stat-item" key={s.label}>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="features" id="features">
        <div className="container">
          <div className="section-header">
            <span className="section-badge">Platform Features</span>
            <h2>Everything your HR team needs</h2>
            <p>A comprehensive suite of tools designed to streamline every aspect of human resource management.</p>
          </div>
          <div className="features-grid">
            {features.map(f => (
              <div className="feature-card" key={f.title}>
                <div className="feature-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Announcements */}
      <section className="announcements" id="announcements">
        <div className="container">
          <div className="section-header">
            <span className="section-badge">Stay Updated</span>
            <h2>HR Announcements</h2>
            <p>The latest updates, policy changes, and important dates from the HR department.</p>
          </div>
          <div className="announce-grid">
            {announcements.map(a => (
              <div className="announce-card" key={a.title}>
                <div className="announce-top">
                  <span className="announce-tag">{a.tag}</span>
                  <span className="announce-date">{a.date}</span>
                </div>
                <h3>{a.title}</h3>
                <p>{a.desc}</p>
                <a href="#read" className="announce-link">Read more →</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta">
        <div className="container cta-inner">
          <h2>Need help? Ask our HR Assistant.</h2>
          <p>Our AI-powered chatbot can answer your questions about leave, payroll, benefits, company policies, and more — instantly.</p>
          <div className="cta-hint">💬 Click the chat icon in the bottom-right corner to get started</div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <div className="footer-logo">
              <svg viewBox="0 0 32 32" width="28" height="28" fill="none">
                <rect width="32" height="32" rx="8" fill="#4F46E5"/>
                <path d="M10 12h5v9h-5zM18 9h5v12h-5z" fill="#fff" opacity=".9"/>
                <path d="M14 16h6" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <span>HRIS Portal</span>
            </div>
            <p>Human Resources Department<br/>Acme Corporation<br/>123 Business Avenue, Metro City</p>
          </div>
          <div>
            <h4>Quick Links</h4>
            <ul><li><a href="#l">Leave Application</a></li><li><a href="#p">Payslip Download</a></li><li><a href="#d">Employee Directory</a></li><li><a href="#h">HR Handbook</a></li></ul>
          </div>
          <div>
            <h4>Resources</h4>
            <ul><li><a href="#f">FAQs</a></li><li><a href="#t">Training Calendar</a></li><li><a href="#b">Benefits Guide</a></li><li><a href="#c">Company Policies</a></li></ul>
          </div>
          <div>
            <h4>Contact HR</h4>
            <ul><li>hr@acmecorp.com</li><li>Extension 1001</li><li>Mon–Fri, 8AM–5PM</li></ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>&copy; 2026 HRIS Portal — Acme Corporation. All rights reserved.</span>
          <span className="footer-demo">Demo Website</span>
        </div>
      </footer>
    </>
  );
}
