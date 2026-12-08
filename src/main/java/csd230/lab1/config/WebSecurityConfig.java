package csd230.lab1.config;

import csd230.lab1.auth.JwtAuthorizationFilter;
import csd230.lab1.services.CustomUserDetailsService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
public class WebSecurityConfig {

    private final CustomUserDetailsService userDetailsService;
    private final JwtAuthorizationFilter jwtAuthorizationFilter;

    public WebSecurityConfig(
            CustomUserDetailsService userDetailsService,
            JwtAuthorizationFilter jwtAuthorizationFilter) {

        this.userDetailsService = userDetailsService;
        this.jwtAuthorizationFilter = jwtAuthorizationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, Environment environment) throws Exception {

        boolean render = environment.acceptsProfiles(Profiles.of("render"));

        http
                .csrf(csrf -> csrf
                        .ignoringRequestMatchers("/api/rest/**")
                )
                .authorizeHttpRequests(requests -> requests
                        .requestMatchers(request -> render &&
                                request.getRequestURI().startsWith("/h2-console"))
                        .denyAll()

                        .requestMatchers(request -> render &&
                                ("GET".equals(request.getMethod()) ||
                                 "HEAD".equals(request.getMethod())) &&
                                (RenderSpaConfig.isDocumentPath(request.getRequestURI()) ||
                                 request.getRequestURI().equals("/index.html") ||
                                 request.getRequestURI().equals("/favicon.svg") ||
                                 request.getRequestURI().equals("/icons.svg") ||
                                 request.getRequestURI().startsWith("/assets/")))
                        .permitAll()
                        .requestMatchers(
                                "/login",
                                "/register",
                                "/css/**",
                                "/js/**",
                                "/error",
                                "/swagger-ui/**",
                                "/swagger-ui.html",
                                "/v3/api-docs/**",
                                "/api/rest/auth/**"
                        ).permitAll()

                        .requestMatchers(
                                "/api/rest/carts/mine",
                                "/api/rest/carts/mine/**"
                        ).hasAnyRole("USER", "ADMIN")

                        .requestMatchers("/api/rest/carts/**")
                        .hasRole("ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/rest/**")
                        .hasAnyRole("USER", "ADMIN")

                        .requestMatchers("/api/rest/**")
                        .hasRole("ADMIN")

                        .requestMatchers(
                                "/books/add",
                                "/books/edit/**",
                                "/books/delete/**"
                        ).hasRole("ADMIN")

                        .anyRequest().authenticated()
                )
                .exceptionHandling(exceptions -> exceptions
                        .defaultAuthenticationEntryPointFor(
                                (request, response, authException) ->
                                        response.sendError(
                                                HttpServletResponse.SC_UNAUTHORIZED
                                        ),
                                request -> request.getRequestURI()
                                        .startsWith("/api/rest/")
                        )
                )
                .formLogin(form -> form
                        .loginPage("/login")
                        .defaultSuccessUrl("/books", true)
                        .permitAll()
                )
                .logout(logout -> logout
                        .logoutUrl("/logout")
                        .logoutSuccessUrl("/login?logout")
                        .permitAll()
                )
                .addFilterBefore(
                        jwtAuthorizationFilter,
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider(userDetailsService);

        provider.setPasswordEncoder(passwordEncoder());

        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager() {
        return new ProviderManager(authenticationProvider());
    }
}
