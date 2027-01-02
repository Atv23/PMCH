package com.pmch.backend.service;

import com.pmch.backend.exception.InvalidAppointmentRequestException;
import java.util.Locale;
import java.util.regex.Pattern;

public final class AppointmentReference {
    private static final Pattern INPUT = Pattern.compile("[0-9A-TV-Za-tv-z]{4}-?[0-9A-TV-Za-tv-z]{4}");

    private AppointmentReference() {}

    public static String normalize(String input) {
        String value = input == null ? "" : input.strip();
        // Validate ASCII before folding case. Crockford permits O, I and L as input aliases only.
        if (!INPUT.matcher(value).matches()) {
            throw new InvalidAppointmentRequestException("Invalid appointment reference.");
        }
        return value.replace("-", "").toUpperCase(Locale.ROOT)
                .replace('O', '0').replace('I', '1').replace('L', '1');
    }
}
