package com.pmch.backend.exception;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation() {

        return ResponseEntity.badRequest().body(
                Map.of("message",
                        "Required fields are missing or invalid."));
    }

    @ExceptionHandler(InvalidAppointmentRequestException.class)
    public ResponseEntity<Map<String, String>> handleInvalidInput(
            InvalidAppointmentRequestException exception) {

        return ResponseEntity.badRequest().body(
                Map.of("message", exception.getMessage()));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> handleMalformedRequest() {

        return ResponseEntity.badRequest().body(
                Map.of("message",
                        "Invalid request format."));
    }

    @ExceptionHandler(IdempotencyConflictException.class)
    public ResponseEntity<Map<String, String>> handleIdempotencyConflict(
            IdempotencyConflictException exception) {

        return ResponseEntity.status(HttpStatus.CONFLICT).body(
                Map.of("message", exception.getMessage()));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, String>> handleInvalidArgument() {

        return ResponseEntity.badRequest().body(
                Map.of("message", "Invalid request argument."));
    }

    @ExceptionHandler(AppointmentNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleAppointmentNotFound(
            AppointmentNotFoundException exception) {

        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .header("Cache-Control", "no-store")
                .body(Map.of(
                        "code", "APPOINTMENT_NOT_FOUND",
                        "message", exception.getMessage()));
    }

    @ExceptionHandler(AppointmentModificationException.class)
    public ResponseEntity<Map<String, String>> handleModificationRejected(
            AppointmentModificationException exception) {

        return ResponseEntity.status(HttpStatus.CONFLICT)
                .header("Cache-Control", "no-store")
                .body(Map.of(
                        "code", "MODIFICATION_NOT_ALLOWED",
                        "message", exception.getMessage()));
    }

    @ExceptionHandler(AppointmentSlotUnavailableException.class)
    public ResponseEntity<Map<String, String>> handleSlotUnavailable(
            AppointmentSlotUnavailableException exception) {

        return ResponseEntity.status(HttpStatus.CONFLICT).body(
                Map.of(
                        "code", "SLOT_UNAVAILABLE",
                        "message", exception.getMessage()));
    }
}