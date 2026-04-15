"""
ReguLens AI — Demo Setup Script
Run once after installation to create demo user, sample PDFs, and a demo project.

Usage:
    python setup_demo.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.database import engine, SessionLocal, Base
from app.core.security import get_password_hash
from app.models.user import User
from app.models.analysis import Analysis, ChatMessage
from app.models.project import Project, ProjectAnalysis


# ── Sample document content ───────────────────────────────────────────────────

REGULATORY_CONTENT = """\
RESERVE BANK OF INDIA
MASTER DIRECTION ON DIGITAL PAYMENT SECURITY CONTROLS

Ref. No. RBI/2021-22/86
Date: February 18, 2022

1. AUTHENTICATION REQUIREMENTS

1.1 Multi-Factor Authentication
All payment systems shall implement multi-factor authentication (MFA) for all customer-facing
transactions above a risk threshold. Banks must ensure that at least two independent authentication
factors are used. MFA must include something the user knows (password/PIN), something the user has
(OTP/hardware token), or something the user is (biometric). The implementation deadline is 90 days
from the date of this circular.

All privileged user access to payment infrastructure must be protected by MFA without exception.
Session-based OTPs must expire within 5 minutes of generation.

1.2 Session Management
Banks must implement secure session management with automatic timeout after 15 minutes of inactivity
for all internet banking and payment applications. Session tokens must be cryptographically secure
using industry-standard algorithms (minimum 128-bit entropy) and must be invalidated upon logout or
session expiry. All active sessions must be logged with timestamps, IP addresses, and device fingerprints.

1.3 Password Policy
Password policies must mandate minimum 8-character passwords with complexity requirements including
uppercase, lowercase, numeric, and special characters. Passwords must be stored using bcrypt or
Argon2 hashing algorithms. Password history of last 12 passwords must be maintained to prevent reuse.

2. DATA PROTECTION AND ENCRYPTION

2.1 Data Encryption Standards
All customer payment data must be encrypted using AES-256 at rest and TLS 1.3 in transit.
Banks must maintain encryption key management procedures with annual key rotation schedules.
Sensitive data including card numbers (PAN), account numbers, and CVV must never be stored in
plaintext under any circumstances. Key management systems must be HSM-based for production environments.

2.2 Data Retention Policy
Customer transaction data must be retained for a minimum of 5 years as per regulatory requirements.
After the retention period, data must be securely destroyed using NIST-approved methods (DoD 5220.22-M
or equivalent). Data destruction certificates must be maintained and made available for regulatory audit
within 48 hours of request.

2.3 Data Classification
Banks must implement a formal data classification policy covering Public, Internal, Confidential, and
Restricted categories. Payment data falls under Restricted classification and must be treated accordingly
with access controls, encryption, and audit logging.

3. INCIDENT RESPONSE

3.1 Security Incident Reporting
Any security incident affecting payment systems must be reported to RBI within 6 hours of detection.
This includes data breaches, system compromises, fraud attempts above thresholds, and DDoS attacks.
Banks must maintain a dedicated 24/7 incident response team for payment system security.
Post-incident reports must be submitted within 30 days with root cause analysis and corrective actions.

3.2 Incident Classification
Incidents must be classified as Critical, High, Medium, or Low based on defined criteria.
Critical incidents require immediate escalation to Board level and RBI notification within 6 hours.
A documented incident response playbook must be maintained and reviewed annually.

3.3 Business Continuity
Banks must maintain a tested Business Continuity Plan (BCP) for all critical payment systems.
Recovery Time Objective (RTO) must not exceed 4 hours for critical payment infrastructure.
Recovery Point Objective (RPO) must not exceed 2 hours. Annual BCP drills must be conducted and
results reported to the Board Risk Committee within 30 days.

4. VENDOR MANAGEMENT

