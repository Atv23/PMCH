package com.pmch.backend.contact;

import java.nio.charset.StandardCharsets;
import java.util.Properties;
import org.springframework.context.annotation.PropertySource;
import org.springframework.core.env.Environment;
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
        to = env.getProperty("contact.mail.to", "").strip();
        if (!env.getProperty("contact.mail.enabled", Boolean.class, false)) {
            sender = null;
            return;
        }
        if (from.isEmpty() || to.isEmpty()) throw new IllegalStateException("Contact mail addresses missing");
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
