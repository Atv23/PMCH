package com.pmch.backend.exception;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation() {

        return ResponseEntity.badRequest().body(
                Map.of("message",
                        "Required fields are missing or invalid.")
        );
    }

    @ExceptionHandler(InvalidAppointmentRequestException.class)
    public ResponseEntity<Map<String, String>> handleInvalidInput() {

        return ResponseEntity.badRequest().body(
                Map.of("message",
                        "Invalid patient name or mobile number.")
        );
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> handleMalformedRequest() {

        return ResponseEntity.badRequest().body(
                Map.of("message",
                        "Invalid request format.")
        );
    }

}