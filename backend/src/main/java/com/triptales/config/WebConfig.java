package com.triptales.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * The SPA is served by this same app in production, so CORS is only needed if the
 * frontend is hosted elsewhere. Set CORS_ORIGINS=https://your-site.com (comma separated).
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Value("${app.cors.origins:}")
    private String[] origins;

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        if (origins.length == 0 || origins[0].isBlank()) {
            return;
        }
        registry.addMapping("/api/**")
                .allowedOrigins(origins)
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE");
    }
}
