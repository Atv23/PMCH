package com.pmch.backend.exception;

public class AppointmentNotFoundException extends RuntimeException {

    public AppointmentNotFoundException() {
        super("No appointment request was found for the supplied appointment reference.");
    }
}