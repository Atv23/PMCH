# Contact and Careers email

Enquiries, feedback and job applications share the backend mailer. Appointment requests do not use it.

Keep SMTP credentials in private configuration. Restart the backend after changing settings.

- With `contact.mail.enabled=false` or unset, delivery is disabled.
- For local dummy testing, enable mail only with an approved test inbox in `contact.mail.test-to`. Leave `contact.mail.live=false`. A missing test inbox or one matching `contact.mail.to` disables delivery. Avoid aliases and forwarding to the hospital.
- For an approved live release, verify the hospital recipient in `contact.mail.to`. Delivery requires both `contact.mail.enabled=true` and `contact.mail.live=true`. Keep live delivery off during CP9.

Before release, confirm mailbox access, retention and attachment scanning with the hospital. PDF format checks alone cannot establish attachment safety. Use the isolated ContactControllerTest for regression checks without external delivery.
