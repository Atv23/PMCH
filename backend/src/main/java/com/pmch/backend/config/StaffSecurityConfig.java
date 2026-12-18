package com.pmch.backend.config;

import com.pmch.backend.security.StaffLoginRateLimiter;
import com.pmch.backend.security.StaffLoginRateLimitFilter;
import com.pmch.backend.security.StaffAccessService;
import com.pmch.backend.security.StaffAccessFilter;
import com.pmch.backend.security.PublicAppointmentRateLimitFilter;

import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.web.util.HttpSessionMutexListener;

import java.io.IOException;

@Configuration
@EnableWebSecurity
public class StaffSecurityConfig {

    private static final String LOGIN_URL = "/api/staff/auth/login";

    private static final String LOGOUT_URL = "/api/staff/auth/logout";

    @Bean
    public HttpSessionMutexListener httpSessionMutexListener() {
        return new HttpSessionMutexListener();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    public UserDetailsService staffUserDetailsService(
            @Value("${pmch.staff.doctor-password-hash}") String doctorPasswordHash,

            @Value("${pmch.staff.reception-password-hash}") String receptionPasswordHash) {

        validatePasswordHash(doctorPasswordHash);
        validatePasswordHash(receptionPasswordHash);

        if (doctorPasswordHash.equals(receptionPasswordHash)) {

            throw new IllegalStateException(
                    "Staff accounts must use separate credentials.");
        }

        return new InMemoryUserDetailsManager(

                User.withUsername("doctor")
                        .password(doctorPasswordHash)
                        .roles("DOCTOR")
                        .build(),

                User.withUsername("reception")
                        .password(receptionPasswordHash)
                        .roles("RECEPTION")
                        .build());
    }

    @Bean
    public StaffLoginRateLimiter staffLoginRateLimiter(
            @Value("${pmch.staff.login.max-attempts}") int maxAttempts,

            @Value("${pmch.staff.login.window-minutes}") int windowMinutes) {

        return new StaffLoginRateLimiter(
                maxAttempts,
                windowMinutes);
    }

    @Bean
    @Order(1)
    public SecurityFilterChain staffSecurityFilterChain(
            HttpSecurity http,
            StaffLoginRateLimiter rateLimiter,
            UserDetailsService staffUserDetailsService,
            StaffAccessService accessService)
            throws Exception {

        http.securityMatcher("/api/staff/**");

        http.userDetailsService(staffUserDetailsService);

        http.authorizeHttpRequests(auth -> auth

                .requestMatchers(
                        HttpMethod.GET,
                        "/api/staff/auth/csrf",
                        "/api/staff/auth/access")
                .permitAll()

                .requestMatchers(
                        HttpMethod.POST,
                        "/api/staff/auth/access")
                .permitAll()

                .requestMatchers(
                        HttpMethod.POST,
                        LOGIN_URL)
                .permitAll()

                .requestMatchers(
                        HttpMethod.GET,
                        "/api/staff/auth/me",
                        "/api/staff/appointments",
                        "/api/staff/availability")
                .hasAnyRole("DOCTOR", "RECEPTION")

                .requestMatchers(
                        HttpMethod.POST,
                        LOGOUT_URL)
                .authenticated()

                .requestMatchers(
                        HttpMethod.POST,
                        "/api/staff/availability")
                .hasRole("DOCTOR")

                .requestMatchers(
                        HttpMethod.DELETE,
                        "/api/staff/availability/*")
                .hasRole("DOCTOR")

                .anyRequest()
                .denyAll());

        http.csrf(csrf -> csrf
                .csrfTokenRepository(
                        new HttpSessionCsrfTokenRepository()));

        http.sessionManagement(session -> session

                .sessionCreationPolicy(
                        SessionCreationPolicy.IF_REQUIRED)

                .sessionFixation(fixation -> fixation.changeSessionId()));

        http.formLogin(form -> form

                .loginProcessingUrl(LOGIN_URL)

                .successHandler(
                        (request, response, authentication) -> {

                            accessService.clearAccess(request);

                            response.setHeader("Cache-Control", "no-store");

                            response.setStatus(
                                    HttpServletResponse.SC_NO_CONTENT);
                        })

                .failureHandler(
                        (request, response, exception) -> writeError(
                                response,
                                HttpServletResponse.SC_UNAUTHORIZED,
                                "Invalid username or password.")));

        http.logout(logout -> logout

                .logoutUrl(LOGOUT_URL)

                .invalidateHttpSession(true)

                .clearAuthentication(true)

                .deleteCookies("PMCHSESSION")

                .logoutSuccessHandler(
                        (request, response, authentication) -> {
                            response.setHeader("Cache-Control", "no-store");
                            response.setStatus(
                                    HttpServletResponse.SC_NO_CONTENT);
                        }));

        http.exceptionHandling(exceptions -> exceptions

                .authenticationEntryPoint(
                        (request, response, exception) -> writeError(
                                response,
                                HttpServletResponse.SC_UNAUTHORIZED,
                                "Staff authentication required."))

                .accessDeniedHandler(
                        (request, response, exception) -> writeError(
                                response,
                                HttpServletResponse.SC_FORBIDDEN,
                                "Access denied.")));

        http.addFilterBefore(
                new StaffAccessFilter(accessService),
                UsernamePasswordAuthenticationFilter.class);

        http.addFilterBefore(
                new StaffLoginRateLimitFilter(rateLimiter),
                StaffAccessFilter.class);

        http.httpBasic(AbstractHttpConfigurer::disable);
        http.rememberMe(AbstractHttpConfigurer::disable);
        http.requestCache(AbstractHttpConfigurer::disable);

        return http.build();
    }

    @Bean
    @Order(2)
    public SecurityFilterChain publicSecurityFilterChain(
            HttpSecurity http,
            @Value("${pmch.public.rate-limit.read-attempts}") int readAttempts,
            @Value("${pmch.public.rate-limit.write-attempts}") int writeAttempts,
            @Value("${pmch.public.rate-limit.window-minutes}") int windowMinutes)
            throws Exception {

        http.authorizeHttpRequests(auth -> auth.anyRequest().permitAll());

        http.addFilterBefore(
                new PublicAppointmentRateLimitFilter(readAttempts, writeAttempts, windowMinutes),
                UsernamePasswordAuthenticationFilter.class);

        http.csrf(AbstractHttpConfigurer::disable);
        http.formLogin(AbstractHttpConfigurer::disable);
        http.httpBasic(AbstractHttpConfigurer::disable);
        http.logout(AbstractHttpConfigurer::disable);
        http.requestCache(AbstractHttpConfigurer::disable);

        http.sessionManagement(session -> session
                .sessionCreationPolicy(
                        SessionCreationPolicy.STATELESS));

        return http.build();
    }

    private static void validatePasswordHash(String hash) {

        if (hash == null
                || !hash.matches(
                        "\\$2[aby]\\$(1[0-4])\\$[./A-Za-z0-9]{53}")) {

            throw new IllegalStateException(
                    "Invalid staff BCrypt password hash configuration.");
        }
    }

    private static void writeError(
            HttpServletResponse response,
            int status,
            String message)
            throws IOException {

        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("Cache-Control", "no-store");

        response.getWriter().write(
                "{\"message\":\"" + message + "\"}");
    }
}
