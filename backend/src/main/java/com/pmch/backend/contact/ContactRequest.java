package com.pmch.backend.contact;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ContactRequest(
        @NotBlank @Pattern(regexp = "enquiry|feedback") String kind,
        @Size(max = 150) String name,
        @Size(max = 24) String phone,
        @Size(max = 150) @Email String email,
        @Size(max = 150) String department,
        @Size(max = 150) String subject,
        @Size(max = 1500) String message,
        @Pattern(regexp = "[1-5]") String rating,
        @Pattern(regexp = "appreciation|suggestion|complaint") String category,
        @Pattern(regexp = "Lanka|Ramnagar|") String location,
        @Size(max = 1500) String comments,
        @Size(max = 200) String website) {

    boolean valid() {
        boolean feedback = "feedback".equals(kind);
        if (!blank(website) || (!feedback && blank(phone))) return false;
        if (!blank(phone) && !phone.replaceAll("[\\s()-]", "").matches("\\+?\\d{7,15}")) return false;
        if (!blank(email) && !email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")) return false;
        return feedback
                ? rating != null && category != null && !blank(comments)
                : !blank(name) && !blank(subject) && !blank(message);
    }

    private static boolean blank(String value) {
        return value == null || value.isBlank();
    }

    String body() {
        StringBuilder text = new StringBuilder("Website submission. Visitor-provided content.\n");
        field(text, "Name", name);
        field(text, "Callback", phone);
        field(text, "Email", email);
        if ("feedback".equals(kind)) {
            field(text, "Rating", rating + "/5");
            field(text, "Category", category);
            field(text, "Location", location);
            field(text, "Comments", comments);
        } else {
            field(text, "Department", department);
            field(text, "Subject", subject);
            field(text, "Message", message);
        }
        return text.toString();
    }

    private static void field(StringBuilder text, String label, String value) {
        if (!blank(value)) text.append(label).append(": ").append(value.strip()).append('\n');
    }

    @Override
    public String toString() {
        return "ContactRequest[redacted]";
    }
}
