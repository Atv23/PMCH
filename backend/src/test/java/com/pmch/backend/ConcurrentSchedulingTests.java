package com.pmch.backend;

import com.pmch.backend.support.DatabaseTestSupport;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class ConcurrentSchedulingTests {
    private static final int NAMESPACE = 0x504D4348;
    private static final int KEY = 1;

    @Autowired private DataSource dataSource;

    @Test
    void secondSchedulingTransactionMustWaitForFirstToReleaseAdvisoryLock()
            throws Exception {
        ExecutorService workers = Executors.newSingleThreadExecutor();
        CountDownLatch begin = new CountDownLatch(1);
        CountDownLatch attempting = new CountDownLatch(1);
        try (Connection first = dataSource.getConnection()) {
            DatabaseTestSupport.verifyConnection(first, "pmch_app");
            first.setAutoCommit(false);
            acquire(first);
            Future<Boolean> waiting = workers.submit(() -> {
                begin.await(5, TimeUnit.SECONDS);
                try (Connection second = dataSource.getConnection()) {
                    DatabaseTestSupport.verifyConnection(second, "pmch_app");
                    second.setAutoCommit(false);
                    try {
                        attempting.countDown();
                        acquire(second);
                        second.commit();
                        return true;
                    } catch (Exception failure) {
                        second.rollback();
                        throw failure;
                    }
                }
            });
            begin.countDown();
            assertTrue(attempting.await(5, TimeUnit.SECONDS),
                    "Competing connection must attempt the lock");
            try {
                assertThrows(java.util.concurrent.TimeoutException.class,
                        () -> waiting.get(250, TimeUnit.MILLISECONDS),
                        "Concurrent scheduling must not obtain the same lock");
            } finally {
                first.commit();
            }
            assertTrue(waiting.get(5, TimeUnit.SECONDS),
                    "Second transaction must proceed after first commits");
        } finally {
            begin.countDown();
            workers.shutdownNow();
            assertTrue(workers.awaitTermination(5, TimeUnit.SECONDS));
        }
    }

    private static void acquire(Connection connection) throws Exception {
        try (Statement statement = connection.createStatement();
             ResultSet result = statement.executeQuery(
                     "SELECT pg_advisory_xact_lock(" + NAMESPACE + ", " + KEY + ")")) {
            assertTrue(result.next());
        }
    }
}
