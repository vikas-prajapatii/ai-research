package com.noir.research.common;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;

import java.util.Map;

@Getter
public class ApiException extends RuntimeException {
    private final ErrorCode code;
    private final String field;
    private final Map<String , Object> details;
    public ApiException(ErrorCode code,String message){
        super(message);
        this.code = code;
        this.field = null;
        this.details = null;
    }
    public ApiException(ErrorCode code, String message, Map<String, Object> details) {
        super(message);
        this.code = code;
        this.field = null;
        this.details = details;
    }

    public static ApiException notFound(String resource) {
        return new ApiException(ErrorCode.NOT_FOUND, resource + " not found");
    }

}