4.1 Third-Party Risk Assessment
All third-party payment service providers must undergo annual security assessments covering
infrastructure security, data protection practices, incident response capabilities, and regulatory
compliance status. Banks must maintain contracts with security clauses ensuring vendor compliance.
Vendor access to payment systems must be monitored, logged, and reviewed quarterly.

4.2 Vendor Onboarding
A formal vendor onboarding process must include security due diligence, contractual security obligations,
right-to-audit clauses, and minimum security standards documentation. Critical vendors must provide
annual SOC 2 Type II or equivalent certification.

5. AUDIT AND COMPLIANCE

5.1 Regular Audits
Banks must conduct quarterly internal audits of payment security controls against this framework.
Annual external audits by RBI-approved auditors are mandatory for all payment system operators.
Audit findings must be remediated within timelines specified: Critical within 30 days, High within
60 days, Medium within 90 days.

5.2 Penetration Testing
Annual penetration testing of all internet-facing payment applications and infrastructure is mandatory.
Critical vulnerabilities identified during penetration testing must be remediated within 14 days.
Penetration testing reports must be made available to RBI on request.

5.3 Security Monitoring
Real-time security monitoring using SIEM (Security Information and Event Management) systems must be
implemented for all payment infrastructure. Automated alerts must be configured for suspicious activity,
failed authentication attempts, and anomalous transaction patterns.
"""

POLICY_CONTENT = """\
BARCLAYS DIGITAL PAYMENT SECURITY POLICY
Version 2.1 | Approved: January 2022

SECTION A: ACCESS CONTROL AND AUTHENTICATION

A.1 User Authentication
The bank requires password-based authentication for all digital banking services. Users must create
passwords with minimum 8 characters including alphanumeric characters. Password reset is available
through email verification. Two-factor authentication is available as an optional feature for
premium account holders upon request through the mobile banking application.

A.2 Account Lockout
Accounts are locked after 5 consecutive failed login attempts. Users can unlock accounts by
contacting customer support or using the self-service password reset feature via registered email.

A.3 Internal Access
Internal staff access to banking systems is controlled through Active Directory. Password expiry is
set to 90 days for all internal users. VPN is required for remote access to internal systems.

SECTION B: DATA MANAGEMENT

B.1 Customer Data Handling
Customer data is stored in our secure data centers in Mumbai and Pune. We use industry-standard
security measures to protect customer information. Our databases are protected by firewalls and
access controls. Data transmissions use SSL encryption for security.

B.2 Data Storage
Transaction records are maintained in our core banking system for the duration required by law.
Data backup is performed daily to offsite storage locations. Customer records are kept as required
by applicable laws and regulations.

B.3 Data Access
Access to customer data is restricted to authorized personnel on a need-to-know basis. All data
access is logged in the system audit trail. Periodic access reviews are conducted annually.

SECTION C: OPERATIONS AND MONITORING

C.1 System Monitoring
Our IT team monitors systems during business hours (9 AM to 6 PM, Monday to Friday). Security
alerts are reviewed by the IT security team on a priority basis. Major system outages are reported
to senior management within 24 hours of detection.

C.2 Incident Management
Security incidents are reported to the IT security team who assess the severity. Significant
incidents are escalated to the CISO. The bank maintains an incident log for tracking purposes.
Post-incident reviews are conducted for major incidents.

C.3 Backup and Recovery
Critical systems are backed up daily. Recovery procedures are documented in the DR plan. DR tests
are conducted annually. Recovery time targets are defined per system criticality.

SECTION D: VENDOR AND THIRD-PARTY MANAGEMENT

D.1 Vendor Relationships
Third-party vendors are selected through our procurement process. Vendors must sign our standard
service agreement which includes confidentiality provisions and data protection clauses.
Vendor performance is reviewed as part of standard contract management.

D.2 Cloud Services
Cloud service providers are assessed for security compliance before engagement. Annual security
reviews are conducted for critical cloud vendors.

SECTION E: REGULATORY COMPLIANCE

