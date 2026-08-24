from __future__ import annotations

import smtplib
from email.message import EmailMessage

from .celery_app import celery_app
from app.security.secrets_manager import SecretsManager

SMTP_HOST = SecretsManager.get_secret("SMTP_HOST", "")
SMTP_PORT = int(SecretsManager.get_secret("SMTP_PORT", "587"))
SMTP_USER = SecretsManager.get_secret("SMTP_USER", "")
SMTP_PASSWORD = SecretsManager.get_secret("SMTP_PASSWORD", "")
EMAIL_FROM = SecretsManager.get_secret("EMAIL_FROM", "TalxBird <no-reply@talxbird.com>")


def send_email(to: str, subject: str, text: str, html: str | None = None) -> None:
    if not SMTP_HOST or not SMTP_USER or not SMTP_PASSWORD:
        raise RuntimeError("SMTP configuration is not set. Please configure SMTP_HOST, SMTP_USER, and SMTP_PASSWORD.")

    message = EmailMessage()
    message["From"] = EMAIL_FROM
    message["To"] = to
    message["Subject"] = subject
    message.set_content(text)
    if html:
        message.add_alternative(html, subtype="html")

    if SMTP_PORT == 465:
        smtp_class = smtplib.SMTP_SSL
    else:
        smtp_class = smtplib.SMTP

    with smtp_class(SMTP_HOST, SMTP_PORT, timeout=30) as smtp:
        if SMTP_PORT != 465:
            smtp.starttls()
        smtp.login(SMTP_USER, SMTP_PASSWORD)
        smtp.send_message(message)


def send_welcome_email(name: str, to_email: str) -> None:
    subject = "Welcome to TalxBird"
    text = (
        f"Hi {name},\n\n"
        "Welcome to TalxBird! Your account is now active and you can start using the platform to connect with recruiters or find top talent.\n\n"
        "If you have any questions, just reply to this email.\n\n"
        "Best regards,\n"
        "The TalxBird Team"
    )
    html = (
        f"<p>Hi {name},</p>"
        "<p>Welcome to <strong>TalxBird</strong>! Your account is now active and you can start using the platform to connect with recruiters or find top talent.</p>"
        "<p>If you have any questions, just reply to this email.</p>"
        "<p>Best regards,<br>The TalxBird Team</p>"
    )
    send_email(to_email, subject, text, html)


def send_payment_receipt(name: str, to_email: str, plan: str, amount: str) -> None:
    subject = "Your TalxBird payment was successful"
    text = (
        f"Hi {name},\n\n"
        f"Thanks for subscribing to the {plan} plan. We have successfully processed your payment of {amount}.\n\n"
        "You can now enjoy premium access on TalxBird.\n\n"
        "Best regards,\n"
        "The TalxBird Team"
    )
    html = (
        f"<p>Hi {name},</p>"
        f"<p>Thanks for subscribing to the <strong>{plan}</strong> plan. We have successfully processed your payment of <strong>{amount}</strong>.</p>"
        "<p>You can now enjoy premium access on TalxBird.</p>"
        "<p>Best regards,<br>The TalxBird Team</p>"
    )
    send_email(to_email, subject, text, html)


@celery_app.task(name='talxbird.send_welcome_email')
def send_welcome_email_task(name: str, to_email: str) -> None:
    send_welcome_email(name, to_email)


@celery_app.task(name='talxbird.send_payment_receipt')
def send_payment_receipt_task(name: str, to_email: str, plan: str, amount: str) -> None:
    send_payment_receipt(name, to_email, plan, amount)


def send_job_match_notification(name: str, to_email: str, job_title: str, company: str, score: int) -> None:
    subject = f"New AI Match: {job_title} at {company}"
    text = (
        f"Hi {name},\n\n"
        f"Your AI Job Agent has found a new matching job posting: {job_title} at {company} with a {score}% match score!\n\n"
        "Log in to TalxBird to view the full details and apply.\n\n"
        "Best regards,\n"
        "Your AI Job Agent"
    )
    html = (
        f"<p>Hi {name},</p>"
        f"<p>Your <strong>AI Job Agent</strong> has found a new matching job posting: <strong>{job_title}</strong> at <strong>{company}</strong> with a <strong>{score}% match score</strong>!</p>"
        "<p><a href='http://localhost:3000/applicant/ai-agent'>View recommendations in your dashboard</a></p>"
        "<p>Best regards,<br>Your AI Job Agent</p>"
    )
    send_email(to_email, subject, text, html)


@celery_app.task(name='talxbird.send_job_match_notification')
def send_job_match_notification_task(name: str, to_email: str, job_title: str, company: str, score: int) -> None:
    try:
        send_job_match_notification(name, to_email, job_title, company, score)
    except Exception as e:
        print(f"Failed to send email match notification: {e}")


def send_password_reset_email(name: str, to_email: str, reset_link: str) -> None:
    subject = "Reset Your Password - TalxBird"
    text = (
        f"Hi {name},\n\n"
        "We received a request to reset your password on TalxBird. Please click the link below to set a new password:\n\n"
        f"{reset_link}\n\n"
        "This link will expire in 15 minutes. If you did not request this, you can safely ignore this email.\n\n"
        "Best regards,\n"
        "The TalxBird Team"
    )
    html = (
        f"<p>Hi {name},</p>"
        "<p>We received a request to reset your password on <strong>TalxBird</strong>.</p>"
        f"<p><a href='{reset_link}'>Click here to reset your password</a></p>"
        f"<p>Or copy and paste this link in your browser:<br><code>{reset_link}</code></p>"
        "<p>This link will expire in 15 minutes. If you did not request this, you can safely ignore this email.</p>"
        "<p>Best regards,<br>The TalxBird Team</p>"
    )
    try:
        send_email(to_email, subject, text, html)
    except Exception as e:
        print(f"SMTP not configured. Local dev reset link: {reset_link}. Error: {e}")


@celery_app.task(name='talxbird.send_password_reset_email')
def send_password_reset_email_task(name: str, to_email: str, reset_link: str) -> None:
    send_password_reset_email(name, to_email, reset_link)

