
package com.pmch.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.text.Normalizer;
import java.util.Base64;
import java.util.Locale;

@Component
public class PatientIdGenerator {

    private static final String HMAC_ALGORITHM = "HmacSHA256";

    private static final String BASE32_ALPHABET =
            "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

    private final SecretKeySpec secretKey;

    public PatientIdGenerator(
            @Value("${pmch.patient-id.secret}") String encodedSecret) {

        byte[] keyBytes = Base64.getDecoder().decode(encodedSecret);

        if (keyBytes.length < 32) {
            throw new IllegalArgumentException(
                    "Patient ID secret must contain at least 32 bytes."
            );
        }

        this.secretKey = new SecretKeySpec(
                keyBytes,
                HMAC_ALGORITHM
        );
    }

    public String generate(
            String firstName,
            String lastName,
            String mobileNumber) {

        String normalizedFirstName = normalizeName(firstName);
        String normalizedLastName = normalizeName(lastName);
        String normalizedMobile = normalizeMobile(mobileNumber);

        String input = "PMCH-PATIENT-V1|"
                + encodeField(normalizedFirstName)
                + encodeField(normalizedLastName)
                + encodeField(normalizedMobile);

        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(secretKey);

            byte[] hash = mac.doFinal(
                    input.getBytes(StandardCharsets.UTF_8)
            );

            return encodeBase32(hash);

        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException(
                    "Patient ID generation failed.",
                    exception
            );
        }
    }

    private String normalizeName(String name) {

        if (name == null) {
            throw new IllegalArgumentException("Name is required.");
        }

        String normalized = Normalizer
                .normalize(name, Normalizer.Form.NFC)
                .replaceAll("(?U)\\s+", " ")
                .strip()
                .toLowerCase(Locale.ROOT);

        if (normalized.isBlank()) {
            throw new IllegalArgumentException("Name is required.");
        }

        return normalized;
    }

    private String normalizeMobile(String mobileNumber) {

        if (mobileNumber == null) {
            throw new IllegalArgumentException(
                    "Mobile number is required."
            );
        }

        String mobile = mobileNumber
                .replaceAll("[\\s()-]", "");

        if (mobile.matches("[6-9][0-9]{9}")) {
            return "+91" + mobile;
        }

        if (mobile.matches("0[6-9][0-9]{9}")) {
            return "+91" + mobile.substring(1);
        }

        if (mobile.matches("91[6-9][0-9]{9}")) {
            return "+" + mobile;
        }

        if (mobile.matches("\\+91[6-9][0-9]{9}")) {
            return mobile;
        }

        throw new IllegalArgumentException(
                "Invalid Indian mobile number."
        );
    }

    private String encodeField(String value) {
        return value.length() + ":" + value;
    }

    private String encodeBase32(byte[] hash) {

        StringBuilder result = new StringBuilder(16);

        int buffer = 0;
        int bits = 0;

        // Encode only the first 80 bits (10 bytes).
        for (int i = 0; i < 10; i++) {

            buffer = (buffer << 8) | (hash[i] & 0xFF);
            bits += 8;

            while (bits >= 5) {

                bits -= 5;

                int index = (buffer >> bits) & 31;

                result.append(
                        BASE32_ALPHABET.charAt(index)
                );
            }
        }

        return result.toString();
    }
}
