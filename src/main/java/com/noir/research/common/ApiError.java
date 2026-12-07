package com.noir.research.common;

import java.util.Map;

public record ApiError(String code,
                       String message,
                       String field,
                       Map<String, Object> details) {
    public static ApiError of(ErrorCode code,
                              String message) {
        return new ApiError(code.name(),
                message, null, null);
    }

    public static ApiError of(ErrorCode code,
                              String message,
                              Map<String, Object> details) {
        return new ApiError(code.name(), message,
                null, details);
    }

    public static ApiError field(ErrorCode code, String message, String field) {
        return new ApiError(code.name(), message, field, null);
    }

}
