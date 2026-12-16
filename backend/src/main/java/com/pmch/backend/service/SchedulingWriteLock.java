package com.pmch.backend.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Component
public class SchedulingWriteLock {

    // Shared PostgreSQL advisory lock namespace for PMCH scheduling.
    private static final int LOCK_NAMESPACE = 0x504D4348;
    private static final int LOCK_KEY = 1;

    @PersistenceContext
    private EntityManager entityManager;

    @Transactional(propagation = Propagation.MANDATORY)
    public void acquire() {

        entityManager.createNativeQuery("""
                SELECT 1
                FROM pg_advisory_xact_lock(:namespace, :lockKey)
                """)
                .setParameter("namespace", LOCK_NAMESPACE)
                .setParameter("lockKey", LOCK_KEY)
                .getSingleResult();
    }
}