E.1 Regulatory Framework
The bank complies with applicable banking regulations including RBI guidelines, IT Act 2000, and
NPCI guidelines. Compliance reviews are conducted annually by our internal compliance team.
Regulatory changes are tracked by our legal and compliance department.

E.2 Audit Support
The bank supports regulatory audits by providing requested documentation and access. Internal
audit findings are tracked to closure. External audit results are reviewed by the Audit Committee.
"""


def create_sample_pdf(path: str, content: str, title: str):
    """Create a text-based PDF file."""
    try:
        import fitz
        doc = fitz.open()
        # Split content into pages of ~3000 chars
        chunks = [content[i:i+3000] for i in range(0, len(content), 3000)]
        for chunk in chunks:
            page = doc.new_page()
            page.insert_text((50, 50), chunk, fontsize=9, fontname="helv")
        doc.save(path)
        doc.close()
        print(f"  ✓ Created PDF: {os.path.basename(path)}")
    except Exception as e:
        # Fallback: text file if PyMuPDF fails
        with open(path.replace('.pdf', '.txt'), 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"  ✓ Created text fallback (rename to .pdf): {os.path.basename(path)}")


def main():
    print("\n🚀 ReguLens AI — Demo Setup\n" + "─" * 40)

    # Create tables
    Base.metadata.create_all(bind=engine)
    print("✓ Database tables created")

    db = SessionLocal()
    try:
        # Create demo user
        demo_email = "demo@bank.com"
        user = db.query(User).filter(User.email == demo_email).first()
        if user:
            print(f"✓ Demo user already exists: {demo_email}")
        else:
            user = User(
                email=demo_email,
                full_name="Demo Compliance Officer",
                hashed_password=get_password_hash("demo1234"),
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            print(f"✓ Demo user created: {demo_email} / demo1234")

        # Create demo project
        existing_project = db.query(Project).filter(Project.user_id == user.id).first()
        if not existing_project:
            project = Project(
                user_id=user.id,
                name="RBI Digital Payments Q1 2025",
                description="Analysis of RBI Master Direction on Digital Payment Security Controls against current bank policy",
                color="3D8BFF",
                framework="RBI",
            )
            db.add(project)
            db.commit()
            print("✓ Demo project created: RBI Digital Payments Q1 2025")
        else:
            print("✓ Demo project already exists")

    finally:
        db.close()

    # Create sample PDFs
    data_dir = os.path.join(os.path.dirname(__file__), "data")
    os.makedirs(data_dir, exist_ok=True)

    create_sample_pdf(
        os.path.join(data_dir, "sample_regulatory.pdf"),
        REGULATORY_CONTENT,
        "RBI Master Direction"
    )
    create_sample_pdf(
        os.path.join(data_dir, "sample_policy.pdf"),
        POLICY_CONTENT,
        "Barclays Payment Security Policy"
    )

    print("\n" + "─" * 40)
    print("✅ Setup complete!\n")
    print("Demo Credentials:")
    print("  Email:    demo@bank.com")
    print("  Password: demo1234\n")
    print("Sample PDFs ready in backend/data/:")
    print("  • sample_regulatory.pdf  (RBI Master Direction)")
    print("  • sample_policy.pdf      (Bank Policy — intentionally incomplete)")
    print("\nExpected Results after analysis:")
    print("  • MFA → Not Addressed (policy lacks explicit MFA mandate)")
    print("  • AES-256 encryption → Partially Compliant (SSL mentioned, no AES-256)")
    print("  • Incident reporting 6hr → Not Addressed (policy says 24hr)")
    print("  • Penetration testing → Not Addressed (not mentioned in policy)")
    print("  • Data retention 5yr → Partially Compliant\n")
    print("Start the server:")
    print("  uvicorn app.main:app --reload --port 8000")
    print("  # Then: cd ../frontend && npm run dev")


if __name__ == "__main__":
    main()
