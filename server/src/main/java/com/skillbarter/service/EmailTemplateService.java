package com.skillbarter.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Separated, reusable responsive HTML email template system.
 * Brand: SkillBarter — "Learn Together, Grow Together"
 * Theme: Professional Navy Blue (#0F2942), White (#FFFFFF), Subtle Blue/Gold accents.
 */
@Service
public class EmailTemplateService {

    public enum TemplateType {
        REGISTRATION_OTP,
        RESEND_OTP,
        FORGOT_PASSWORD_OTP,
        WELCOME,
        PASSWORD_CHANGED_ALERT,
        EXCHANGE_REQUEST_NEW,
        EXCHANGE_STATUS_UPDATED,
        MUTUAL_APPROVAL_CONFIRMED,
        MEETING_SCHEDULED,
        MEETING_UPDATED_OR_CANCELLED,
        MEETING_REMINDER,
        WORKER_TASK_ASSIGNED,
        WORKER_TASK_STATUS_UPDATE,
        CERTIFICATE_VERIFIED,
        CERTIFICATE_DOWNLOAD_READY
    }

    public record RenderedEmail(String subject, String html) {}

    private final String frontendUrl;
    private final String supportEmail;

    public EmailTemplateService(
            @Value("${app.frontend.url:http://localhost:3000}") String frontendUrl,
            @Value("${app.mail.support-email:}") String supportEmail
    ) {
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
        this.supportEmail = supportEmail;
    }

    public RenderedEmail registrationOtp(String name, String otp, int expiryMinutes) {
        return new RenderedEmail(
                "Verify your SkillBarter account",
                wrap("Verify Your Email",
                        "Hi " + esc(name) + ", use the one-time code below to verify your SkillBarter college email and unlock your 2 starting Skill Credits.",
                        otpBox(otp, expiryMinutes),
                        null, null,
                        "If you did not create a SkillBarter account, you can safely ignore this email.")
        );
    }

    public RenderedEmail resendOtp(String name, String otp, int expiryMinutes) {
        return new RenderedEmail(
                "Your new SkillBarter verification code",
                wrap("Verification Code Resent",
                        "Hi " + esc(name) + ", here is your newly issued one-time verification code. Any previous code is no longer valid.",
                        otpBox(otp, expiryMinutes),
                        null, null,
                        "Never share this code with anyone. SkillBarter staff will never ask for your OTP.")
        );
    }

    public RenderedEmail forgotPasswordOtp(String name, String otp, int expiryMinutes) {
        return new RenderedEmail(
                "Reset your SkillBarter password",
                wrap("Password Reset Request",
                        "Hi " + esc(name) + ", we received a request to reset your SkillBarter password. Use this one-time code to choose a new password.",
                        otpBox(otp, expiryMinutes),
                        "Reset Password", frontendUrl + "/forgot-password",
                        "If you did not request a password reset, ignore this email — your password has not changed.")
        );
    }

    public RenderedEmail welcome(String name) {
        String body = """
            <ul style="margin:12px 0 0;padding-left:20px;color:#334155;font-size:14px;line-height:1.8;">
              <li><strong>Create your skill profile:</strong> Add skills you can teach (OFFER) and want to learn (NEED).</li>
              <li><strong>Discover peers:</strong> Browse Direct 1-on-1 swaps or credit-based mentors across campuses.</li>
              <li><strong>Start exchanging:</strong> Send a request, align on mutual availability, and begin learning.</li>
            </ul>
            <p style="margin:14px 0 0;font-size:13px;color:#0F2942;background:#F1F5F9;padding:12px 14px;border-radius:8px;">
              <strong>2 Free Starting Skill Credits</strong> are active in your wallet after email verification.
            </p>
            """;
        return new RenderedEmail(
                "Welcome to SkillBarter, " + name + "!",
                wrap("Welcome to SkillBarter",
                        "Hi " + esc(name) + ", your college email is verified and your account is ready. Exchange skills with fellow students without spending money.",
                        body,
                        "Open Student Dashboard", frontendUrl + "/dashboard",
                        "We're glad to have you learning with us.")
        );
    }

    public RenderedEmail passwordChangedAlert(String name, String eventDateTime) {
        String info = "<div style=\"background:#FEF3C7;border-left:4px solid #D97706;padding:12px 16px;border-radius:6px;font-size:13px;color:#78350F;\">"
                + "<strong>Event time:</strong> " + esc(eventDateTime) + "<br/>"
                + "For your security, your actual password is never included in this email.</div>";
        String foot = "If this change was unauthorized, contact support immediately"
                + (supportEmail.isBlank() ? "." : " at " + esc(supportEmail) + ".");
        return new RenderedEmail(
                "Security alert: Your SkillBarter password was changed",
                wrap("Password Changed Alert",
                        "Hi " + esc(name) + ", this confirms that your SkillBarter account password was recently updated.",
                        info,
                        "Review Account Settings", frontendUrl + "/settings",
                        foot)
        );
    }

    public RenderedEmail exchangeRequestNew(String recipientName, String senderName, String skillSummary, String barterCode) {
        return new RenderedEmail(
                "New skill exchange request from " + senderName,
                wrap("New Skill Exchange Request",
                        "Hi " + esc(recipientName) + ", <strong>" + esc(senderName) + "</strong> sent you a new barter proposal (" + esc(barterCode) + ").",
                        detailCard("Exchange Details", skillSummary),
                        "Review Request", frontendUrl + "/barters",
                        "Accept or decline this request from your Barters dashboard.")
        );
    }

    public RenderedEmail exchangeStatusUpdated(String recipientName, String partnerName, String status, String barterCode, String skillSummary) {
        return new RenderedEmail(
                "Barter " + barterCode + " " + status.toLowerCase(),
                wrap("Skill Exchange " + esc(status),
                        "Hi " + esc(recipientName) + ", your skill exchange (" + esc(barterCode) + ") with <strong>" + esc(partnerName) + "</strong> is now <strong>" + esc(status) + "</strong>.",
                        detailCard("Exchange Summary", skillSummary),
                        "Open My Barters", frontendUrl + "/barters",
                        "Log in to view next steps and schedule availability.")
        );
    }

    public RenderedEmail mutualApprovalConfirmed(String recipientName, String partnerName, String barterCode) {
        return new RenderedEmail(
                "Weekly learning schedule confirmed · " + barterCode,
                wrap("Mutual Approval Confirmed",
                        "Hi " + esc(recipientName) + ", both you and <strong>" + esc(partnerName) + "</strong> have approved the learning exchange plan for <strong>" + esc(barterCode) + "</strong>.",
                        detailCard("Next Step", "Our platform team will publish official meeting links, visible 15 minutes before each session."),
                        "View Schedule", frontendUrl + "/barters",
                        "Thank you for keeping sessions within the 60-minute daily limit.")
        );
    }

    public RenderedEmail meetingScheduled(String recipientName, String sessionCode, String skill, String date, String timeRange, String timezone, String meetingLinkNote) {
        String details = "<strong>Session:</strong> " + esc(sessionCode) + "<br/>"
                + "<strong>Skill:</strong> " + esc(skill) + "<br/>"
                + "<strong>Date &amp; Time:</strong> " + esc(date) + " · " + esc(timeRange) + " (" + esc(timezone) + ")<br/>"
                + "<strong>Meeting Access:</strong> " + esc(meetingLinkNote);
        return new RenderedEmail(
                "Learning session scheduled · " + sessionCode,
                wrap("Meeting Scheduled",
                        "Hi " + esc(recipientName) + ", your SkillBarter learning session has been scheduled.",
                        detailCard("Session Information", details),
                        "Open Dashboard", frontendUrl + "/barters",
                        "Meeting links become accessible 15 minutes before the scheduled start time.")
        );
    }

    public RenderedEmail meetingUpdatedOrCancelled(String recipientName, String sessionCode, String actionLabel, String detailsText) {
        return new RenderedEmail(
                "Session " + sessionCode + " " + actionLabel.toLowerCase(),
                wrap("Meeting " + esc(actionLabel),
                        "Hi " + esc(recipientName) + ", your learning session <strong>" + esc(sessionCode) + "</strong> has been <strong>" + esc(actionLabel.toLowerCase()) + "</strong>.",
                        detailCard("Updated Details", esc(detailsText)),
                        "Check My Barters", frontendUrl + "/barters",
                        "Contact support if you need help adjusting your schedule.")
        );
    }

    public RenderedEmail meetingReminder(String recipientName, String sessionCode, String windowLabel, String date, String timeRange, String timezone, String meetingLink) {
        String linkHtml = (meetingLink != null && !meetingLink.isBlank())
                ? "<br/><strong>Meeting Link:</strong> <a href=\"" + esc(meetingLink) + "\" style=\"color:#2563EB;\">" + esc(meetingLink) + "</a>"
                : "<br/><strong>Meeting Link:</strong> Available on your dashboard 15 minutes before start.";
        String details = "<strong>Session:</strong> " + esc(sessionCode) + "<br/>"
                + "<strong>Starts in:</strong> " + esc(windowLabel) + "<br/>"
                + "<strong>Date &amp; Time:</strong> " + esc(date) + " · " + esc(timeRange) + " (" + esc(timezone) + ")"
                + linkHtml;
        return new RenderedEmail(
                "Reminder: Session " + sessionCode + " starts in " + windowLabel,
                wrap("Upcoming Session Reminder",
                        "Hi " + esc(recipientName) + ", this is a friendly reminder about your upcoming SkillBarter learning session.",
                        detailCard("Schedule", details),
                        "Go to Barters", frontendUrl + "/barters",
                        "You can manage reminder preferences in Settings.")
        );
    }

    public RenderedEmail workerTaskAssigned(String workerName, String taskTitle, String description, String dueDate) {
        String details = "<strong>Task:</strong> " + esc(taskTitle) + "<br/>"
                + "<strong>Details:</strong> " + esc(description)
                + (dueDate != null && !dueDate.isBlank() ? "<br/><strong>Due Date:</strong> " + esc(dueDate) : "");
        return new RenderedEmail(
                "New task assigned: " + taskTitle,
                wrap("Worker Task Assignment",
                        "Hi " + esc(workerName) + ", Super Admin assigned a new operational task to your queue.",
                        detailCard("Assignment Details", details),
                        "Open Worker Dashboard", frontendUrl + "/management/dashboard",
                        "Please review this task inside the Worker Management Portal.")
        );
    }

    public RenderedEmail workerTaskStatusUpdate(String recipientName, String taskRef, String status) {
        return new RenderedEmail(
                "Task update: " + taskRef + " → " + status,
                wrap("Worker Task Status Update",
                        "Hi " + esc(recipientName) + ", operational task <strong>" + esc(taskRef) + "</strong> has changed status to <strong>" + esc(status) + "</strong>.",
                        detailCard("Current Status", esc(status)),
                        "Open Management Portal", frontendUrl + "/management/dashboard",
                        "Automated notification from SkillBarter operations.")
        );
    }

    public RenderedEmail certificateVerified(String studentName, String skillName, String certificateCode) {
        String details = "<strong>Certificate ID:</strong> " + esc(certificateCode) + "<br/>"
                + "<strong>Skill:</strong> " + esc(skillName) + "<br/>"
                + "<strong>Status:</strong> Verified &amp; Approved";
        return new RenderedEmail(
                "Certificate verified: " + skillName,
                wrap("Certificate Verified & Approved",
                        "Congratulations " + esc(studentName) + "! Your SkillBarter completion certificate has been officially verified and approved.",
                        detailCard("Certificate Details", details),
                        "View My Certificates", frontendUrl + "/certificates",
                        "Public verification link: " + frontendUrl + "/verify-certificate/" + esc(certificateCode))
        );
    }

    public RenderedEmail certificateDownloadReady(String studentName, String skillName, String certificateCode) {
        String downloadLink = frontendUrl + "/certificates?download=" + esc(certificateCode);
        return new RenderedEmail(
                "Your certificate is ready to download · " + certificateCode,
                wrap("Certificate Available for Download",
                        "Hi " + esc(studentName) + ", your verified certificate for <strong>" + esc(skillName) + "</strong> (" + esc(certificateCode) + ") is ready.",
                        detailCard("Secure Access", "Sign in with your verified student account to download or print your certificate. Private records are never publicly exposed."),
                        "Download Certificate", downloadLink,
                        "Only you can access your authenticated certificate download.")
        );
    }

    private String otpBox(String otp, int expiryMinutes) {
        return "<div style=\"margin:18px 0;text-align:center;background:#F1F5F9;border:1px solid #CBD5E1;border-radius:10px;padding:18px;\">"
                + "<div style=\"font-family:'Courier New',monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#0F2942;\">"
                + esc(otp) + "</div>"
                + "<div style=\"margin-top:8px;font-size:12px;color:#475569;\">Expires in " + expiryMinutes + " minutes · Single use only</div>"
                + "</div>";
    }

    private String detailCard(String heading, String contentHtml) {
        return "<div style=\"margin:16px 0;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:14px 16px;font-size:13px;line-height:1.65;color:#1E293B;\">"
                + "<div style=\"font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#64748B;margin-bottom:6px;\">"
                + esc(heading) + "</div>" + contentHtml + "</div>";
    }

    private String wrap(String title, String introHtml, String bodyHtml, String ctaLabel, String ctaUrl, String footerNote) {
        String cta = (ctaLabel != null && ctaUrl != null)
                ? "<div style=\"margin:22px 0 6px;\"><a href=\"" + esc(ctaUrl)
                  + "\" style=\"display:inline-block;background:#0F2942;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:14px;padding:12px 22px;border-radius:8px;\">"
                  + esc(ctaLabel) + "</a></div>"
                : "";
        return "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"></head>"
                + "<body style=\"margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;\">"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"padding:24px 12px;\"><tr><td align=\"center\">"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"max-width:600px;background:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid #E2E8F0;\">"
                + "<tr><td style=\"background:#0F2942;padding:22px 28px;color:#FFFFFF;\">"
                + "<div style=\"font-size:20px;font-weight:800;letter-spacing:-0.02em;\">Skill<span style=\"color:#60A5FA;\">Barter</span></div>"
                + "<div style=\"font-size:12px;color:#CBD5E1;margin-top:2px;\">Learn Together, Grow Together</div>"
                + "</td></tr>"
                + "<tr><td style=\"padding:28px;\">"
                + "<h1 style=\"margin:0 0 12px;font-size:20px;color:#0F2942;font-weight:700;\">" + esc(title) + "</h1>"
                + "<p style=\"margin:0 0 14px;font-size:14px;line-height:1.65;color:#334155;\">" + introHtml + "</p>"
                + bodyHtml + cta
                + "<p style=\"margin:22px 0 0;font-size:12px;line-height:1.5;color:#64748B;border-top:1px solid #E2E8F0;padding-top:16px;\">"
                + esc(footerNote) + "</p>"
                + "</td></tr>"
                + "<tr><td style=\"background:#F8FAFC;padding:14px 28px;font-size:11px;color:#94A3B8;text-align:center;\">"
                + "© SkillBarter Campus Platform · Automated Notification · Please do not reply with passwords or OTPs."
                + "</td></tr></table></td></tr></table></body></html>";
    }

    private String esc(String raw) {
        if (raw == null) return "";
        return raw.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
