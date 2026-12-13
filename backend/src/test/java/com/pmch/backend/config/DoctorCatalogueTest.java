package com.pmch.backend.config;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class DoctorCatalogueTest {

    @Test
    void shouldContainExactlyTwoDoctors() {

        assertEquals(2, DoctorCatalogue.getDoctors().size());
    }

    @Test
    void shouldAcceptApprovedDoctorIds() {

        assertTrue(DoctorCatalogue.isValidDoctorId("DOC001"));
        assertTrue(DoctorCatalogue.isValidDoctorId("DOC002"));
    }

    @Test
    void shouldRejectUnknownDoctorIds() {

        assertFalse(DoctorCatalogue.isValidDoctorId("DOC003"));
        assertFalse(DoctorCatalogue.isValidDoctorId("UNKNOWN"));
    }

    @Test
    void shouldRejectMissingDoctorIds() {

        assertFalse(DoctorCatalogue.isValidDoctorId(null));
        assertFalse(DoctorCatalogue.isValidDoctorId(""));
        assertFalse(DoctorCatalogue.isValidDoctorId(" "));
    }

    @Test
    void shouldRequireExactDoctorIds() {

        assertFalse(DoctorCatalogue.isValidDoctorId("doc001"));
        assertFalse(DoctorCatalogue.isValidDoctorId(" DOC001"));
        assertFalse(DoctorCatalogue.isValidDoctorId("DOC001 "));
    }

    @Test
    void shouldPreventCatalogueModification() {

        assertThrows(
                UnsupportedOperationException.class,
                () -> DoctorCatalogue.getDoctors().clear()
        );
    }
}