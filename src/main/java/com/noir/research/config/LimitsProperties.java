package com.noir.research.config;


import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.limits")
public record LimitsProperties(
        long maxFileBytes,
        long workspaceBytes,
        int maxPdfPages
) {
}
