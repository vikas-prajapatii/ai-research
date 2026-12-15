package com.noir.research.document.dto;

import java.time.Instant;

public record PresignedUrlResponse(String url, Instant expiresAt) {
}
