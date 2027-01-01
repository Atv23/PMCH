package com.pmch.backend.contact;

import java.nio.charset.StandardCharsets;
import java.util.Properties;
import org.springframework.context.annotation.PropertySource;
import org.springframework.core.env.Environment;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Service;

@Service
@PropertySource(value = "file:./.env.contact.properties", ignoreResourceNotFound = true, encoding = "UTF-8")
public class ContactMailer {
    private final JavaMailSender sender;
    private final String from;
    private final String to;

    public ContactMailer(Environment env) {
        from = env.getProperty("contact.mail.from", "").strip();
        boolean live = env.getProperty("contact.mail.live", Boolean.class, false);
        String hospital = env.getProperty("contact.mail.to", "").strip();
        to = live ? hospital : env.getProperty("contact.mail.test-to", "").strip();
        if (!env.getProperty("contact.mail.enabled", Boolean.class, false)
                || (!live && (to.isEmpty() || to.equalsIgnoreCase(hospital)))) {
            sender = null;
            return;
        }
        if (from.isEmpty() || to.isEmpty()) throw new IllegalStateException("Contact mail addresses missing");
        if (!to.matches("[^\\s,;<>@]+@[^\\s,;<>@]+")) throw new IllegalStateException("Expected one recipient");
        var smtp = new JavaMailSenderImpl();
        smtp.setDefaultEncoding(StandardCharsets.UTF_8.name());
        smtp.setHost(required(env, "host"));
        smtp.setPort(env.getProperty("contact.mail.port", Integer.class, 587));
        smtp.setUsername(required(env, "username"));
        smtp.setPassword(required(env, "password"));
        Properties config = smtp.getJavaMailProperties();
        config.setProperty("mail.smtp.auth", "true");
        config.setProperty("mail.smtp.ssl.checkserveridentity", "true");
        if (smtp.getPort() == 465) {
            config.setProperty("mail.smtp.ssl.enable", "true");
        } else {
            config.setProperty("mail.smtp.starttls.enable", "true");
            config.setProperty("mail.smtp.starttls.required", "true");
        }
        for (String key : new String[]{"connectiontimeout", "timeout", "writetimeout"}) {
            config.setProperty("mail.smtp." + key, "5000");
        }
        sender = smtp;
    }

    private static String required(Environment env, String key) {
        String value = env.getProperty("contact.mail." + key);
        if (value == null || value.isBlank()) throw new IllegalStateException("Missing contact mail " + key);
        return value;
    }

    boolean sendApplication(JobApplication application, byte[] pdf) {
        if (sender == null) return false;
        sender.send(message -> {
            var mail = new MimeMessageHelper(message, pdf == null ? MimeMessageHelper.MULTIPART_MODE_NO
                    : MimeMessageHelper.MULTIPART_MODE_MIXED, StandardCharsets.UTF_8.name());
            mail.setFrom(from);
            mail.setTo(to);
            mail.setSubject("PMCCH job application - " + application.role().strip());
            mail.setText(application.body());
            if (pdf != null) {
                mail.addAttachment("CV.pdf", new ByteArrayResource(pdf), "application/pdf");
                // Preserve PDF byte offsets even for documents composed entirely of ASCII.
                mail.getMimeMultipart().getBodyPart(1).setHeader("Content-Transfer-Encoding", "base64");
            }
        });
        return true;
    }

    boolean send(ContactRequest request) {
        if (sender == null) return false;
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject("feedback".equals(request.kind()) ? "PMCCH website feedback" : "PMCCH website enquiry");
        message.setText(request.body());
        sender.send(message);
        return true;
    }
}
