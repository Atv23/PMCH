package com.pmch.backend.security;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

public final class StaffLoginRateLimiter {

    private static final int MAX_TRACKED_CLIENTS = 10_000;

    private final int maxAttempts;
    private final long windowNanos;

    private final Map<String, AttemptWindow> attempts =
            new HashMap<>();

    public StaffLoginRateLimiter(
            int maxAttempts,
            int windowMinutes) {

        if (maxAttempts < 1 || windowMinutes < 1
                || windowMinutes > 1440) {

            throw new IllegalArgumentException(
                    "Invalid staff login rate limit configuration.");
        }

        this.maxAttempts = maxAttempts;
        this.windowNanos =
                Duration.ofMinutes(windowMinutes).toNanos();
    }

    public synchronized boolean allowAttempt(String clientAddress) {

        long now = System.nanoTime();

        AttemptWindow window = attempts.get(clientAddress);

        if (window != null
                && now - window.startedAt >= windowNanos) {

            attempts.remove(clientAddress);
            window = null;
        }

        if (window == null) {

            if (attempts.size() >= MAX_TRACKED_CLIENTS) {

                attempts.entrySet().removeIf(entry ->
                        now - entry.getValue().startedAt
                                >= windowNanos);

                if (attempts.size() >= MAX_TRACKED_CLIENTS) {
                    return false;
                }
            }

            window = new AttemptWindow(now);
            attempts.put(clientAddress, window);
        }

        if (window.count >= maxAttempts) {
            return false;
        }

        window.count++;

        return true;
    }

    private static final class AttemptWindow {

        private final long startedAt;
        private int count;

        private AttemptWindow(long startedAt) {
            this.startedAt = startedAt;
        }
    }
}