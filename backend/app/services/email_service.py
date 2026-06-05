import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.config import settings

def send_email(to_email: str, subject: str, html_content: str):
    """Sends a real email using SMTP configuration. Falls back to console log if SMTP is not set."""
    if not settings.smtp_host or not settings.smtp_user or not settings.smtp_password:
        print("\n=== Real Email NOT Sent (SMTP Config Missing) ===")
        print(f"To: {to_email}")
        print(f"Subject: {subject}")
        print(f"Body Preview:\n{html_content[:500]}...")
        print("=================================================\n")
        return {"success": False, "debug": True, "preview": html_content}

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.smtp_from
        msg["To"] = to_email

        part = MIMEText(html_content, "html")
        msg.attach(part)

        # Standard port fallback
        port = 587
        if ":" in settings.smtp_host:
            host_parts = settings.smtp_host.split(":")
            host = host_parts[0]
            port = int(host_parts[1])
        else:
            host = settings.smtp_host

        with smtplib.SMTP(host, port) as server:
            server.starttls()
            server.login(settings.smtp_user, settings.smtp_password)
            server.sendmail(settings.smtp_from, to_email, msg.as_string())
        
        print(f"Email successfully sent to {to_email} with subject: {subject}")
        return {"success": True, "debug": False}
    except Exception as e:
        print(f"Failed to send email to {to_email}: {str(e)}")
        return {"success": False, "debug": True, "preview": html_content}


def send_welcome_email(email: str, name: str):
    subject = "Welcome to MediSense AI!"
    html = f"""
    <html>
      <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
        <h2 style="color: #2563eb;">Welcome to MediSense AI, {name}!</h2>
        <p>Thank you for choosing MediSense AI as your healthcare intelligence partner.</p>
        <p>You can now upload medical reports, analyze prescriptions, setup medicine reminders, and track your health metrics.</p>
        <br>
        <p>Stay healthy,<br>The MediSense AI Team</p>
      </body>
    </html>
    """
    return send_email(email, subject, html)


def send_verification_email(email: str, code: str):
    subject = "Verify your MediSense AI Account"
    html = f"""
    <html>
      <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
        <h2 style="color: #06b6d4;">Email Verification Required</h2>
        <p>Please use the following 6-digit One-Time Password (OTP) to verify your account:</p>
        <div style="font-size: 28px; font-weight: bold; background-color: #f1f5f9; padding: 12px; display: inline-block; letter-spacing: 4px; border-radius: 8px;">
          {code}
        </div>
        <p>This code will expire in 15 minutes.</p>
        <br>
        <p>If you didn't request this code, please ignore this email.</p>
      </body>
    </html>
    """
    return send_email(email, subject, html)


def send_password_reset_email(email: str, reset_link: str):
    subject = "Reset your MediSense AI Password"
    html = f"""
    <html>
      <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
        <h2 style="color: #ef4444;">Password Reset Request</h2>
        <p>You requested a password reset for your MediSense AI account.</p>
        <p>Click the link below to set a new password:</p>
        <p><a href="{reset_link}" style="background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; display: inline-block;">Reset Password</a></p>
        <p>This link is valid for 1 hour. If the button above doesn't work, copy and paste this URL into your browser:</p>
        <p>{reset_link}</p>
      </body>
    </html>
    """
    return send_email(email, subject, html)


def send_medicine_reminder_email(email: str, name: str, medicine_name: str, dosage: str, time: str):
    subject = f"Medication Reminder: {medicine_name}"
    html = f"""
    <html>
      <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
        <h2 style="color: #10b981;">Medication Reminder</h2>
        <p>Hi {name},</p>
        <p>It's time to take your medication:</p>
        <ul>
          <li><strong>Medication:</strong> {medicine_name}</li>
          <li><strong>Dosage:</strong> {dosage}</li>
          <li><strong>Scheduled Time:</strong> {time}</li>
        </ul>
        <p>Please log in to your dashboard to mark this dose as taken.</p>
      </body>
    </html>
    """
    return send_email(email, subject, html)


def send_ai_report_summary_email(email: str, report_name: str, summary: str, risk_level: str):
    subject = f"AI Medical Summary: {report_name}"
    color = "#ef4444" if risk_level.lower() == "high" else "#f59e0b" if risk_level.lower() == "moderate" else "#10b981"
    html = f"""
    <html>
      <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
        <h2 style="color: #2563eb;">Your AI Medical Analysis is Ready</h2>
        <p>We have simplified your uploaded report: <strong>{report_name}</strong>.</p>
        <div style="border-left: 4px solid {color}; padding: 12px; background-color: #f8fafc; margin: 16px 0;">
          <p><strong>Risk Level:</strong> <span style="color: {color}; font-weight: bold; text-transform: uppercase;">{risk_level}</span></p>
          <p><strong>Summary:</strong> {summary}</p>
        </div>
        <p>Log in to your dashboard to view the detailed breakdown, full interactive charts, and drug interactions check.</p>
      </body>
    </html>
    """
    return send_email(email, subject, html)


def send_weekly_health_report_email(email: str, name: str, report_body: str):
    subject = "MediSense AI: Your Weekly Health Report Summary"
    html = f"""
    <html>
      <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
        <h2 style="color: #06b6d4;">Your Weekly Health Summary</h2>
        <p>Hi {name},</p>
        <p>Here is your weekly summary report generated by MediSense AI:</p>
        <div style="background-color: #f1f5f9; padding: 16px; border-radius: 8px; font-family: monospace; white-space: pre-wrap;">
          {report_body}
        </div>
        <p>Keep tracking your wellness metrics daily to achieve optimal results!</p>
      </body>
    </html>
    """
    return send_email(email, subject, html)
