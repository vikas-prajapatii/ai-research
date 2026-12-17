package com.noir.research.user;

import com.noir.research.config.MailProperties;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.nio.charset.StandardCharsets;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final MailProperties mailProperties;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Async
    public void sendVerificationOtp(String toEmail, String fullName, String otp) {
        String safeName = escape(fullName, "there");
        String safeOtp = HtmlUtils.htmlEscape(otp);

        String subject = "Verify your Noir Research email";
        String plainText = """
                Hi %s,

                Your verification code for Noir Research is: %s

                This code expires in 10 minutes. If you did not create an account, you can ignore this email.
                """.formatted(fullName, otp);

        String bodyContent = """
                <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#cbd5e1;">
                  Hi <strong style="color:#f8fafc;">%s</strong>,
                </p>
                <p style="margin:0 0 22px;font-size:15px;line-height:1.65;color:#cbd5e1;">
                  Welcome to <strong style="color:#f8fafc;">Noir Research</strong>. Enter the 6-digit verification code below to verify your email address and activate your workspace.
                </p>
                <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
                  <tr>
                    <td align="center" style="background-color:#0b111e;border:1px solid #35304e;border-radius:12px;padding:22px 16px;">
                      <div style="font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#a78bfa;margin-bottom:8px;">
                        Verification Code
                      </div>
                      <div style="font-family:'Courier New',Consolas,monospace;font-size:34px;font-weight:700;letter-spacing:10px;color:#ffffff;">
                        %s
                      </div>
                    </td>
                  </tr>
                </table>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#94a3b8;">
                  This code expires in <strong style="color:#e2e8f0;">10 minutes</strong>. Never share your verification code with anyone. If you did not sign up for Noir Research, you can safely ignore this message.
                </p>
                """.formatted(safeName, safeOtp);

        String html = wrapEmailTemplate(
                "EMAIL VERIFICATION",
                "Verify your email address",
                bodyContent
        );

        sendOrLog(toEmail, subject, plainText, html, "OTP for " + toEmail + ": " + otp);
    }

    @Async
    public void sendPasswordResetLink(String toEmail, String fullName, String resetLink) {
        String safeName = escape(fullName, "there");
        String safeLink = HtmlUtils.htmlEscape(resetLink);

        String subject = "Reset your Noir Research password";
        String plainText = """
                Hi %s,

                We received a request to reset your Noir Research password. Open the link below to choose a new password:

                %s

                This link expires in 15 minutes and can only be used once. If you did not request a reset, you can ignore this email.
                """.formatted(fullName, resetLink);

        String bodyContent = """
                <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#cbd5e1;">
                  Hi <strong style="color:#f8fafc;">%s</strong>,
                </p>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.65;color:#cbd5e1;">
                  We received a request to reset the password for your <strong style="color:#f8fafc;">Noir Research</strong> account. Click the button below to choose a new password.
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 24px;">
                  <tr>
                    <td align="center" style="border-radius:10px;background-color:#8b5cf6;">
                      <a href="%s" target="_blank" style="display:inline-block;padding:14px 28px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;">
                        Reset Password &rarr;
                      </a>
                    </td>
                  </tr>
                </table>
                <div style="background-color:#0b111e;border:1px solid #243047;border-radius:10px;padding:14px 16px;margin:0 0 22px;">
                  <div style="font-size:11px;font-weight:600;color:#94a3b8;margin-bottom:6px;">
                    Or copy and paste this link into your browser:
                  </div>
                  <div style="font-size:12px;line-height:1.5;word-break:break-all;">
                    <a href="%s" target="_blank" style="color:#c4b5fd;text-decoration:underline;">%s</a>
                  </div>
                </div>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#94a3b8;">
                  This link expires in <strong style="color:#e2e8f0;">15 minutes</strong> and can only be used once. If you didn’t request a password reset, you can safely ignore this email.
                </p>
                """.formatted(safeName, safeLink, safeLink, safeLink);

        String html = wrapEmailTemplate(
                "ACCOUNT SECURITY",
                "Reset your password",
                bodyContent
        );

        sendOrLog(toEmail, subject, plainText, html, "Password reset link for " + toEmail + ": " + resetLink);
    }

    private void sendOrLog(String toEmail, String subject, String plainText, String htmlBody, String devLogPreview) {
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null || mailHost == null || mailHost.isBlank()) {
            log.info("[DEV MAIL] SMTP not configured (set MAIL_HOST/MAIL_USERNAME/MAIL_PASSWORD to send real emails). {}",
                    devLogPreview);
            return;
        }
        try {
            MimeMessage mimeMessage = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(
                    mimeMessage,
                    MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED,
                    StandardCharsets.UTF_8.name()
            );
            helper.setFrom(mailProperties.from());
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(plainText, htmlBody);
            sender.send(mimeMessage);
            log.info("Sent HTML email '{}' to {}", subject, toEmail);
        } catch (Exception ex) {
            log.error("Failed to send HTML email '{}' to {}", subject, toEmail, ex);
        }
    }

    private static String wrapEmailTemplate(String eyebrow, String heading, String contentHtml) {
        return """
                <!doctype html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8" />
                  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                </head>
                <body style="margin:0;padding:0;background-color:#080b14;font-family:'DM Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#f1f5ff;">
                  <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="background-color:#080b14;padding:36px 16px;">
                    <tr>
                      <td align="center">
                        <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#111827;border:1px solid #243047;border-radius:16px;overflow:hidden;">
                          <tr>
                            <td style="padding:26px 32px;border-bottom:1px solid #243047;background:linear-gradient(135deg,#191834 0%%,#111827 70%%);">
                              <div style="font-size:20px;font-weight:700;letter-spacing:-0.5px;color:#ffffff;">
                                <span style="color:#a78bfa;">&#10022;</span> noir<span style="font-weight:400;color:#cbd5e1;">research</span>
                              </div>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:32px;">
                              <div style="font-size:11px;font-weight:700;letter-spacing:1.8px;color:#a78bfa;margin-bottom:8px;">
                                %s
                              </div>
                              <h1 style="margin:0 0 20px;font-size:24px;font-weight:600;letter-spacing:-0.4px;line-height:1.3;color:#ffffff;">
                                %s
                              </h1>
                              %s
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:18px 32px;border-top:1px solid #243047;background-color:#0d1322;font-size:12px;color:#7e8ba6;">
                              Noir Research &middot; Grounded AI answers cited in your documents.
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(HtmlUtils.htmlEscape(eyebrow), HtmlUtils.htmlEscape(heading), contentHtml);
    }

    private static String escape(String value, String fallback) {
        String text = (value == null || value.isBlank()) ? fallback : value.trim();
        return HtmlUtils.htmlEscape(text);
    }
}
