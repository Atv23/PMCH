package com.pmch.backend.service;

import java.security.SecureRandom;

/** Shared by Flyway V16 and new appointments. Never log the generated credential. */
public final class AppointmentReferenceGenerator {
    private static final String ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    private static final SecureRandom RANDOM = new SecureRandom();

    private AppointmentReferenceGenerator() {}

    public static String generate() {
        char[] reference = new char[8];
        for (int i = 0; i < reference.length; i++) {
            reference[i] = ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length()));
        }
        return new String(reference);
    }
}
