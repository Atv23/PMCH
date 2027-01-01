package com.pmch.backend.contact;

import jakarta.mail.Session;
import com.pmch.backend.exception.GlobalExceptionHandler;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.Properties;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ContactControllerTest {
    private static final String ENQUIRY = """
            {"kind":"enquiry","name":"Demo","subject":"Hours","message":"नमूना","phone":"0000000000"}
            """;
    private static final String FEEDBACK = """
            {"kind":"feedback","category":"suggestion","rating":"4","comments":"Sample feedback"}
            """;

    private MockMvc api(ContactMailer mailer) {
        return MockMvcBuilders.standaloneSetup(new ContactController(mailer))
                .setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    private void send(MockMvc api, String body, int expected) throws Exception {
        api.perform(post("/api/contact").contentType("application/json").content(body))
                .andExpect(status().is(expected));
    }

    @Test
    void rejectsInvalidAndTrappedSubmissions() throws Exception {
        var api = api(new ContactMailer(new MockEnvironment()));
        send(api, ENQUIRY.replace("0000000000", ""), 400);
        send(api, ENQUIRY.replace("0000000000", "abc"), 400);
        send(api, FEEDBACK.replace("suggestion", "invalid"), 400);
        send(api, FEEDBACK.replace("\"4\"", "\"6\""), 400);
        send(api, FEEDBACK.replace("{", "{\"website\":\"spam\","), 400);
        send(api, FEEDBACK.replace("Sample feedback", "x".repeat(1501)), 400);
    }

    @Test
    void failsClosedWithoutCredentialsAndSharesLimitAcrossForms() throws Exception {
        var api = api(new ContactMailer(new MockEnvironment()));
        for (int i = 0; i < 5; i++) send(api, i % 2 == 0 ? ENQUIRY : FEEDBACK, 503);
        send(api, FEEDBACK, 429);
    }

    @Test
    void sendsBothFormsToLoopbackCaptureOnly() throws Exception {
        var env = new MockEnvironment()
                .withProperty("contact.mail.enabled", "true")
                .withProperty("contact.mail.host", "127.0.0.1")
                .withProperty("contact.mail.from", "sender@example.invalid")
                .withProperty("contact.mail.to", "hospital@example.invalid")
                .withProperty("contact.mail.test-to", "inbox@example.invalid")
                .withProperty("contact.mail.username", "dummy")
                .withProperty("contact.mail.password", "dummy");
        var mailer = new ContactMailer(env);
        var api = api(mailer);
        var smtp = (JavaMailSenderImpl) ReflectionTestUtils.getField(mailer, "sender");
        assertNotNull(smtp);
        assertEquals("true", smtp.getJavaMailProperties().getProperty("mail.smtp.starttls.required"));
        try (var server = new ServerSocket(0, 2, InetAddress.getByName("127.0.0.1"));
             var executor = Executors.newSingleThreadExecutor()) {
            server.setSoTimeout(15000);
            smtp.setPort(server.getLocalPort());
            // Only the loopback test double runs without authentication and TLS.
            Properties local = new Properties();
            local.setProperty("mail.smtp.localhost", "localhost");
            local.setProperty("mail.smtp.timeout", "10000");
            smtp.setJavaMailProperties(local);
            for (String payload : new String[]{ENQUIRY, FEEDBACK}) {
                var result = executor.submit(() -> capture(server));
                send(api, payload, 204);
                MimeMessage mail = result.get(6, TimeUnit.SECONDS);
                assertEquals("inbox@example.invalid", mail.getAllRecipients()[0].toString());
                assertEquals("sender@example.invalid", mail.getFrom()[0].toString());
                String body = mail.getContent().toString();
                assertTrue(body.contains(payload.equals(ENQUIRY) ? "नमूना" : "Sample feedback"));
                assertEquals(payload.equals(ENQUIRY), body.contains("Callback:"));
            }
            byte[] pdf = "%PDF-1.4\n% Dummy CV\n%%EOF".getBytes(StandardCharsets.US_ASCII);
            for (boolean attach : new boolean[]{false, true}) {
                String role = attach ? "लैब तकनीशियन" : "Staff nurse";
                var result = executor.submit(() -> capture(server));
                api.perform(application(role, attach ? pdf : null)).andExpect(status().isNoContent());
                var mail = result.get(6, TimeUnit.SECONDS);
                assertEquals("inbox@example.invalid", mail.getAllRecipients()[0].toString());
                assertEquals("PMCCH job application - " + role, mail.getSubject());
                if (attach) {
                    var parts = (jakarta.mail.Multipart) mail.getContent();
                    assertEquals(2, parts.getCount());
                    assertTrue(parts.getBodyPart(0).getContent().toString().contains(role));
                    assertEquals("CV.pdf", parts.getBodyPart(1).getFileName());
                    assertArrayEquals(pdf, parts.getBodyPart(1).getInputStream().readAllBytes());
                } else {
                    assertTrue(mail.isMimeType("text/plain"));
                    assertTrue(mail.getContent().toString().contains(role));
                }
            }
        }
        send(api, FEEDBACK, 502);
    }

    @Test
    void requiresExplicitLiveModeForHospitalDelivery() throws Exception {
        var env = new MockEnvironment().withProperty("contact.mail.enabled", "true")
                .withProperty("contact.mail.to", "hospital@example.invalid");
        send(api(new ContactMailer(env)), ENQUIRY, 503);
        env.setProperty("contact.mail.test-to", "hospital@example.invalid");
        send(api(new ContactMailer(env)), FEEDBACK, 503);
        env.setProperty("contact.mail.live", "true");
        env.setProperty("contact.mail.from", "sender@example.invalid");
        env.setProperty("contact.mail.host", "127.0.0.1");
        env.setProperty("contact.mail.username", "dummy");
        env.setProperty("contact.mail.password", "dummy");
        assertEquals("hospital@example.invalid", ReflectionTestUtils.getField(new ContactMailer(env), "to"));
    }

    private static MockMultipartHttpServletRequestBuilder application(String role, byte[] cv) {
        String json = """
                {"role":"%s","name":"Demo","phone":"0000000000","skills":"Sample"}
                """.formatted(role);
        var request = multipart("/api/careers/applications").file(new MockMultipartFile(
                "application", "", "application/json", json.getBytes(StandardCharsets.UTF_8)));
        if (cv != null) request.file(new MockMultipartFile("cv", "demo.pdf", "application/pdf", cv));
        return request;
    }

    @Test
    void rejectsUnsafeSubjectsAndInvalidFilesBeforeDelivery() throws Exception {
        var api = api(new ContactMailer(new MockEnvironment()));
        api.perform(application("Test\\r\\nBcc: example", null)).andExpect(status().isBadRequest());
        api.perform(application(" ", null)).andExpect(status().isBadRequest());
        api.perform(application("Demo", new byte[]{1})).andExpect(status().isBadRequest());
        api.perform(application("Demo", new byte[1048577])).andExpect(status().isBadRequest());
        api.perform(application("Demo", null)).andExpect(status().isServiceUnavailable());
        api.perform(application("Demo", null)).andExpect(status().isTooManyRequests());
    }

    private static MimeMessage capture(ServerSocket server) throws Exception {
        try (Socket socket = server.accept()) {
            socket.setSoTimeout(12000);
            var in = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
            var out = new PrintWriter(socket.getOutputStream(), true, StandardCharsets.US_ASCII);
            out.println("220 localhost");
            var data = new StringBuilder();
            String line;
            while ((line = in.readLine()) != null) {
                if ("QUIT".equals(line)) {
                    out.println("221 Bye");
                    break;
                }
                if ("DATA".equals(line)) {
                    out.println("354 Ready");
                    while ((line = in.readLine()) != null && !line.equals(".")) data.append(line).append("\r\n");
                }
                out.println("250 OK");
            }
            return new MimeMessage(Session.getInstance(new Properties()),
                    new ByteArrayInputStream(data.toString().getBytes(StandardCharsets.UTF_8)));
        }
    }
}
