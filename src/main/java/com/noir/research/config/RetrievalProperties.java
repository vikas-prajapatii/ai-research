package com.noir.research.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.retrieval")
public record RetrievalProperties(
        int topK,
        int maxTopK,
        double similarityThreshold
) {
}
