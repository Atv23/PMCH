package com.pmch.backend.exception;

public class AppointmentSlotUnavailableException
        extends RuntimeException {

    public AppointmentSlotUnavailableException() {

        super("This appointment slot is no longer available. Please select another time.");
    }
}