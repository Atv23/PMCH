package com.pmch.backend.contact;

import com.pmch.backend.security.StaffLoginRateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.io.IOException;
import java.util.function.BooleanSupplier;
import java.util.concurrent.Semaphore;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.MailException;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ContactController {
    private final ContactMailer mailer;
    private final StaffLoginRateLimiter clients = new StaffLoginRateLimiter(5, 15);
    private final StaffLoginRateLimiter total = new StaffLoginRateLimiter(60, 15);
    private final Semaphore deliveries = new Semaphore(3);

    public ContactController(ContactMailer mailer) {
        this.mailer = mailer;
    }

    @PostMapping(path = "/api/contact", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Void> submit(@Valid @RequestBody ContactRequest request, HttpServletRequest http) {
        if (!clients.allowAttempt(http.getRemoteAddr())) return ResponseEntity.status(429).build();
        if (!request.valid()) return ResponseEntity.badRequest().build();
        return deliver(() -> mailer.send(request));
    }

    @PostMapping(path = "/api/careers/applications", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Void> apply(@RequestPart("application") JobApplication application,
            @RequestPart(value = "cv", required = false) MultipartFile cv, HttpServletRequest http) {
        if (!clients.allowAttempt(http.getRemoteAddr())) return ResponseEntity.status(429).build();
        if (!application.valid()) return ResponseEntity.badRequest().build();
        try {
            byte[] pdf = JobApplication.readPdf(cv);
            if (cv != null && pdf == null) return ResponseEntity.badRequest().build();
            return deliver(() -> mailer.sendApplication(application, pdf));
        } catch (IOException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    private ResponseEntity<Void> deliver(BooleanSupplier send) {
        if (!total.allowAttempt("contact") || !deliveries.tryAcquire()) return ResponseEntity.status(429).build();
        try {
            return send.getAsBoolean() ? ResponseEntity.noContent().build() : ResponseEntity.status(503).build();
        } catch (MailException error) {
            // Never return or log SMTP errors containing addresses or message content.
            return ResponseEntity.status(502).build();
        } finally {
            deliveries.release();
        }
    }
}
