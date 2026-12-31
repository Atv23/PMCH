package com.pmch.backend.contact;

import com.pmch.backend.security.StaffLoginRateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.concurrent.Semaphore;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.MailException;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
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
        if (!total.allowAttempt("contact") || !deliveries.tryAcquire()) return ResponseEntity.status(429).build();
        try {
            return mailer.send(request) ? ResponseEntity.noContent().build() : ResponseEntity.status(503).build();
        } catch (MailException error) {
            // Never return or log SMTP errors containing addresses or message content.
            return ResponseEntity.status(502).build();
        } finally {
            deliveries.release();
        }
    }
}
