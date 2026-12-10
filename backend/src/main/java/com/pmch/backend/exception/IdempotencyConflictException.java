package com.pmch.backend.exception;

public class IdempotencyConflictException extends RuntimeException {

    public IdempotencyConflictException() {
        super("Submission key has already been used for a different appointment request.");
    }
}