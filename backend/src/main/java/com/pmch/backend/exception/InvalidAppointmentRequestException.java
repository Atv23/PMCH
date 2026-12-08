package com.pmch.backend.exception;

public class InvalidAppointmentRequestException
        extends RuntimeException {

    public InvalidAppointmentRequestException() {
        super("Invalid patient name or mobile number.");
    }
}