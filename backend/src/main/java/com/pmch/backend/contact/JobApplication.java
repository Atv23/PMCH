package com.pmch.backend.contact;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.springframework.web.multipart.MultipartFile;

public record JobApplication(String role, String name, String phone, String skills, String website) {
    private static boolean singleLine(String value) {
        return value != null && !value.isBlank() && value.length() <= 100
                && value.matches("[^\\p{Cc}\\p{Zl}\\p{Zp}]+");
    }

    boolean valid() {
        return singleLine(role) && singleLine(name) && phone != null && phone.matches("[0-9]{7,15}")
                && (skills == null || skills.length() <= 600) && (website == null || website.isEmpty());
    }

    static byte[] readPdf(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty() || file.getSize() > 1024 * 1024
                || !"application/pdf".equalsIgnoreCase(file.getContentType())) return null;
        byte[] bytes = file.getBytes();
        String contents = new String(bytes, StandardCharsets.ISO_8859_1);
        if (!contents.startsWith("%PDF-") || !contents.stripTrailing().endsWith("%%EOF")) return null;
        return bytes;
    }

    String body() {
        return "Job title: " + role.strip() + "\nApplicant: " + name.strip() + "\nPhone: " + phone
                + (skills == null || skills.isBlank() ? "" : "\nSkills and experience:\n" + skills.strip());
    }

    @Override public String toString() { return "JobApplication[redacted]"; }
}
